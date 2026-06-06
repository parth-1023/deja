import { useEffect, useRef } from 'react'
import { Animated, View, StyleSheet } from 'react-native'

export function LoadingPulse() {
  const opacity = useRef(new Animated.Value(0.3)).current

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.8, duration: 700, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.3, duration: 700, useNativeDriver: true }),
      ])
    ).start()
  }, [opacity])

  return (
    <View style={s.grid}>
      {Array.from({ length: 6 }).map((_, i) => (
        <Animated.View key={i} style={[s.cell, { opacity }]} />
      ))}
    </View>
  )
}

const s = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    padding: 16,
    justifyContent: 'space-between',
  },
  cell: {
    width: '48%',
    height: 160,
    backgroundColor: '#1A1F30',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(143, 183, 224, 0.2)',
  },
})
