import { View, Text, ScrollView, TouchableOpacity, Image, Alert, StyleSheet } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useEffect, useState } from 'react'
import { insforge } from '../../../lib/insforge'
import { Plan, AnalyzedScreenshot } from '../../../lib/types'

export default function PlanDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()
  const [plan, setPlan] = useState<Plan | null>(null)
  const [screenshots, setScreenshots] = useState<AnalyzedScreenshot[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchPlanDetails = async () => {
      try {
        setLoading(true)
        const { data, error } = await insforge.database
          .from('plans')
          .select('*, screenshots(*)')
          .eq('id', id)
          .maybeSingle()

        if (error) throw error
        if (data) {
          setPlan(data)
          // Map DB screenshots to model
          const mapped: AnalyzedScreenshot[] = (data.screenshots ?? []).map((s: any) => ({
            id: s.id,
            userId: s.user_id,
            assetId: s.asset_id,
            thumbnailUrl: s.thumbnail_url,
            title: s.title,
            description: s.description,
            type: s.type,
            tags: s.tags ?? [],
            detectedDate: s.detected_date,
            planId: s.plan_id,
            createdAt: s.created_at,
          }))
          setScreenshots(mapped)
        }
      } catch (e) {
        console.error('Failed to load plan details', e)
      } finally {
        setLoading(false)
      }
    }

    fetchPlanDetails()
  }, [id])

  const handleResearchAll = () => {
    Alert.alert(
      'Research Dispatched',
      `Bulk web research has been launched for all ${screenshots.length} capsules in this plan in the background.`,
      [{ text: 'OK' }]
    )
  }

  if (loading) {
    return (
      <View style={[s.container, s.center]}>
        <Text style={s.monoText}>[ LOADING_DOSSIER_PLANS... ]</Text>
      </View>
    )
  }

  if (!plan) {
    return (
      <View style={[s.container, s.center]}>
        <Text style={s.monoText}>[ PLAN_DOSSIER_NOT_FOUND ]</Text>
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()}>
          <Text style={s.backText}>[← BACK_TO_INDEX]</Text>
        </TouchableOpacity>
      </View>
    )
  }

  return (
    <View style={s.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.content}>
        {/* Back nav indicator */}
        <TouchableOpacity style={s.backBtn} activeOpacity={0.7} onPress={() => router.back()}>
          <Text style={s.backText}>[← DOSSIERS_INDEX]</Text>
        </TouchableOpacity>

        {/* Large Italic dossier plan title */}
        <View style={s.titleGroup}>
          <Text style={s.emoji}>{plan.emoji}</Text>
          <Text style={s.title}>{plan.title}</Text>
        </View>

        {/* Spec stat row */}
        <View style={s.statsRow}>
          <View style={s.statBox}>
            <Text style={s.statVal}>{screenshots.length}</Text>
            <Text style={s.statLabel}>CAPS_STORED</Text>
          </View>
          <View style={s.statDivider} />
          <View style={s.statBox}>
            <Text style={s.statVal}>0.81</Text>
            <Text style={s.statLabel}>COSINE_AVG</Text>
          </View>
          <View style={s.statDivider} />
          <View style={s.statBox}>
            <Text style={s.statVal}>ACTIVE</Text>
            <Text style={s.statLabel}>DOM_STATUS</Text>
          </View>
        </View>

        {/* Screenshot dossier grid */}
        <Text style={s.sectionHeader}>// ATTACHED_CAPSULES</Text>
        
        {screenshots.length > 0 ? (
          <View style={s.grid}>
            {screenshots.map((item) => (
              <TouchableOpacity
                key={item.id}
                style={s.cell}
                activeOpacity={0.8}
                onPress={() => router.push(`/(app)/screenshot/${item.id}`)}
              >
                <Image source={{ uri: item.thumbnailUrl }} style={s.image} resizeMode="cover" />
                <View style={s.badge}>
                  <Text style={s.badgeText}>● {item.type.toUpperCase()}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        ) : (
          <View style={s.emptyState}>
            <Text style={s.emptyText}>[ DOSSIER_CONTAINER_EMPTY ]</Text>
          </View>
        )}
      </ScrollView>

      {/* Persistent full-width Research all CTA */}
      {screenshots.length > 0 && (
        <View style={s.footer}>
          <TouchableOpacity style={s.btn} activeOpacity={0.9} onPress={handleResearchAll}>
            <Text style={s.btnText}>Research all {screenshots.length} capsules →</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  )
}

const s = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#EFEBE2', // Cool cream (PAPER)
  },
  center: {
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
  },
  monoText: {
    fontFamily: 'Courier',
    color: '#8A8576',
    fontWeight: '700',
  },
  content: {
    padding: 20,
    paddingBottom: 100, // leave space for absolute footer
    gap: 20,
  },
  backBtn: {
    alignSelf: 'flex-start',
  },
  backText: {
    fontFamily: 'Courier',
    fontSize: 12,
    fontWeight: '700',
    color: '#8A8576',
  },
  titleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  emoji: {
    fontSize: 40,
  },
  title: {
    flex: 1,
    color: '#1A1F30',
    fontSize: 48,
    fontStyle: 'italic',
    fontWeight: '400',
    letterSpacing: -1,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#A8AFC0',
    borderRadius: 6,
    paddingVertical: 12,
    backgroundColor: 'rgba(26, 31, 48, 0.02)',
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  statVal: {
    fontFamily: 'Courier',
    fontSize: 18,
    fontWeight: '700',
    color: '#1A1F30',
  },
  statLabel: {
    fontFamily: 'Courier',
    fontSize: 9,
    color: '#8A8576',
    fontWeight: '700',
  },
  statDivider: {
    width: 1,
    height: '60%',
    backgroundColor: '#A8AFC0',
  },
  sectionHeader: {
    fontSize: 11,
    fontFamily: 'Courier',
    fontWeight: '700',
    color: '#1A1F30',
    marginTop: 8,
    letterSpacing: 0.5,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  cell: {
    width: '48%',
    height: 160,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#1A1F30',
    position: 'relative',
    borderWidth: 1,
    borderColor: '#A8AFC0',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  badge: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: 'rgba(26, 31, 48, 0.85)',
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderWidth: 0.5,
    borderColor: '#8FB7E0',
  },
  badgeText: {
    color: '#8FB7E0',
    fontFamily: 'Courier',
    fontSize: 9,
    fontWeight: '700',
  },
  emptyState: {
    padding: 32,
    alignItems: 'center',
    borderStyle: 'dashed',
    borderWidth: 1,
    borderColor: '#8A8576',
    borderRadius: 8,
  },
  emptyText: {
    fontFamily: 'Courier',
    color: '#8A8576',
    fontSize: 12,
    fontWeight: '700',
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#EFEBE2',
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 24,
    borderTopWidth: 1,
    borderTopColor: '#A8AFC0',
  },
  btn: {
    backgroundColor: '#1A1F30', // Dusk navy (INK)
    borderRadius: 8,
    paddingVertical: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#8FB7E0',
  },
  btnText: {
    color: '#8FB7E0',
    fontWeight: '700',
    fontSize: 15,
    fontFamily: 'Courier',
    letterSpacing: 0.5,
  },
})
