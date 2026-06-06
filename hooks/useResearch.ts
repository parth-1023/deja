import { useState } from 'react'
import { ActionCard } from '../lib/types'
import { insforge } from '../lib/insforge'

export function useResearch(screenshotId: string) {
  const [cards, setCards] = useState<ActionCard[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function fetchCards() {
    setLoading(true)
    setError(null)
    try {
      const { data, error: fnErr } = (await insforge.functions.invoke('research', {
        body: { screenshotId },
      })) as any
      if (fnErr) throw new Error(fnErr.message)
      setCards(data?.cards ?? [])
    } catch (e: any) {
      setError(e.message)
      setCards([])
    } finally {
      setLoading(false)
    }
  }

  return { cards, loading, error, fetchCards }
}
