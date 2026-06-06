import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { LinearGradient } from 'expo-linear-gradient'
import { useAuth } from '../../hooks/useAuth'

const INK = '#1A1F30'
const PAPER = '#EFEBE2'
const ACCENT = '#8FB7E0'
const MUTED = '#8A8576'
const MID = '#A8AFC0'

export default function LoginScreen() {
  const { signInWithGoogle } = useAuth()

  return (
    <SafeAreaView style={s.safe} edges={['top', 'bottom']}>
      {/* Corner gradient bloom */}
      <LinearGradient
        pointerEvents="none"
        colors={['rgba(143,183,224,0.40)', 'rgba(143,183,224,0)']}
        start={{ x: 1, y: 0 }}
        end={{ x: 0.2, y: 0.7 }}
        style={s.gradientTopRight}
      />
      <LinearGradient
        pointerEvents="none"
        colors={['rgba(184,168,224,0.35)', 'rgba(184,168,224,0)']}
        start={{ x: 0, y: 1 }}
        end={{ x: 0.7, y: 0.3 }}
        style={s.gradientBottomLeft}
      />

      {/* Top status bar */}
      <View style={s.topBar}>
        <View style={s.signalGroup}>
          <Text style={s.signalText}>// SIGNAL_OK</Text>
          <View style={s.signalLine} />
        </View>
        <Text style={s.timestamp}>// 00:01</Text>
      </View>

      <Text style={s.versionTag}>MEM.LOG / 2026.V1</Text>

      {/* Hero */}
      <View style={s.hero}>
        <Text style={s.logo}>Deja.</Text>
        <Text style={s.tagline}>Every screenshot is an unfinished{'\n'}thought.</Text>
        <Text style={s.taglineEmph}>Finish them.</Text>

        <View style={s.chipsRow}>
          <Chip label="REF_001" />
          <Chip label="INTENT_LAYER" />
          <Chip label="V0.1" />
        </View>
      </View>

      {/* Auth section */}
      <View style={s.authSection}>
        <Text style={s.authLabel}>AUTH_CHANNEL  ↓</Text>

        <TouchableOpacity style={s.primaryBtn} activeOpacity={0.85} onPress={signInWithGoogle}>
          <Text style={s.primaryBtnText}>CONTINUE_WITH_GOOGLE</Text>
          <Text style={s.primaryBtnArrow}>→</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={s.secondaryBtn}
          activeOpacity={0.85}
          onPress={() => Alert.alert('Coming soon', 'Email + password login is not yet enabled.')}
        >
          <Text style={s.secondaryBtnText}>EMAIL_/_PASSWORD</Text>
          <Text style={s.secondaryBtnArrow}>→</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  )
}

function Chip({ label }: { label: string }) {
  return (
    <View style={s.chip}>
      <Text style={s.chipText}>{label}</Text>
    </View>
  )
}

const s = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: INK,
    paddingHorizontal: 24,
    justifyContent: 'space-between',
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
    color: ACCENT,
    fontFamily: 'Courier',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  signalLine: {
    height: 1,
    flex: 1,
    backgroundColor: 'rgba(143,183,224,0.35)',
  },
  timestamp: {
    color: PAPER,
    fontFamily: 'Courier',
    fontSize: 11,
    fontWeight: '700',
    marginLeft: 12,
  },
  versionTag: {
    color: PAPER,
    fontFamily: 'Courier',
    fontSize: 11,
    fontWeight: '700',
    marginTop: 6,
    opacity: 0.85,
  },
  hero: {
    alignItems: 'flex-start',
    gap: 18,
  },
  logo: {
    color: PAPER,
    fontSize: 120,
    fontFamily: 'Georgia',
    fontStyle: 'italic',
    fontWeight: '400',
    letterSpacing: -3,
    lineHeight: 130,
  },
  tagline: {
    color: PAPER,
    fontSize: 22,
    fontFamily: 'Georgia',
    lineHeight: 30,
  },
  taglineEmph: {
    color: PAPER,
    fontSize: 22,
    fontFamily: 'Georgia',
    lineHeight: 30,
    marginTop: -8,
  },
  chipsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  chip: {
    borderWidth: 1,
    borderColor: 'rgba(168,175,192,0.4)',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 5,
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  chipText: {
    color: MID,
    fontFamily: 'Courier',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  authSection: {
    gap: 12,
    paddingBottom: 8,
  },
  authLabel: {
    color: MUTED,
    fontFamily: 'Courier',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
    marginBottom: 4,
  },
  primaryBtn: {
    backgroundColor: PAPER,
    borderRadius: 999,
    paddingVertical: 18,
    paddingHorizontal: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: ACCENT,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 16,
  },
  primaryBtnText: {
    color: INK,
    fontFamily: 'Courier',
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 1.2,
  },
  primaryBtnArrow: {
    color: INK,
    fontFamily: 'Courier',
    fontSize: 14,
    fontWeight: '700',
  },
  secondaryBtn: {
    borderWidth: 1,
    borderColor: 'rgba(168,175,192,0.35)',
    borderRadius: 999,
    paddingVertical: 18,
    paddingHorizontal: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  secondaryBtnText: {
    color: MID,
    fontFamily: 'Courier',
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 1.2,
  },
  secondaryBtnArrow: {
    color: MID,
    fontFamily: 'Courier',
    fontSize: 14,
    fontWeight: '700',
  },
})
