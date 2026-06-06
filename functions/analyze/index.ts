// @ts-nocheck
import { createClient, createAdminClient } from 'https://esm.sh/@insforge/sdk@latest'

declare const Deno: any

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, content-type',
}

export default async function(req: Request) {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  try {
    const { assetId, base64Image } = await req.json()
    const baseUrl = Deno.env.get('INSFORGE_URL') || Deno.env.get('INSFORGE_BASE_URL') || 'https://pmf38825.us-east.insforge.app'
    const apiKey = Deno.env.get('INSFORGE_SERVICE_ROLE_KEY') || Deno.env.get('API_KEY')!
    const anonKey = Deno.env.get('INSFORGE_ANON_KEY') || apiKey
    const client = createClient({ baseUrl, anonKey, isServerMode: true })
    const db = createAdminClient({ baseUrl, apiKey })

    const authHeader = req.headers.get('Authorization')
    console.log('Authorization Header:', authHeader)
    if (!authHeader) return new Response('Unauthorized', { status: 401, headers: cors })
    const token = authHeader.replace('Bearer ', '')

    // Authenticate the user token
    client.setAccessToken(token)
    const { data: userData, error: userErr } = await client.auth.getCurrentUser()
    if (userErr || !userData?.user) {
      console.error('User auth verification failed:', userErr)
      return new Response('Unauthorized', { status: 401, headers: cors })
    }
    const user = userData.user

    // Check if already analyzed
    const { data: cached } = await db.database.from('screenshots')
      .select('*')
      .eq('user_id', user.id)
      .eq('asset_id', assetId)
      .maybeSingle()
    if (cached) {
      return new Response(JSON.stringify(cached), { headers: { ...cors, 'Content-Type': 'application/json' } })
    }

    // Upload thumbnail to InsForge Storage bucket "thumbnails"
    const thumbBytes = Uint8Array.from(atob(base64Image), c => c.charCodeAt(0))
    const path = `${user.id}/${assetId}.jpg`
    const bucket = db.storage.from('thumbnails')
    const uploadResult = await bucket.upload(path, new Blob([thumbBytes], { type: 'image/jpeg' }))
    if (uploadResult.error) {
      throw new Error(`Storage upload failed: ${uploadResult.error.message}`)
    }
    const publicUrl = bucket.getPublicUrl(path)

    // Vision analysis via OpenRouter (billed to InsForge credits)
    const visionPrompt = `Analyze this screenshot. Return ONLY a JSON object — no markdown, no extra text:\n{\n  "title": "short descriptive title (max 8 words)",\n  "description": "2-3 sentences describing what this screenshot contains and why someone saved it",\n  "type": "event" | "product" | "place" | "contact" | "other",\n  "tags": ["tag1", "tag2", "tag3"],\n  "detectedDate": "YYYY-MM-DD or null"\n}`
    const gemRes = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${Deno.env.get('OPENROUTER_API_KEY')}`,
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [{
          role: 'user',
          content: [
            { type: 'text', text: visionPrompt },
            { type: 'image_url', image_url: { url: `data:image/jpeg;base64,${base64Image}` } },
          ],
        }],
        response_format: { type: 'json_object' },
      }),
    })
    if (!gemRes.ok) {
      const errBody = await gemRes.text()
      console.error('OpenRouter vision error:', gemRes.status, errBody)
      throw new Error(`OpenRouter vision call failed: ${gemRes.status} ${gemRes.statusText} - ${errBody}`)
    }
    const gemJson = await gemRes.json()
    const rawText = gemJson.choices[0].message.content
    const text = rawText.replace(/```json\n?|\n?```/g, '').trim()
    const analysis = JSON.parse(text)

    // gemini-embedding-001: embed the description for vector search (768 dims to match DB column)
    const embRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-embedding-001:embedContent?key=${Deno.env.get('GEMINI_KEY')}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: { parts: [{ text: `${analysis.title}. ${analysis.description}` }] },
          outputDimensionality: 768,
          taskType: 'RETRIEVAL_DOCUMENT',
        }),
      }
    )
    if (!embRes.ok) {
      const errBody = await embRes.text()
      console.error('Gemini embedding error:', embRes.status, errBody)
      throw new Error(`Embedding API call failed: ${embRes.status} ${embRes.statusText} - ${errBody}`)
    }
    const embJson = await embRes.json()
    const embedding = embJson.embedding.values

    // Insert into screenshots table (takes an array as per InsForge rules)
    const { data: screenshot, error: insertErr } = await db.database.from('screenshots').insert([{
      user_id: user.id,
      asset_id: assetId,
      thumbnail_url: uploadResult.data?.url || publicUrl,
      title: analysis.title,
      description: analysis.description,
      type: analysis.type,
      tags: analysis.tags,
      detected_date: analysis.detectedDate,
      embedding: JSON.stringify(embedding),
    }]).select().single()

    if (insertErr) {
      throw new Error(`Database insert failed: ${insertErr.message}`)
    }

    // Fire-and-forget: cluster in background
    db.functions.invoke('cluster', { body: { screenshotId: screenshot.id } }).catch((err) => {
      console.error('Clustering invocation background error', err)
    })

    return new Response(JSON.stringify(screenshot), { headers: { ...cors, 'Content-Type': 'application/json' } })
  } catch (e: any) {
    return new Response(JSON.stringify({ error: e.message }), { status: 500, headers: { ...cors, 'Content-Type': 'application/json' } })
  }
}
