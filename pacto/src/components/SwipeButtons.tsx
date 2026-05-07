import React from 'react'
import { StyleSheet, TouchableOpacity, View } from 'react-native'
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated'
import { X, Send, Star } from 'lucide-react-native'
import { colors, space, shadow } from '../theme'

type Props = {
  onPass: () => void
  onBuddy: () => void
  onSuper: () => void
}

function ActionButton({
  onPress,
  size,
  bg,
  children,
  shadowStyle,
}: {
  onPress: () => void
  size: number
  bg: string
  children: React.ReactNode
  shadowStyle?: object
}) {
  const scale = useSharedValue(1)

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }))

  return (
    <Animated.View style={[animStyle, { borderRadius: size / 2 }]}>
      <TouchableOpacity
        activeOpacity={1}
        onPressIn={() => { scale.value = withSpring(0.92, { damping: 18, stiffness: 300 }) }}
        onPressOut={() => { scale.value = withSpring(1, { damping: 14, stiffness: 200 }) }}
        onPress={onPress}
        style={[
          styles.button,
          { width: size, height: size, borderRadius: size / 2, backgroundColor: bg },
          shadowStyle,
        ]}
      >
        {children}
      </TouchableOpacity>
    </Animated.View>
  )
}

export function SwipeButtons({ onPass, onBuddy, onSuper }: Props) {
  return (
    <View style={styles.row}>
      <ActionButton onPress={onPass} size={56} bg={colors.white} shadowStyle={shadow.subtle}>
        <X size={22} color={colors.ink} strokeWidth={2.5} />
      </ActionButton>

      <ActionButton onPress={onBuddy} size={68} bg={colors.terracotta} shadowStyle={shadow.button}>
        <Send
          size={26}
          color={colors.white}
          strokeWidth={2}
          style={{ transform: [{ rotate: '-45deg' }] }}
        />
      </ActionButton>

      <ActionButton onPress={onSuper} size={56} bg={colors.white} shadowStyle={shadow.subtle}>
        <Star size={22} color={colors.ink} strokeWidth={2} />
      </ActionButton>
    </View>
  )
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.xl,
  },
  button: {
    alignItems: 'center',
    justifyContent: 'center',
  },
})
