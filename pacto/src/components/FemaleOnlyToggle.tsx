import React from 'react'
import { View, Text, Switch, StyleSheet } from 'react-native'
import { Shield } from 'lucide-react-native'
import { colors, type, space, radius } from '../theme'

type Props = {
  value: boolean
  onToggle: () => void
}

export function FemaleOnlyToggle({ value, onToggle }: Props) {
  return (
    <View style={styles.container}>
      <View style={styles.left}>
        <View style={[styles.iconWrap, value && styles.iconWrapActive]}>
          <Shield size={20} color={value ? colors.white : colors.stone} strokeWidth={1.8} />
        </View>
        <View style={styles.textBlock}>
          <Text style={styles.title}>Women Only Mode</Text>
          <Text style={styles.desc}>
            When on, your profile is only visible to other women, and you'll only see other women.
          </Text>
        </View>
      </View>
      <Switch
        value={value}
        onValueChange={onToggle}
        trackColor={{ false: colors.creamDeep, true: colors.terracotta }}
        thumbColor={colors.white}
        ios_backgroundColor={colors.creamDeep}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: space.lg,
    gap: space.md,
  },
  left: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space.md,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    backgroundColor: colors.creamDeep,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrapActive: {
    backgroundColor: colors.terracotta,
  },
  textBlock: {
    flex: 1,
  },
  title: {
    ...type.bodySemi,
    color: colors.ink,
    marginBottom: space.xs,
  },
  desc: {
    ...type.bodySm,
    color: colors.stone,
  },
})
