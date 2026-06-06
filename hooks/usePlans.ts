import { useEffect, useState } from 'react'
import { Plan } from '../lib/types'
import { insforge } from '../lib/insforge'

export function usePlans() {
  const [plans, setPlans] = useState<Plan[]>([])
  const [loading, setLoading] = useState(true)

  const fetchPlans = async () => {
    try {
      setLoading(true)
      const { data } = await insforge.database
        .from('plans')
        .select('*, screenshots(id, thumbnail_url, title, type)')
        .order('created_at', { ascending: false })
      setPlans(data ?? [])
    } catch (e) {
      console.error('Failed to fetch plans', e)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchPlans()
  }, [])

  return { plans, loading, refetch: fetchPlans }
}
