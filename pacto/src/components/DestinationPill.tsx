import React from 'react'
import { View, Text, StyleSheet } from 'react-native'
import { MapPin } from 'lucide-react-native'
import { colors, type, space, radius } from '../theme'

type Props = {
  neighborhood: string
  city: string
}

export function DestinationPill({ neighborhood, city }: Props) {
  return (
    <View style={styles.pill}>
      <MapPin size={11} color={colors.white} strokeWidth={2.5} />
      <Text style={styles.text}>{neighborhood}, {city}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.terracotta,
    borderRadius: radius.full,
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
    alignSelf: 'flex-start',
    gap: space.xs,
  },
  text: {
    ...type.label,
    color: colors.white,
  },
})
