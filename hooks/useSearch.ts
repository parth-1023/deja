import { useState } from 'react'
import { Alert, Linking } from 'react-native'
import { AnalyzedScreenshot } from '../lib/types'
import { requestPhotoPermission, getScreenshotAssets, assetToBase64 } from '../lib/screenshots'
import { insforge } from '../lib/insforge'
import { mapScreenshot } from '../lib/mappers'

export function useSearch() {
  const [results, setResults] = useState<AnalyzedScreenshot[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function search(query: string) {
    console.log('[search] start', query)
    if (!query.trim()) return
    setLoading(true)
    setError(null)
    try {
      const granted = await requestPhotoPermission()
      console.log('[search] photo permission granted:', granted)
      if (!granted) {
        Alert.alert('Photos Access Required', 'Deja needs access to your Screenshots album.', [
          { text: 'Open Settings', onPress: () => Linking.openURL('app-settings:') },
          { text: 'Cancel' },
        ])
        return
      }

      const assets = await getScreenshotAssets()
      console.log('[search] assets found:', assets.length)

      // Find which assets are not yet analyzed (use database.from instead of from)
      const { data: existing } = await insforge.database.from('screenshots').select('asset_id') as any
      const knownIds = new Set((existing ?? []).map((s: any) => s.asset_id))
      const fresh = assets.filter(a => !knownIds.has(a.id)).slice(0, 10)

      // Analyze fresh screenshots sequentially to avoid Gemini rate limits
      for (const asset of fresh) {
        try {
          const base64Image = await assetToBase64(asset)
          const res: any = await insforge.functions.invoke('analyze', { body: { assetId: asset.id, base64Image } })
          if (res?.error) {
            console.error(`[analyze ${asset.id}] error:`, res.error?.error || res.error?.message || JSON.stringify(res.error))
          } else {
            console.log(`[analyze ${asset.id}] ok`)
          }
        } catch (e) {
          console.error(`[analyze ${asset.id}] threw:`, e)
        }
      }

      // Vector search via function invocation
      console.log('[search] calling /search function')
      const { data } = (await insforge.functions.invoke('search', { body: { query } })) as any
      console.log('[search] response', data)
      setResults((data?.screenshots ?? []).map(mapScreenshot))
    } catch (e: any) {
      console.error('[search] error', e)
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  return { results, loading, error, search }
}
