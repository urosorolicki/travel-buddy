import React from 'react'
import {
  View,
  Text,
  Image,
  StyleSheet,
  Dimensions,
  ScrollView,
} from 'react-native'
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  interpolate,
  runOnJS,
  useAnimatedReaction,
  SharedValue,
} from 'react-native-reanimated'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import { LinearGradient } from 'expo-linear-gradient'
import { colors, type, space, radius, shadow } from '../theme'
import { Traveler } from '../types'
import { formatDateRange } from '../utils/dates'
import { VerifiedBadge } from './VerifiedBadge'
import { DestinationPill } from './DestinationPill'
import { StyleTag } from './StyleTag'

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window')
const SWIPE_THRESHOLD = 100
const VELOCITY_THRESHOLD = 800

type Props = {
  traveler: Traveler
  isTop: boolean
  nextCardProgress: SharedValue<number>
  onSwipeRight: (traveler: Traveler) => void
  onSwipeLeft: (travelerId: string) => void
  onButtonPass?: () => void
  onButtonBuddy?: () => void
  translateX?: SharedValue<number>
}

export function TravelerCard({
  traveler,
  isTop,
  nextCardProgress,
  onSwipeRight,
  onSwipeLeft,
}: Props) {
  const translateX = useSharedValue(0)
  const translateY = useSharedValue(0)

  function doSwipeRight() {
    onSwipeRight(traveler)
  }

  function doSwipeLeft() {
    onSwipeLeft(traveler.id)
  }

  useAnimatedReaction(
    () => Math.abs(translateX.value) / (SCREEN_W / 2),
    (progress) => {
      if (isTop) {
        nextCardProgress.value = Math.min(progress, 1)
      }
    }
  )

  const pan = Gesture.Pan()
    .enabled(isTop)
    .onUpdate((e) => {
      translateX.value = e.translationX
      translateY.value = e.translationY * 0.3
    })
    .onEnd((e) => {
      const shouldSwipeRight =
        translateX.value > SWIPE_THRESHOLD || e.velocityX > VELOCITY_THRESHOLD
      const shouldSwipeLeft =
        translateX.value < -SWIPE_THRESHOLD || e.velocityX < -VELOCITY_THRESHOLD

      if (shouldSwipeRight) {
        translateX.value = withSpring(SCREEN_W * 1.5, { damping: 18, stiffness: 120 }, () => {
          runOnJS(doSwipeRight)()
        })
        translateY.value = withSpring(e.velocityY * 0.1, { damping: 20, stiffness: 140 })
      } else if (shouldSwipeLeft) {
        translateX.value = withSpring(-SCREEN_W * 1.5, { damping: 18, stiffness: 120 }, () => {
          runOnJS(doSwipeLeft)()
        })
        translateY.value = withSpring(e.velocityY * 0.1, { damping: 20, stiffness: 140 })
      } else {
        translateX.value = withSpring(0, { damping: 16, stiffness: 180 })
        translateY.value = withSpring(0, { damping: 16, stiffness: 180 })
        nextCardProgress.value = withSpring(0, { damping: 16, stiffness: 180 })
      }
    })

  const cardStyle = useAnimatedStyle(() => {
    const rotate = interpolate(
      translateX.value,
      [-SCREEN_W / 2, 0, SCREEN_W / 2],
      [-15, 0, 15]
    )
    return {
      transform: [
        { translateX: translateX.value },
        { translateY: translateY.value },
        { rotate: `${rotate}deg` },
      ],
    }
  })

  const backCardStyle = useAnimatedStyle(() => {
    const scale = interpolate(nextCardProgress.value, [0, 1], [0.94, 1])
    const ty = interpolate(nextCardProgress.value, [0, 1], [8, 0])
    return {
      transform: [{ scale }, { translateY: ty }],
    }
  })

  const buddyStampStyle = useAnimatedStyle(() => ({
    opacity: interpolate(translateX.value, [0, 80], [0, 1], 'clamp'),
  }))

  const passStampStyle = useAnimatedStyle(() => ({
    opacity: interpolate(translateX.value, [-80, 0], [1, 0], 'clamp'),
  }))

  const dateStr = formatDateRange(traveler.dates.start, traveler.dates.end)

  const cardContent = (
    <View style={styles.card}>
      {/* Photo section */}
      <View style={styles.photoContainer}>
        <Image
          source={{ uri: traveler.photoUrl }}
          style={styles.photo}
          resizeMode="cover"
        />
        <LinearGradient
          colors={[colors.photoOverlay, colors.photoOverlayMid, colors.photoOverlayDeep]}
          locations={[0, 0.55, 1]}
          style={StyleSheet.absoluteFillObject}
        />

        {/* BUDDY stamp */}
        {isTop && (
          <Animated.View style={[styles.stampBuddy, buddyStampStyle]}>
            <Text style={styles.stampBuddyText}>BUDDY!</Text>
          </Animated.View>
        )}

        {/* PASS stamp */}
        {isTop && (
          <Animated.View style={[styles.stampPass, passStampStyle]}>
            <Text style={styles.stampPassText}>PASS</Text>
          </Animated.View>
        )}

        {/* Name + verified */}
        <View style={styles.nameRow}>
          <Text style={styles.name}>{traveler.name}, {traveler.age}</Text>
          {traveler.verified && (
            <View style={styles.verifiedBadge}>
              <VerifiedBadge size={20} />
            </View>
          )}
        </View>

        {/* Destination pill */}
        <View style={styles.pillContainer}>
          <DestinationPill
            neighborhood={traveler.destination.neighborhood}
            city={traveler.destination.city}
          />
        </View>
      </View>

      {/* Info section */}
      <View style={styles.info}>
        <Text style={styles.dateRow}>{dateStr}</Text>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.tagsScroll}
          contentContainerStyle={styles.tagsContent}
        >
          {traveler.styles.map((s) => (
            <StyleTag key={s} style={s} />
          ))}
        </ScrollView>

        <Text style={styles.bio}>"{traveler.bio}"</Text>
      </View>
    </View>
  )

  if (!isTop) {
    return (
      <Animated.View style={[styles.wrapper, backCardStyle]}>
        {cardContent}
      </Animated.View>
    )
  }

  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[styles.wrapper, cardStyle]}>
        {cardContent}
      </Animated.View>
    </GestureDetector>
  )
}

const PHOTO_HEIGHT_RATIO = 0.62
// approx available height below 56px header
const AVAILABLE_H = SCREEN_H - 56

const styles = StyleSheet.create({
  wrapper: {
    ...StyleSheet.absoluteFillObject,
    top: 0,
  },
  card: {
    flex: 1,
    backgroundColor: colors.cream,
    overflow: 'hidden',
    ...shadow.card,
  },
  photoContainer: {
    height: AVAILABLE_H * PHOTO_HEIGHT_RATIO,
    width: '100%',
    overflow: 'hidden',
  },
  photo: {
    width: '100%',
    height: '100%',
  },
  nameRow: {
    position: 'absolute',
    bottom: 52,
    left: space.xl,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
  name: {
    fontFamily: 'Fraunces_700Bold',
    fontSize: 32,
    lineHeight: 36,
    letterSpacing: -0.8,
    color: colors.white,
  },
  verifiedBadge: {
    marginTop: 2,
  },
  pillContainer: {
    position: 'absolute',
    bottom: space.lg,
    left: space.xl,
  },
  stampBuddy: {
    position: 'absolute',
    top: space.xxl,
    left: space.xl,
    borderWidth: 3,
    borderColor: colors.terracotta,
    borderRadius: radius.sm,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    transform: [{ rotate: '-12deg' }],
    ...shadow.subtle,
  },
  stampBuddyText: {
    fontFamily: 'Fraunces_700Bold',
    fontSize: 38,
    lineHeight: 44,
    color: colors.terracotta,
    letterSpacing: -1,
  },
  stampPass: {
    position: 'absolute',
    top: space.xxl,
    right: space.xl,
    borderWidth: 3,
    borderColor: colors.passRed,
    borderRadius: radius.sm,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    transform: [{ rotate: '12deg' }],
    ...shadow.subtle,
  },
  stampPassText: {
    fontFamily: 'Fraunces_700Bold',
    fontSize: 38,
    lineHeight: 44,
    color: colors.passRed,
    letterSpacing: -1,
  },
  info: {
    flex: 1,
    paddingHorizontal: space.xl,
    paddingTop: space.lg,
    paddingBottom: space.md,
  },
  dateRow: {
    ...type.metaMono,
    color: colors.stone,
    marginBottom: space.md,
    textTransform: 'uppercase',
  },
  tagsScroll: {
    marginBottom: space.md,
  },
  tagsContent: {
    paddingRight: space.lg,
  },
  bio: {
    ...type.quote,
    color: colors.inkSoft,
    flexShrink: 1,
  },
})
