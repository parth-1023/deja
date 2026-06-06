import { TextInput, View, StyleSheet } from 'react-native'

interface Props {
  value: string
  onChangeText: (t: string) => void
  onSubmit: () => void
}

export function SearchBar({ value, onChangeText, onSubmit }: Props) {
  return (
    <View style={s.wrap}>
      <TextInput
        style={s.input}
        value={value}
        onChangeText={onChangeText}
        onSubmitEditing={onSubmit}
        placeholder="search screenshots... [Enter]"
        placeholderTextColor="#8A8576" // MID tone
        returnKeyType="search"
        autoCapitalize="none"
        autoCorrect={false}
      />
    </View>
  )
}

const s = StyleSheet.create({
  wrap: {
    marginVertical: 8,
  },
  input: {
    backgroundColor: '#1A1F30', // Dusk navy (INK)
    borderRadius: 999,
    paddingHorizontal: 22,
    paddingVertical: 16,
    color: '#EFEBE2', // Paper cream (PAPER)
    fontSize: 14,
    fontFamily: 'Courier',
    borderWidth: 1,
    borderColor: '#8FB7E0',
  },
})
