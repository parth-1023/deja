import { Stack } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'

export default function AppLayout() {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#EFEBE2' }} edges={['top']}>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#EFEBE2' } }} />
    </SafeAreaView>
  )
}
