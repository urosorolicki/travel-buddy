import React from 'react'
import { View, StyleSheet } from 'react-native'
import { Check } from 'lucide-react-native'
import { colors } from '../theme'

export function VerifiedBadge({ size = 18 }: { size?: number }) {
  return (
    <View style={[styles.badge, { width: size, height: size, borderRadius: size / 2 }]}>
      <Check size={size * 0.6} color={colors.white} strokeWidth={3} />
    </View>
  )
}

const styles = StyleSheet.create({
  badge: {
    backgroundColor: colors.terracotta,
    alignItems: 'center',
    justifyContent: 'center',
  },
})
