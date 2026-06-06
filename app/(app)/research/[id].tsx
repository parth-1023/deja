import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, StyleSheet } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useEffect, useState, useRef } from 'react'
import { useResearch } from '../../../hooks/useResearch'
import { ActionCard } from '../../../components/ActionCard'

interface LogLine {
  time: string
  event: string
  status: string
}

const INITIAL_LOGS: LogLine[] = [
  { time: 'T+0.05s', event: 'DISPATCH', status: 'Spawning Replicas browser VM...' },
  { time: 'T+1.20s', event: 'CONNECT', status: 'Browser connected. Resolving proxies...' },
  { time: 'T+2.85s', event: 'NAVIGATE', status: 'Navigating to target web contents...' },
  { time: 'T+4.30s', event: 'SCRAPE', status: 'Scraping price tags and calendar details...' },
  { time: 'T+5.95s', event: 'COMPILE', status: 'Gemini compiling structured intent JSON...' },
  { time: 'T+7.10s', event: 'ARCHIVE', status: 'Storing resolved actions to InsForge...' },
  { time: 'T+8.00s', event: 'RESOLVED', status: 'Session completed successfully.' },
]

export default function ActionCardsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()
  const { cards, loading, error, fetchCards } = useResearch(id)
  
  const [logs, setLogs] = useState<LogLine[]>([])
  const [logIndex, setLogIndex] = useState(0)
  const [progress, setProgress] = useState(0)
  const logTimerRef = useRef<any>(null)

  useEffect(() => {
    // Start fetching cards
    fetchCards()
  }, [id])

  useEffect(() => {
    if (loading) {
      // Start logging animation
      setLogs([])
      setLogIndex(0)
      setProgress(10)
      
      logTimerRef.current = setInterval(() => {
        setLogIndex((prevIndex) => {
          if (prevIndex < INITIAL_LOGS.length - 1) {
            setProgress((prevProg) => Math.min(prevProg + 12, 95))
            setLogs((prevLogs) => [...prevLogs, INITIAL_LOGS[prevIndex]])
            return prevIndex + 1
          } else {
            clearInterval(logTimerRef.current)
            setProgress(100)
            return prevIndex
          }
        })
      }, 900)
    } else {
      if (logTimerRef.current) {
        clearInterval(logTimerRef.current)
      }
      setProgress(100)
    }

    return () => {
      if (logTimerRef.current) clearInterval(logTimerRef.current)
    }
  }, [loading])

  // Dark Loading Screen (Agent Run)
  if (loading || (progress < 100 && !error)) {
    return (
      <View style={s.darkContainer}>
        {/* Dossier Header */}
        <View style={s.logHeader}>
          <Text style={s.logHeaderText}>AGENT_RUN: ACTIVE_SESSION</Text>
          <ActivityIndicator color="#8FB7E0" size="small" />
        </View>

        {/* Pulse Status */}
        <View style={s.pulseGroup}>
          <Text style={s.pulseTitle}>Dispatching Replicas agent...</Text>
          <View style={s.progressBarBackground}>
            <View style={[s.progressBar, { width: `${progress}%` }]} />
          </View>
          <Text style={s.progressText}>{progress}% COMPLETION_ESTIMATE</Text>
        </View>

        {/* Logs Terminal Table */}
        <ScrollView style={s.terminal} contentContainerStyle={s.terminalContent}>
          <View style={s.terminalHeader}>
            <Text style={[s.terminalCol, s.colTime]}>TIME</Text>
            <Text style={[s.terminalCol, s.colEvent]}>EVENT</Text>
            <Text style={[s.terminalCol, s.colStatus]}>STATUS_LINE</Text>
          </View>

          {logs.map((log, i) => (
            <View key={i} style={s.terminalRow}>
              <Text style={[s.termText, s.colTime]}>{log.time}</Text>
              <Text style={[s.termText, s.colEvent, s.eventHighlight]}>{log.event}</Text>
              <Text style={[s.termText, s.colStatus]}>{log.status}</Text>
            </View>
          ))}

          {/* Blinking Cursor on last line */}
          <View style={s.terminalRow}>
            <Text style={[s.termText, s.colTime]}>T+...</Text>
            <Text style={[s.termText, s.colEvent, s.eventBlink]}>PENDING</Text>
            <Text style={[s.termText, s.colStatus, s.blinkText]}>_</Text>
          </View>
        </ScrollView>

        <Text style={s.poweredBy}>POWERED_BY / REPLICAS_AGENT_VM</Text>
      </View>
    )
  }

  // Light Success Screen (Intents Resolved)
  return (
    <ScrollView style={s.lightContainer} contentContainerStyle={s.lightContent}>
      {/* Back button */}
      <TouchableOpacity style={s.backBtn} activeOpacity={0.7} onPress={() => router.back()}>
        <Text style={s.backText}>[← BACK_TO_DOSSIER]</Text>
      </TouchableOpacity>

      {/* Action Headline */}
      <View style={s.headlineGroup}>
        <Text style={s.headline}>
          {cards.length > 0
            ? `Deja found ${cards.length} way${cards.length > 1 ? 's' : ''} forward.`
            : 'Deja scanned, but resolved no intents.'}
        </Text>
        <Text style={s.subheadline}>
          Structured actions extracted via autonomous web research agent.
        </Text>
      </View>

      {error ? (
        <View style={s.errorState}>
          <Text style={s.errorText}>[ RESEARCH_PIPELINE_ERROR ]</Text>
          <Text style={s.errorSubtext}>{error}</Text>
          <TouchableOpacity style={s.retryBtn} onPress={fetchCards}>
            <Text style={s.retryText}>RETRY_RESEARCH</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={s.cardsGroup}>
          {cards.map((card, i) => (
            <ActionCard key={i} card={card} />
          ))}
        </View>
      )}
    </ScrollView>
  )
}

const s = StyleSheet.create({
  darkContainer: {
    flex: 1,
    backgroundColor: '#1A1F30', // INK dusk navy
    padding: 20,
    justifyContent: 'space-between',
  },
  logHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#A8AFC0',
    paddingBottom: 12,
  },
  logHeaderText: {
    fontFamily: 'Courier',
    color: '#8A8576',
    fontWeight: '700',
    fontSize: 12,
  },
  pulseGroup: {
    marginVertical: 24,
    gap: 8,
  },
  pulseTitle: {
    color: '#EFEBE2',
    fontSize: 24,
    fontStyle: 'italic',
    fontWeight: '300',
  },
  progressBarBackground: {
    height: 6,
    backgroundColor: 'rgba(239, 235, 226, 0.1)',
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    backgroundColor: '#8FB7E0', // Accent Sky blue
  },
  progressText: {
    fontFamily: 'Courier',
    fontSize: 10,
    color: '#8A8576',
    fontWeight: '700',
  },
  terminal: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.2)',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(172, 175, 192, 0.2)',
  },
  terminalContent: {
    padding: 12,
  },
  terminalHeader: {
    flexDirection: 'row',
    borderBottomWidth: 0.5,
    borderBottomColor: 'rgba(168, 175, 192, 0.3)',
    paddingBottom: 6,
    marginBottom: 8,
  },
  terminalCol: {
    fontFamily: 'Courier',
    fontSize: 9,
    fontWeight: '700',
    color: '#8A8576',
  },
  colTime: { width: '18%' },
  colEvent: { width: '22%' },
  colStatus: { width: '60%' },
  terminalRow: {
    flexDirection: 'row',
    marginBottom: 6,
  },
  termText: {
    fontFamily: 'Courier',
    fontSize: 10,
    color: '#A8AFC0',
  },
  eventHighlight: {
    color: '#8FB7E0',
    fontWeight: '700',
  },
  eventBlink: {
    color: '#E5B59C',
    fontWeight: '700',
  },
  blinkText: {
    color: '#8FB7E0',
    fontWeight: '700',
  },
  poweredBy: {
    textAlign: 'center',
    fontFamily: 'Courier',
    fontSize: 10,
    color: '#8A8576',
    fontWeight: '700',
    marginTop: 16,
  },
  
  // Light success styles
  lightContainer: {
    flex: 1,
    backgroundColor: '#EFEBE2', // PAPER cool cream
  },
  lightContent: {
    padding: 20,
    paddingBottom: 40,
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
  headlineGroup: {
    gap: 6,
  },
  headline: {
    fontSize: 32,
    fontStyle: 'italic',
    color: '#1A1F30',
    fontWeight: '400',
    lineHeight: 38,
  },
  subheadline: {
    fontSize: 14,
    color: '#8A8576',
    lineHeight: 20,
  },
  cardsGroup: {
    gap: 8,
  },
  errorState: {
    padding: 32,
    alignItems: 'center',
    backgroundColor: 'rgba(26, 31, 48, 0.05)',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#EC4899',
    gap: 12,
  },
  errorText: {
    fontFamily: 'Courier',
    color: '#EC4899',
    fontWeight: '700',
    fontSize: 14,
  },
  errorSubtext: {
    color: '#1A1F30',
    fontSize: 13,
    textAlign: 'center',
  },
  retryBtn: {
    backgroundColor: '#1A1F30',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#8FB7E0',
  },
  retryText: {
    color: '#8FB7E0',
    fontFamily: 'Courier',
    fontWeight: '700',
    fontSize: 11,
  },
})
