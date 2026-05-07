import React from 'react'
import { View, Text, StyleSheet } from 'react-native'
import { colors, type, space, radius } from '../theme'
import { TravelStyle } from '../types'

type Props = {
  style: TravelStyle
  active?: boolean
}

export function StyleTag({ style, active }: Props) {
  return (
    <View style={[styles.tag, active && styles.tagActive]}>
      <Text style={[styles.text, active && styles.textActive]}>{style}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  tag: {
    backgroundColor: colors.terracottaPale,
    borderRadius: radius.full,
    paddingHorizontal: space.md,
    paddingVertical: space.xs + 2,
    marginRight: space.sm,
  },
  tagActive: {
    backgroundColor: colors.terracotta,
  },
  text: {
    ...type.label,
    color: colors.terracotta,
  },
  textActive: {
    color: colors.white,
  },
})
