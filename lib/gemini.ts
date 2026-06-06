import { GoogleGenerativeAI } from '@google/generative-ai'
import { GeminiAnalysis } from './types'

const genAI = new GoogleGenerativeAI(process.env.EXPO_PUBLIC_GEMINI_KEY || 'dummy_key')

const PROMPT = `Analyze this screenshot. Return ONLY a JSON object — no markdown, no extra text:
{
  "title": "short descriptive title (max 8 words)",
  "description": "2-3 sentences describing what this screenshot contains and why someone saved it",
  "type": "event" | "product" | "place" | "contact" | "other",
  "tags": ["tag1", "tag2", "tag3"],
  "detectedDate": "YYYY-MM-DD or null"
}`

export async function analyzeScreenshot(base64Image: string): Promise<GeminiAnalysis> {
  const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' })
  const result = await model.generateContent([
    { inlineData: { mimeType: 'image/jpeg', data: base64Image } },
    PROMPT,
  ])
  const text = result.response.text().replace(/```json\n?|\n?```/g, '').trim()
  return JSON.parse(text) as GeminiAnalysis
}

export async function embedText(text: string): Promise<number[]> {
  const model = genAI.getGenerativeModel({ model: 'text-embedding-004' })
  const result = await model.embedContent(text)
  return result.embedding.values
}
