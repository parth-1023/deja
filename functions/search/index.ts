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
    const { query } = await req.json()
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

    // Embed the query text using gemini-embedding-001 (768 dims to match DB column)
    const embRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-embedding-001:embedContent?key=${Deno.env.get('GEMINI_KEY')}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: { parts: [{ text: query }] },
          outputDimensionality: 768,
          taskType: 'RETRIEVAL_QUERY',
        }),
      }
    )
    if (!embRes.ok) {
      const errBody = await embRes.text()
      console.error('Gemini embedding error:', embRes.status, errBody)
      throw new Error(`Embedding API call failed: ${embRes.status} ${embRes.statusText} - ${errBody}`)
    }
    const embJson = await embRes.json()
    const queryEmbedding = embJson.embedding.values

    // Call search_screenshots database RPC (default threshold = 0.60)
    const { data: screenshots, error: rpcErr } = await db.database.rpc('search_screenshots', {
      query_embedding: JSON.stringify(queryEmbedding),
      target_user_id: user.id,
      match_count: 10,
    })

    if (rpcErr) {
      throw new Error(`Search RPC failed: ${rpcErr.message}`)
    }

    return new Response(JSON.stringify({ screenshots: screenshots ?? [] }), { headers: { ...cors, 'Content-Type': 'application/json' } })
  } catch (e: any) {
    return new Response(JSON.stringify({ error: e.message }), { status: 500, headers: { ...cors, 'Content-Type': 'application/json' } })
  }
}
