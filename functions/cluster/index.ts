// @ts-nocheck
import { createAdminClient } from 'https://esm.sh/@insforge/sdk@latest'

declare const Deno: any

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, content-type',
}
const THRESHOLD = 0.75

export default async function(req: Request) {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  try {
    const { screenshotId } = await req.json()
    const baseUrl = Deno.env.get('INSFORGE_URL') || Deno.env.get('INSFORGE_BASE_URL') || 'https://pmf38825.us-east.insforge.app'
    const apiKey = Deno.env.get('INSFORGE_SERVICE_ROLE_KEY') || Deno.env.get('API_KEY')!
    const db = createAdminClient({ baseUrl, apiKey })

    const { data: sc, error: scErr } = await db.database.from('screenshots')
      .select('id,user_id,title,embedding,plan_id')
      .eq('id', screenshotId)
      .maybeSingle()
    
    if (scErr || !sc) {
      throw new Error(`Screenshot not found: ${screenshotId}`)
    }
    
    if (sc.plan_id) {
      return new Response('ok', { headers: cors }) // already clustered
    }

    // Call find_similar_screenshots database RPC
    const { data: similar, error: rpcErr } = await db.database.rpc('find_similar_screenshots', {
      query_embedding: JSON.stringify(sc.embedding),
      target_user_id: sc.user_id,
      threshold: THRESHOLD,
      exclude_id: screenshotId,
    })

    if (rpcErr) {
      throw new Error(`RPC find_similar_screenshots failed: ${rpcErr.message}`)
    }

    if (!similar || similar.length === 0) {
      return new Response('ok', { headers: cors })
    }

    const withPlan = (similar as any[]).find(s => s.plan_id)
    if (withPlan) {
      await db.database.from('screenshots').update({ plan_id: withPlan.plan_id }).eq('id', screenshotId)
    } else {
      // Create a new plan — use Gemini to name it
      const titles = [sc.title, ...(similar as any[]).map(s => s.title)].join(', ')
      const gemRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${Deno.env.get('GEMINI_KEY')}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contents: [{ parts: [{ text: `Give a short plan name (2-4 words) and one emoji for a collection of screenshots titled: ${titles}. Return ONLY a JSON object: {"title":"Plan Name","emoji":"🎯"}` }] }] }),
        }
      )
      
      let planInfo = { title: 'New Plan', emoji: '📁' }
      if (gemRes.ok) {
        const nameJson = await gemRes.json()
        const rawText = nameJson.candidates[0].content.parts[0].text
        const text = rawText.replace(/```json\n?|\n?```/g, '').trim()
        planInfo = JSON.parse(text)
      } else {
        console.warn(`Gemini API naming failed: ${gemRes.statusText}`)
      }

      // Database inserts take an array
      const { data: plan, error: planErr } = await db.database.from('plans').insert([{
        user_id: sc.user_id,
        title: planInfo.title,
        emoji: planInfo.emoji,
      }]).select().single()

      if (planErr || !plan) {
        throw new Error(`Failed to create plan: ${planErr?.message}`)
      }

      const allIds = [screenshotId, ...(similar as any[]).map(s => s.id)]
      await db.database.from('screenshots').update({ plan_id: plan.id }).in('id', allIds)
    }

    return new Response('ok', { headers: cors })
  } catch (e: any) {
    return new Response(JSON.stringify({ error: e.message }), { status: 500, headers: { ...cors, 'Content-Type': 'application/json' } })
  }
}
