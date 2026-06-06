import { TouchableOpacity, Text, View, Image, StyleSheet } from 'react-native'
import { useRouter } from 'expo-router'
import { Plan } from '../lib/types'

interface Props {
  plan: Plan
  index: number
}

export function PlanCard({ plan, index }: Props) {
  const router = useRouter()
  const previews = (plan.screenshots ?? []).slice(0, 2).map((s) => s.thumbnailUrl)
  const isFirst = index === 0

  return (
    <TouchableOpacity
      style={[s.card, isFirst ? s.cardDark : s.cardLight]}
      activeOpacity={0.8}
      onPress={() => router.push(`/(app)/plan/${plan.id}`)}
    >
      <View style={s.imageContainer}>
        {previews.length > 0 ? (
          <View style={s.previewsGroup}>
            {previews.map((uri, i) => (
              <Image
                key={i}
                source={{ uri }}
                style={[s.thumb, i > 0 && s.thumbStacked]}
              />
            ))}
          </View>
        ) : (
          <View style={[s.placeholder, isFirst ? s.placeholderDark : s.placeholderLight]}>
            <Text style={s.placeholderText}>[EMPTY]</Text>
          </View>
        )}
      </View>

      <Text style={[s.emoji, isFirst && s.textWhite]}>{plan.emoji}</Text>
      <Text style={[s.title, isFirst ? s.textWhite : s.textDark]} numberOfLines={1}>
        {plan.title}
      </Text>
      <Text style={[s.count, isFirst ? s.countDark : s.countLight]}>
        {plan.screenshots?.length ?? 0} CAPS
      </Text>
    </TouchableOpacity>
  )
}

const s = StyleSheet.create({
  card: {
    width: 128,
    borderRadius: 8,
    padding: 10,
    marginRight: 12,
    borderWidth: 1,
    height: 150,
    justifyContent: 'space-between',
  },
  cardLight: {
    backgroundColor: 'rgba(26, 31, 48, 0.05)',
    borderColor: '#1A1F30',
  },
  cardDark: {
    backgroundColor: '#1A1F30',
    borderColor: '#8FB7E0',
  },
  imageContainer: {
    height: 60,
    width: '100%',
  },
  previewsGroup: {
    flexDirection: 'row',
    position: 'relative',
    height: '100%',
    width: '100%',
  },
  thumb: {
    width: '70%',
    height: '100%',
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#EFEBE2',
    backgroundColor: '#1A1F30',
  },
  thumbStacked: {
    position: 'absolute',
    right: 0,
    bottom: -4,
    zIndex: -1,
    opacity: 0.7,
  },
  placeholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 4,
    borderStyle: 'dashed',
    borderWidth: 1,
  },
  placeholderLight: {
    borderColor: '#8A8576',
  },
  placeholderDark: {
    borderColor: '#8FB7E0',
  },
  placeholderText: {
    fontSize: 9,
    fontFamily: 'Courier',
    color: '#8A8576',
  },
  emoji: {
    fontSize: 20,
    marginTop: 4,
  },
  title: {
    fontWeight: '700',
    fontSize: 12,
    fontFamily: 'Courier',
  },
  textWhite: {
    color: '#EFEBE2',
  },
  textDark: {
    color: '#1A1F30',
  },
  count: {
    fontSize: 9,
    fontFamily: 'Courier',
    fontWeight: '600',
  },
  countLight: {
    color: '#8A8576',
  },
  countDark: {
    color: '#8FB7E0',
  },
})
