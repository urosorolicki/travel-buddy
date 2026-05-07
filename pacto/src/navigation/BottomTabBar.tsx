import React from 'react'
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native'
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Compass, Plane, User } from 'lucide-react-native'
import { BottomTabBarProps } from '@react-navigation/bottom-tabs'
import { colors, type, space } from '../theme'

const TABS = [
  { name: 'Discover', label: 'Discover', Icon: Compass },
  { name: 'Pacts',    label: 'Pacts',    Icon: Plane },
  { name: 'Profile',  label: 'Profile',  Icon: User },
]

function TabItem({
  name,
  label,
  Icon,
  isFocused,
  onPress,
  badge,
}: {
  name: string
  label: string
  Icon: React.ElementType
  isFocused: boolean
  onPress: () => void
  badge?: number
}) {
  const scale = useSharedValue(1)

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }))

  return (
    <TouchableOpacity
      activeOpacity={1}
      onPressIn={() => { scale.value = withSpring(0.94, { damping: 18, stiffness: 300 }) }}
      onPressOut={() => { scale.value = withSpring(1, { damping: 14, stiffness: 200 }) }}
      onPress={onPress}
      style={styles.tabItem}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      {/* Active indicator bar */}
      <View style={styles.indicatorContainer}>
        <View style={[styles.indicator, isFocused && styles.indicatorActive]} />
      </View>

      <Animated.View style={[animStyle, styles.tabContent]}>
        <View style={styles.iconWrap}>
          <Icon
            size={22}
            color={isFocused ? colors.terracotta : colors.stone}
            strokeWidth={isFocused ? 2 : 1.8}
          />
          {badge != null && badge > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{badge > 99 ? '99+' : badge}</Text>
            </View>
          )}
        </View>
        <Text style={[styles.tabLabel, isFocused && styles.tabLabelActive]}>
          {label}
        </Text>
      </Animated.View>
    </TouchableOpacity>
  )
}

export function CustomTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets()

  return (
    <View style={[styles.container, { paddingBottom: insets.bottom }]}>
      <View style={styles.topBorder} />
      <View style={styles.row}>
        {state.routes.map((route, index) => {
          const tab = TABS[index]
          const isFocused = state.index === index

          function onPress() {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            })
            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name)
            }
          }

          if (!tab) return null

          const badge = descriptors[route.key].options.tabBarBadge as number | undefined

          return (
            <TabItem
              key={route.key}
              name={route.name}
              label={tab.label}
              Icon={tab.Icon}
              isFocused={isFocused}
              onPress={onPress}
              badge={badge}
            />
          )
        })}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.cream,
  },
  topBorder: {
    height: 1,
    backgroundColor: colors.creamDeep,
  },
  row: {
    flexDirection: 'row',
    height: 72,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
  },
  indicatorContainer: {
    height: 2,
    width: '100%',
    alignItems: 'center',
  },
  indicator: {
    width: 24,
    height: 2,
    backgroundColor: 'transparent',
  },
  indicatorActive: {
    backgroundColor: colors.terracotta,
  },
  tabContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.xs,
  },
  iconWrap: {
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -8,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.terracotta,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeText: {
    fontSize: 10,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: colors.white,
    lineHeight: 12,
  },
  tabLabel: {
    ...type.label,
    color: colors.stone,
    fontFamily: 'PlusJakartaSans_400Regular',
  },
  tabLabelActive: {
    color: colors.terracotta,
    fontFamily: 'PlusJakartaSans_600SemiBold',
  },
})
