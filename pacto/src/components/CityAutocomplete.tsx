import React, { useState } from 'react'
import { View, Text, TextInput, TouchableOpacity, StyleSheet, FlatList } from 'react-native'
import { colors, type, space, radius } from '../theme'
import { searchCities } from '../lib/cities'

type Props = {
  label: string
  value: string
  onChange: (city: string) => void
  placeholder?: string
}

export function CityAutocomplete({ label, value, onChange, placeholder = 'Search city...' }: Props) {
  const [query, setQuery] = useState(value)
  const [focused, setFocused] = useState(false)
  const suggestions = focused && query.length > 0 ? searchCities(query) : []

  function selectCity(city: string) {
    setQuery(city)
    onChange(city)
    setFocused(false)
  }

  function handleChangeText(text: string) {
    setQuery(text)
    onChange(text)
  }

  return (
    <View>
      <Text style={s.label}>{label}</Text>
      <TextInput
        style={s.input}
        value={query}
        onChangeText={handleChangeText}
        onFocus={() => setFocused(true)}
        onBlur={() => setTimeout(() => setFocused(false), 150)}
        placeholder={placeholder}
        placeholderTextColor={colors.stoneSoft}
        autoCorrect={false}
        autoCapitalize="words"
      />
      {suggestions.length > 0 && (
        <View style={s.dropdown}>
          {suggestions.map(city => (
            <TouchableOpacity
              key={city}
              style={s.suggestion}
              onPress={() => selectCity(city)}
              activeOpacity={0.7}
            >
              <Text style={s.suggestionText}>{city}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  )
}

const s = StyleSheet.create({
  label: { ...type.label, color: colors.stone, textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: space.xs },
  input: {
    height: 52, backgroundColor: colors.white, borderRadius: radius.md,
    paddingHorizontal: space.lg, ...type.body, color: colors.ink,
    borderWidth: 1, borderColor: colors.creamDeep,
  },
  dropdown: {
    backgroundColor: colors.white, borderRadius: radius.md,
    borderWidth: 1, borderColor: colors.creamDeep,
    marginTop: space.xs, overflow: 'hidden',
  },
  suggestion: {
    paddingHorizontal: space.lg, paddingVertical: space.md,
    borderBottomWidth: 1, borderBottomColor: colors.creamDeep,
  },
  suggestionText: { ...type.body, color: colors.ink },
})
