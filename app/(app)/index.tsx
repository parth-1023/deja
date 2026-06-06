import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { useEffect, useState } from 'react'
import { SearchBar } from '../../components/SearchBar'
import { ScreenshotGrid } from '../../components/ScreenshotGrid'
import { PlanCard } from '../../components/PlanCard'
import { LoadingPulse } from '../../components/LoadingPulse'
import { useSearch } from '../../hooks/useSearch'
import { usePlans } from '../../hooks/usePlans'
import { useAuth } from '../../hooks/useAuth'
import { insforge } from '../../lib/insforge'
import { AnalyzedScreenshot } from '../../lib/types'
import { mapScreenshot } from '../../lib/mappers'

export default function HomeScreen() {
  const [query, setQuery] = useState('')
  const [recents, setRecents] = useState<AnalyzedScreenshot[]>([])
  const [recentsLoading, setRecentsLoading] = useState(true)
  const { results, loading: searchLoading, error: searchError, search } = useSearch()
  const { plans, loading: plansLoading } = usePlans()
  const { signOut } = useAuth()

  const fetchRecents = async () => {
    try {
      setRecentsLoading(true)
      const { data } = await insforge.database
        .from('screenshots')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(20)
      setRecents((data ?? []).map(mapScreenshot))
    } catch (e) {
      console.error('Failed to fetch recent screenshots', e)
    } finally {
      setRecentsLoading(false)
    }
  }

  useEffect(() => {
    fetchRecents()
  }, [results]) // reload recents after searching (since fresh items might be analyzed)

  const displayed = results.length > 0 ? results : recents
  const isScreenLoading = searchLoading || recentsLoading

  return (
    <View style={s.container}>
      {/* Corner gradient bloom */}
      <LinearGradient
        pointerEvents="none"
        colors={['rgba(143,183,224,0.55)', 'rgba(143,183,224,0)']}
        start={{ x: 1, y: 0 }}
        end={{ x: 0.2, y: 0.7 }}
        style={s.gradientTopRight}
      />
      <LinearGradient
        pointerEvents="none"
        colors={['rgba(184,168,224,0.45)', 'rgba(184,168,224,0)']}
        start={{ x: 0, y: 1 }}
        end={{ x: 0.7, y: 0.3 }}
        style={s.gradientBottomLeft}
      />

      {/* Top status row matching login design */}
      <View style={s.topBar}>
        <View style={s.signalGroup}>
          <Text style={s.signalText}>// SIGNAL_OK</Text>
          <View style={s.signalLine} />
        </View>
        <TouchableOpacity style={s.signOutBtn} activeOpacity={0.7} onPress={signOut}>
          <Text style={s.signOutText}>[ SIGN_OUT ]</Text>
        </TouchableOpacity>
      </View>

      <Text style={s.versionTag}>MEM.LOG / 2026.V1</Text>

      <Text style={s.hero}>Deja.</Text>

      <SearchBar value={query} onChangeText={setQuery} onSubmit={() => search(query)} />

      {searchError && (
        <View style={s.errorContainer}>
          <Text style={s.errorText}>[ SEARCH_PIPELINE_ERROR ]</Text>
          <Text style={s.errorSubtext}>{searchError}</Text>
        </View>
      )}

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.scrollContent}>
        {!plansLoading && plans.length > 0 && (
          <View style={s.plansContainer}>
            <Text style={s.sectionHeader}>// CLUSTERED_PLANS ({plans.length})</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={s.plansScroll}
            >
              {plans.map((p, idx) => (
                <PlanCard key={p.id} plan={p} index={idx} />
              ))}
            </ScrollView>
          </View>
        )}

        <View style={s.gridContainer}>
          <Text style={s.sectionHeader}>
            // {results.length > 0 ? `SEARCH_RESULTS (${results.length})` : 'RECENT_CAPSULES'}
          </Text>

          {isScreenLoading ? (
            <LoadingPulse />
          ) : displayed.length > 0 ? (
            <ScreenshotGrid screenshots={displayed} />
          ) : (
            <View style={s.emptyState}>
              <Text style={s.emptyText}>[ NO_CAPSULES_FOUND ]</Text>
              <Text style={s.emptySubtext}>Type a query to search or capture some screenshots.</Text>
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  )
}

const s = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#EFEBE2', // PAPER cream
    paddingHorizontal: 16,
    overflow: 'hidden',
  },
  gradientTopRight: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: '85%',
    height: '45%',
  },
  gradientBottomLeft: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    width: '85%',
    height: '45%',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  signalGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  signalText: {
    color: '#3A6FA8',
    fontFamily: 'Courier',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  signalLine: {
    height: 1,
    flex: 1,
    backgroundColor: 'rgba(58,111,168,0.35)',
  },
  signOutBtn: {
    paddingLeft: 12,
    paddingVertical: 4,
  },
  signOutText: {
    color: '#8A8576',
    fontFamily: 'Courier',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  versionTag: {
    color: '#1A1F30',
    fontFamily: 'Courier',
    fontSize: 11,
    fontWeight: '700',
    marginTop: 6,
    opacity: 0.7,
  },
  hero: {
    color: '#1A1F30',
    fontSize: 64,
    fontFamily: 'Georgia',
    fontStyle: 'italic',
    letterSpacing: -2,
    marginTop: 16,
    lineHeight: 70,
  },
  tagline: {
    color: '#1A1F30',
    fontSize: 18,
    fontFamily: 'Georgia',
    lineHeight: 24,
    marginTop: 4,
    marginBottom: 16,
  },
  scrollContent: {
    paddingBottom: 32,
  },
  plansContainer: {
    marginTop: 8,
    marginBottom: 20,
  },
  plansScroll: {
    paddingVertical: 8,
  },
  gridContainer: {
    flex: 1,
  },
  sectionHeader: {
    fontSize: 11,
    fontFamily: 'Courier',
    fontWeight: '700',
    color: '#1A1F30',
    marginTop: 16,
    marginBottom: 12,
    letterSpacing: 0.5,
  },
  emptyState: {
    padding: 48,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  emptyText: {
    fontFamily: 'Courier',
    fontWeight: '700',
    color: '#8A8576',
    fontSize: 14,
  },
  emptySubtext: {
    color: '#A8AFC0',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
  },
  errorContainer: {
    marginVertical: 12,
    padding: 16,
    backgroundColor: 'rgba(236, 72, 153, 0.08)',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#EC4899',
    alignItems: 'center',
    gap: 4,
  },
  errorText: {
    fontFamily: 'Courier',
    color: '#EC4899',
    fontWeight: '700',
    fontSize: 12,
  },
  errorSubtext: {
    color: '#EFEBE2',
    fontSize: 12,
    textAlign: 'center',
  },
})
