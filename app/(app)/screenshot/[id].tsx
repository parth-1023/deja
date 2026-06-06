import { View, Text, Image, ScrollView, TouchableOpacity, StyleSheet } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useEffect, useState } from 'react'
import { insforge } from '../../../lib/insforge'
import { AnalyzedScreenshot } from '../../../lib/types'

export default function ScreenshotDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()
  const [sc, setSc] = useState<AnalyzedScreenshot | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    insforge.database
      .from('screenshots')
      .select('*')
      .eq('id', id)
      .maybeSingle()
      .then(({ data, error }: any) => {
        if (data) {
          // Map snake_case database response keys to camelCase typescript model keys
          setSc({
            id: data.id,
            userId: data.user_id,
            assetId: data.asset_id,
            thumbnailUrl: data.thumbnail_url,
            title: data.title,
            description: data.description,
            type: data.type,
            tags: data.tags ?? [],
            detectedDate: data.detected_date,
            planId: data.plan_id,
            createdAt: data.created_at,
          })
        }
        setLoading(false)
      })
  }, [id])

  if (loading) {
    return (
      <View style={[s.container, s.center]}>
        <Text style={s.monoText}>[ LOADING_DOSSIER... ]</Text>
      </View>
    )
  }

  if (!sc) {
    return (
      <View style={[s.container, s.center]}>
        <Text style={s.monoText}>[ DOSSIER_NOT_FOUND ]</Text>
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()}>
          <Text style={s.backText}>[← BACK_TO_INDEX]</Text>
        </TouchableOpacity>
      </View>
    )
  }

  return (
    <ScrollView style={s.container} contentContainerStyle={s.content}>
      {/* Back nav indicator */}
      <TouchableOpacity style={s.backBtn} activeOpacity={0.7} onPress={() => router.back()}>
        <Text style={s.backText}>[← INDEX]</Text>
      </TouchableOpacity>

      {/* Screenshot image container */}
      <View style={s.imageFrame}>
        <Image source={{ uri: sc.thumbnailUrl }} style={s.image} resizeMode="contain" />
        <View style={s.cornerCrosshairTopLeft} />
        <View style={s.cornerCrosshairTopRight} />
        <View style={s.cornerCrosshairBottomLeft} />
        <View style={s.cornerCrosshairBottomRight} />
      </View>

      {/* Visual Canvas design title */}
      <Text style={s.title}>{sc.title || 'Untitled Capsule'}</Text>

      {/* Rounded border tag pills */}
      {sc.tags.length > 0 && (
        <View style={s.tags}>
          {sc.tags.map((tag) => (
            <View key={tag} style={s.tag}>
              <Text style={s.tagText}>#{tag.toUpperCase()}</Text>
            </View>
          ))}
        </View>
      )}

      {/* Description */}
      <Text style={s.desc}>{sc.description || 'No visual summary has been indexed for this capture.'}</Text>

      {/* Dotted Key-Value metadata table */}
      <View style={s.table}>
        <View style={s.tableHeader}>
          <Text style={s.tableHeaderText}>// CAPSULE_METADATA_SPEC</Text>
        </View>

        <View style={s.tableRow}>
          <Text style={s.tableLabel}>SAVED</Text>
          <Text style={s.tableDots}>............................................................</Text>
          <Text style={s.tableValue}>{new Date(sc.createdAt).toLocaleDateString()}</Text>
        </View>

        <View style={s.tableRow}>
          <Text style={s.tableLabel}>TYPE</Text>
          <Text style={s.tableDots}>............................................................</Text>
          <Text style={s.tableValue}>{sc.type.toUpperCase()}</Text>
        </View>

        <View style={s.tableRow}>
          <Text style={s.tableLabel}>ASSET_ID</Text>
          <Text style={s.tableDots}>............................................................</Text>
          <Text style={s.tableValue} numberOfLines={1}>{sc.assetId.slice(0, 14)}...</Text>
        </View>
      </View>

      {/* Full width Research action CTA */}
      <TouchableOpacity
        style={s.researchBtn}
        activeOpacity={0.9}
        onPress={() => router.push(`/(app)/research/${sc.id}`)}
      >
        <View style={s.researchLabel}>
          <Text style={s.researchSerif}>Research </Text>
          <Text style={s.researchMono}>THIS</Text>
        </View>
        <Text style={s.researchArrow}>→</Text>
      </TouchableOpacity>
    </ScrollView>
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
    paddingBottom: 40,
    gap: 16,
  },
  backBtn: {
    alignSelf: 'flex-start',
    paddingVertical: 4,
  },
  backText: {
    fontFamily: 'Courier',
    fontSize: 12,
    fontWeight: '700',
    color: '#8A8576',
  },
  imageFrame: {
    width: '100%',
    height: 320,
    backgroundColor: '#1A1F30', // Dusk navy (INK)
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#A8AFC0',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    padding: 8,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  cornerCrosshairTopLeft: {
    position: 'absolute',
    top: 4,
    left: 4,
    width: 10,
    height: 10,
    borderTopWidth: 1.5,
    borderLeftWidth: 1.5,
    borderColor: '#8FB7E0',
  },
  cornerCrosshairTopRight: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 10,
    height: 10,
    borderTopWidth: 1.5,
    borderRightWidth: 1.5,
    borderColor: '#8FB7E0',
  },
  cornerCrosshairBottomLeft: {
    position: 'absolute',
    bottom: 4,
    left: 4,
    width: 10,
    height: 10,
    borderBottomWidth: 1.5,
    borderLeftWidth: 1.5,
    borderColor: '#8FB7E0',
  },
  cornerCrosshairBottomRight: {
    position: 'absolute',
    bottom: 4,
    right: 4,
    width: 10,
    height: 10,
    borderBottomWidth: 1.5,
    borderRightWidth: 1.5,
    borderColor: '#8FB7E0',
  },
  title: {
    color: '#1A1F30',
    fontSize: 36,
    fontStyle: 'italic',
    fontWeight: '400',
    letterSpacing: -0.5,
  },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tag: {
    borderWidth: 1,
    borderColor: '#1A1F30',
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: 'rgba(26, 31, 48, 0.03)',
  },
  tagText: {
    color: '#1A1F30',
    fontFamily: 'Courier',
    fontSize: 10,
    fontWeight: '700',
  },
  desc: {
    color: '#1A1F30',
    fontSize: 15,
    lineHeight: 22,
    marginTop: 4,
  },
  table: {
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#A8AFC0',
    borderRadius: 6,
    padding: 12,
    backgroundColor: 'rgba(26, 31, 48, 0.02)',
  },
  tableHeader: {
    borderBottomWidth: 1,
    borderBottomColor: '#A8AFC0',
    paddingBottom: 8,
    marginBottom: 8,
  },
  tableHeaderText: {
    fontFamily: 'Courier',
    fontSize: 10,
    fontWeight: '700',
    color: '#8A8576',
  },
  tableRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    height: 28,
  },
  tableLabel: {
    fontFamily: 'Courier',
    fontSize: 11,
    fontWeight: '700',
    color: '#1A1F30',
  },
  tableDots: {
    flex: 1,
    color: '#A8AFC0',
    textAlign: 'center',
    fontSize: 10,
    marginHorizontal: 8,
  },
  tableValue: {
    fontFamily: 'Courier',
    fontSize: 11,
    fontWeight: '600',
    color: '#8A8576',
  },
  researchBtn: {
    backgroundColor: '#A6C8E8',
    borderRadius: 999,
    paddingVertical: 18,
    paddingHorizontal: 28,
    marginTop: 16,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#8FB7E0',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 18,
  },
  researchLabel: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  researchSerif: {
    color: '#1A1F30',
    fontFamily: 'Georgia',
    fontStyle: 'italic',
    fontSize: 22,
  },
  researchMono: {
    color: '#1A1F30',
    fontFamily: 'Courier',
    fontWeight: '700',
    fontSize: 14,
    letterSpacing: 1.5,
  },
  researchArrow: {
    color: '#1A1F30',
    fontFamily: 'Courier',
    fontSize: 18,
    fontWeight: '700',
  },
})
