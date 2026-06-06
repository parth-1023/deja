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
    const { screenshotId } = await req.json()
    const baseUrl = Deno.env.get('INSFORGE_URL') || Deno.env.get('INSFORGE_BASE_URL') || 'https://pmf38825.us-east.insforge.app'
    const apiKey = Deno.env.get('INSFORGE_SERVICE_ROLE_KEY') || Deno.env.get('API_KEY')!
    const anonKey = Deno.env.get('INSFORGE_ANON_KEY') || apiKey
    const client = createClient({ baseUrl, anonKey, isServerMode: true })
    const db = createAdminClient({ baseUrl, apiKey })

    const authHeader = req.headers.get('Authorization')
    if (!authHeader) return new Response('Unauthorized', { status: 401, headers: cors })
    const token = authHeader.replace('Bearer ', '')

    // Authenticate the user token
    client.setAccessToken(token)
    const { data: userData, error: userErr } = await client.auth.getCurrentUser()
    if (userErr || !userData?.user) {
      return new Response('Unauthorized', { status: 401, headers: cors })
    }
    const user = userData.user

    // Return cached research if available
    const { data: cached } = await db.database.from('research_results')
      .select('cards')
      .eq('screenshot_id', screenshotId)
      .maybeSingle()
    if (cached) {
      return new Response(JSON.stringify({ cards: cached.cards }), { headers: { ...cors, 'Content-Type': 'application/json' } })
    }

    const { data: sc } = await db.database.from('screenshots')
      .select('title,description,type,tags')
      .eq('id', screenshotId)
      .eq('user_id', user.id)
      .maybeSingle()
    if (!sc) {
      return new Response('Not found', { status: 404, headers: cors })
    }

    const today = new Date().toISOString().slice(0, 10)
    const prompt = `You are a research agent. Today's date is ${today}.
Given this screenshot context:
Title: ${sc.title}
Description: ${sc.description}
Type: ${sc.type}
Tags: ${sc.tags.join(', ')}

Return a JSON array of 1-3 action cards:
[{
  "type": "BuyTickets" | "BestPrice" | "AddToCalendar" | "GetDirections" | "SaveContact" | "PlanTrip",
  "title": "short action label (for PlanTrip: '<N>-day trip to <Place Name>')",
  "subtitle": "supporting detail. For PlanTrip: a 3-4 day itinerary as plain text with \\n line breaks. Each line is ONE full day packed with 3-4 specific named attractions, restaurants, or neighborhoods (use real, well-known places at this location — not generic terms). Example: 'Day 1 — Arrival: morning coffee at Sandholt Bakery, afternoon visit to Hallgrímskirkja and the Sun Voyager sculpture, dinner at Dill Restaurant in central Reykjavík.\\nDay 2 — Golden Circle: drive to Þingvellir National Park, lunch at Friðheimar tomato greenhouse, see Geysir and Gullfoss waterfall.\\nDay 3 — South Coast: Seljalandsfoss and Skógafoss waterfalls, lunch in Vík, walk Reynisfjara black-sand beach.'. Always name specific places — never say 'a local restaurant' or 'the famous waterfall'.",
  "url": "direct URL (for BuyTickets/BestPrice)",
  "price": "price string (BestPrice only)",
  "date": "YYYY-MM-DD (AddToCalendar or PlanTrip start date — for PlanTrip, pick a Friday or Saturday within the next 4 weeks AFTER ${today}; never use a date in the past)",
  "venue": "venue name (BuyTickets only)",
  "address": "full address (GetDirections only)",
  "name": "full name (SaveContact only)",
  "phone": "phone number (SaveContact only)",
  "email": "email (SaveContact only)"
}]

Card-type selection guidance:
- If the screenshot is a place (type=place): include a "PlanTrip" card with a detailed 3-4 day itinerary in subtitle (named attractions per day, no generic placeholders) plus a "GetDirections" card.
- If the screenshot is an event: include "BuyTickets" and "AddToCalendar".
- If a product: include "BestPrice".
- If a contact: include "SaveContact".

Return ONLY the JSON array. Only include cards you are confident about.`

    let cards: any[] = []

    // 1) Primary: Replicas autonomous browser agent (real web research)
    const replicasKey = Deno.env.get('REPLICAS_API_KEY')
    if (replicasKey) {
      try {
        const repRes = await fetch('https://api.replicas.run/v1/agents/run', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${replicasKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            prompt,
            tools: ['browser', 'web_search'],
            timeout: 30000,
          }),
        })
        if (repRes.ok) {
          const repJson = await repRes.json()
          const rawOutput = repJson.output ?? repJson.result ?? repJson.content ?? '[]'
          const text = typeof rawOutput === 'string'
            ? rawOutput.replace(/```json\n?|\n?```/g, '').trim()
            : JSON.stringify(rawOutput)
          const parsed = JSON.parse(text)
          cards = Array.isArray(parsed) ? parsed : (parsed.cards ?? [])
          console.log('[research] Replicas returned', cards.length, 'cards')
        } else {
          const errBody = await repRes.text()
          console.warn('[research] Replicas failed:', repRes.status, errBody.slice(0, 200))
        }
      } catch (e: any) {
        console.warn('[research] Replicas threw:', e.message)
      }
    }

    // 2) Fallback: OpenRouter (billed to InsForge credits)
    if (cards.length === 0) {
      try {
        const orRes = await fetch('https://openrouter.ai/api/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${Deno.env.get('OPENROUTER_API_KEY')}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: 'google/gemini-2.5-flash',
            messages: [{ role: 'user', content: prompt }],
            response_format: { type: 'json_object' },
          }),
        })
        if (!orRes.ok) {
          const errBody = await orRes.text()
          console.error('[research] OpenRouter fallback failed:', orRes.status, errBody)
        } else {
          const orJson = await orRes.json()
          const raw = orJson.choices?.[0]?.message?.content ?? '[]'
          const cleaned = raw.replace(/```json\n?|\n?```/g, '').trim()
          const parsed = JSON.parse(cleaned)
          cards = Array.isArray(parsed) ? parsed : (parsed.cards ?? [])
          console.log('[research] OpenRouter fallback returned', cards.length, 'cards')
        }
      } catch (e: any) {
        console.error('[research] OpenRouter fallback threw:', e.message)
      }
    }

    // Fallback so the UI always shows at least one actionable card
    if (cards.length === 0) {
      cards = [{
        type: 'BestPrice',
        title: `Search for: ${sc.title}`,
        subtitle: 'No specific intents detected — try a web search',
        url: 'https://google.com/search?q=' + encodeURIComponent(sc.title),
      }]
    }

    // Cache the research result in database
    await db.database.from('research_results').upsert([{
      screenshot_id: screenshotId,
      cards: cards
    }])

    return new Response(JSON.stringify({ cards }), { headers: { ...cors, 'Content-Type': 'application/json' } })
  } catch (e: any) {
    return new Response(JSON.stringify({ error: e.message, cards: [] }), { status: 500, headers: { ...cors, 'Content-Type': 'application/json' } })
  }
}
