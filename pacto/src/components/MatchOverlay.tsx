import React, { useEffect, useMemo } from 'react'
import {
  Modal,
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
} from 'react-native'
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  withDelay,
  withSequence,
  Easing,
} from 'react-native-reanimated'
import { colors, type, space, radius, shadow } from '../theme'
import { Traveler, UserProfile } from '../types'

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window')

const CONFETTI_COLORS = [
  colors.terracotta,
  colors.cream,
  colors.confettiTerracottaMid,
  colors.confettiCreamWarm,
  colors.terracottaDeep,
  colors.confettiCreamDeep,
]

const PARTICLE_COUNT = 60

type ParticleProps = {
  x: number
  size: number
  color: string
  delay: number
  duration: number
  rotation: number
  active: boolean
}

function ConfettiParticle({ x, size, color, delay, duration, rotation, active }: ParticleProps) {
  const translateY = useSharedValue(-20)
  const opacity = useSharedValue(0)
  const rotate = useSharedValue(0)

  useEffect(() => {
    if (active) {
      translateY.value = -20
      opacity.value = 0
      rotate.value = 0

      opacity.value = withDelay(delay, withTiming(1, { duration: 100 }))
      translateY.value = withDelay(
        delay,
        withSequence(
          withTiming(SCREEN_H * 0.85, { duration, easing: Easing.out(Easing.quad) }),
          withTiming(SCREEN_H * 0.85, { duration: 0 })
        )
      )
      rotate.value = withDelay(
        delay,
        withTiming(rotation, { duration, easing: Easing.linear })
      )
    } else {
      opacity.value = withTiming(0, { duration: 100 })
      translateY.value = -20
      rotate.value = 0
    }
  }, [active])

  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [
      { translateY: translateY.value },
      { rotate: `${rotate.value}deg` },
    ],
  }))

  return (
    <Animated.View
      style={[
        styles.particle,
        {
          left: x,
          width: size,
          height: size * (Math.random() > 0.5 ? 1 : 2.2),
          backgroundColor: color,
          borderRadius: size * 0.2,
          top: 0,
        },
        style,
      ]}
    />
  )
}

type ConfettiProps = { active: boolean }

function Confetti({ active }: ConfettiProps) {
  const particles = useMemo(() => {
    return Array.from({ length: PARTICLE_COUNT }, (_, i) => ({
      id: i,
      x: Math.random() * SCREEN_W,
      size: 6 + Math.random() * 8,
      color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
      delay: Math.random() * 600,
      duration: 1800 + Math.random() * 1200,
      rotation: -360 + Math.random() * 720,
    }))
  }, [])

  return (
    <View style={StyleSheet.absoluteFillObject} pointerEvents="none">
      {particles.map((p) => (
        <ConfettiParticle
          key={p.id}
          x={p.x}
          size={p.size}
          color={p.color}
          delay={p.delay}
          duration={p.duration}
          rotation={p.rotation}
          active={active}
        />
      ))}
    </View>
  )
}

type Props = {
  visible: boolean
  traveler: Traveler | null
  currentUser: UserProfile
  onKeepExploring: () => void
  onMessage: () => void
}

export function MatchOverlay({
  visible,
  traveler,
  currentUser,
  onKeepExploring,
  onMessage,
}: Props) {
  const backdropOpacity = useSharedValue(0)
  const contentScale = useSharedValue(0.88)
  const contentOpacity = useSharedValue(0)
  const avatar1Opacity = useSharedValue(0)
  const avatar1TranslateY = useSharedValue(20)
  const avatar2Opacity = useSharedValue(0)
  const avatar2TranslateY = useSharedValue(20)

  useEffect(() => {
    if (visible) {
      backdropOpacity.value = withTiming(1, { duration: 200 })
      contentScale.value = withSpring(1, { damping: 16, stiffness: 160 })
      contentOpacity.value = withTiming(1, { duration: 250 })
      avatar1Opacity.value = withDelay(200, withTiming(1, { duration: 300 }))
      avatar1TranslateY.value = withDelay(200, withSpring(0, { damping: 16, stiffness: 160 }))
      avatar2Opacity.value = withDelay(280, withTiming(1, { duration: 300 }))
      avatar2TranslateY.value = withDelay(280, withSpring(0, { damping: 16, stiffness: 160 }))
    } else {
      backdropOpacity.value = withTiming(0, { duration: 150 })
      contentScale.value = 0.88
      contentOpacity.value = 0
      avatar1Opacity.value = 0
      avatar1TranslateY.value = 20
      avatar2Opacity.value = 0
      avatar2TranslateY.value = 20
    }
  }, [visible])

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.value,
  }))

  const contentStyle = useAnimatedStyle(() => ({
    transform: [{ scale: contentScale.value }],
    opacity: contentOpacity.value,
  }))

  const avatar1Style = useAnimatedStyle(() => ({
    opacity: avatar1Opacity.value,
    transform: [{ translateY: avatar1TranslateY.value }],
  }))

  const avatar2Style = useAnimatedStyle(() => ({
    opacity: avatar2Opacity.value,
    transform: [{ translateY: avatar2TranslateY.value }],
  }))

  if (!traveler) return null

  const dateStart = new Date(traveler.dates.start)
  const dateEnd = new Date(traveler.dates.end)
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
  const dateRange = `${months[dateStart.getMonth()]} ${dateStart.getDate()}–${dateEnd.getDate()}`

  return (
    <Modal transparent visible={visible} animationType="none" statusBarTranslucent>
      <View style={styles.container}>
        <Animated.View style={[StyleSheet.absoluteFillObject, styles.backdrop, backdropStyle]} />

        <Confetti active={visible} />

        <Animated.View style={[styles.content, contentStyle]}>
          <Text style={styles.headline}>It's a pact.</Text>
          <Text style={styles.subhead}>
            You and {traveler.name} both want {traveler.destination.city}, {dateRange}.
          </Text>

          <View style={styles.avatarRow}>
            <Animated.View style={[styles.avatarWrap, avatar1Style]}>
              <Image source={{ uri: currentUser.photoUrl }} style={styles.avatar} />
            </Animated.View>

            <View style={styles.planeDivider}>
              <Text style={styles.planeIcon}>✈</Text>
            </View>

            <Animated.View style={[styles.avatarWrap, avatar2Style]}>
              <Image source={{ uri: traveler.photoUrl }} style={styles.avatar} />
            </Animated.View>
          </View>

          <TouchableOpacity style={styles.primaryBtn} onPress={onMessage} activeOpacity={0.85}>
            <Text style={styles.primaryBtnText}>Send a message</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.ghostBtn} onPress={onKeepExploring} activeOpacity={0.7}>
            <Text style={styles.ghostBtnText}>Keep exploring</Text>
          </TouchableOpacity>
        </Animated.View>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.xl,
  },
  backdrop: {
    backgroundColor: colors.modalOverlay,
  },
  particle: {
    position: 'absolute',
  },
  content: {
    width: '100%',
    alignItems: 'center',
    paddingVertical: space.xxxl,
    paddingHorizontal: space.xxl,
  },
  headline: {
    ...type.heroItalic,
    color: colors.cream,
    marginBottom: space.md,
    textAlign: 'center',
  },
  subhead: {
    ...type.bodyLg,
    color: colors.stoneSoft,
    textAlign: 'center',
    marginBottom: space.xxxl,
    lineHeight: 26,
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: space.xxxl,
    gap: space.lg,
  },
  avatarWrap: {
    width: 96,
    height: 96,
    borderRadius: 48,
    borderWidth: 3,
    borderColor: colors.terracotta,
    overflow: 'hidden',
  },
  avatar: {
    width: '100%',
    height: '100%',
  },
  planeDivider: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.terracotta,
    alignItems: 'center',
    justifyContent: 'center',
  },
  planeIcon: {
    fontSize: 16,
    color: colors.white,
  },
  primaryBtn: {
    backgroundColor: colors.terracotta,
    borderRadius: radius.lg,
    paddingHorizontal: space.xxl,
    paddingVertical: space.lg,
    width: '100%',
    alignItems: 'center',
    marginBottom: space.md,
    ...shadow.button,
  },
  primaryBtnText: {
    ...type.bodySemi,
    color: colors.white,
    fontSize: 16,
  },
  ghostBtn: {
    borderWidth: 1.5,
    borderColor: colors.cream,
    borderRadius: radius.lg,
    paddingHorizontal: space.xxl,
    paddingVertical: space.lg,
    width: '100%',
    alignItems: 'center',
  },
  ghostBtnText: {
    ...type.bodySemi,
    color: colors.cream,
    fontSize: 16,
  },
})
