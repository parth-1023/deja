import { FlatList, Image, TouchableOpacity, View, Text, StyleSheet } from 'react-native'
import { useRouter } from 'expo-router'
import { AnalyzedScreenshot } from '../lib/types'

interface Props {
  screenshots: AnalyzedScreenshot[]
}

const TYPE_LABELS = {
  event: 'EVENT',
  product: 'PRODUCT',
  place: 'PLACE',
  contact: 'CONTACT',
  other: 'OTHER',
} as const

export function ScreenshotGrid({ screenshots }: Props) {
  const router = useRouter()

  return (
    <FlatList
      data={screenshots}
      numColumns={2}
      keyExtractor={(item) => item.id}
      columnWrapperStyle={s.row}
      contentContainerStyle={s.container}
      scrollEnabled={false} // Parent ScrollView handles scrolling
      renderItem={({ item }) => (
        <TouchableOpacity
          style={s.cell}
          activeOpacity={0.8}
          onPress={() => router.push(`/(app)/screenshot/${item.id}`)}
        >
          <Image source={{ uri: item.thumbnailUrl }} style={s.image} resizeMode="cover" />
          
          {/* Metadata Intent Badge */}
          <View style={s.badge}>
            <Text style={s.badgeText}>
              ● {TYPE_LABELS[item.type] || 'ARCHIVE'}
            </Text>
          </View>

          {/* Dotted border overlay decoration */}
          <View style={s.overlayBorder} />
        </TouchableOpacity>
      )}
    />
  )
}

const s = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  row: {
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  cell: {
    width: '48%',
    height: 160,
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: '#1A1F30',
    position: 'relative',
    borderWidth: 1,
    borderColor: '#A8AFC0',
  },
  image: {
    width: '100%',
    height: '100%',
    opacity: 0.9,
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
  overlayBorder: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderWidth: 0.5,
    borderColor: 'rgba(239, 235, 226, 0.15)',
    pointerEvents: 'none',
  },
})
