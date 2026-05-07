import React, { useState, useCallback, useEffect } from 'react'
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native'
import Animated, { useSharedValue } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Bell, Shield } from 'lucide-react-native'
import { colors, type, space } from '../theme'
import { useAuth } from '../state/AuthContext'
import { supabase } from '../lib/supabase'
import { Traveler } from '../types'
import { TravelerCard } from '../components/TravelerCard'
import { SwipeButtons } from '../components/SwipeButtons'
import { MatchOverlay } from '../components/MatchOverlay'

const { height: SCREEN_H } = Dimensions.get('window')

function profileToTraveler(p: any): Traveler {
  return {
    id: p.id,
    name: p.name ?? '',
    age: p.age ?? 0,
    nationality: p.nationality ?? '',
    photoUrl: p.photo_url ?? 'https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?w=600&q=80',
    destination: {
      neighborhood: p.destination_neighborhood ?? '',
      city: p.destination_city ?? '',
      country: p.destination_country ?? '',
    },
    dates: { start: p.date_start ?? '', end: p.date_end ?? '' },
    styles: p.styles ?? [],
    languages: p.languages ?? [],
    bio: p.bio ?? '',
    verified: p.verified ?? false,
    femaleOnly: p.female_only ?? false,
    gender: p.gender ?? 'nonbinary',
  }
}

export function DiscoverScreen() {
  const { user, profile } = useAuth()
  const insets = useSafeAreaInsets()
  const nextCardProgress = useSharedValue(0)
  const backCardProgress = useSharedValue(0)

  const [travelers, setTravelers] = useState<Traveler[]>([])
  const [loading, setLoading] = useState(true)
  const [pendingMatch, setPendingMatch] = useState<Traveler | null>(null)
  const [showMatch, setShowMatch] = useState(false)

  async function loadTravelers() {
    if (!user || !profile) return
    setLoading(true)
    try {
      const [{ data: swiped }, { data: blocked }] = await Promise.all([
        supabase.from('swipes').select('swiped_id').eq('swiper_id', user.id),
        supabase.from('blocks').select('blocked_id').eq('blocker_id', user.id),
      ])

      const swipedIds = (swiped ?? []).map((s: any) => s.swiped_id)
      const blockedIds = (blocked ?? []).map((b: any) => b.blocked_id)
      swipedIds.push(user.id, ...blockedIds)

      let query = supabase
        .from('profiles')
        .select('*')
        .eq('onboarding_complete', true)

      if (swipedIds.length > 0) {
        query = query.not('id', 'in', `(${swipedIds.join(',')})`)
      }

      // Filter by same destination city (case-insensitive)
      if (profile.destination_city) {
        query = query.ilike('destination_city', profile.destination_city)
      }

      // Filter by date overlap: their trip overlaps with mine
      if (profile.date_start && profile.date_end) {
        query = query
          .lte('date_start', profile.date_end)
          .gte('date_end', profile.date_start)
      }

      if (profile.female_only) {
        query = query.eq('gender', 'female')
      }

      const { data } = await query.limit(20)
      setTravelers((data ?? []).map(profileToTraveler))
    } catch {
      // silently keep existing deck on network error
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadTravelers()
  }, [user, profile?.female_only, profile?.destination_city, profile?.date_start, profile?.date_end])

  async function recordSwipe(travelerId: string, direction: 'left' | 'right' | 'super') {
    if (!user) return
    try {
      await supabase.from('swipes').insert({ swiper_id: user.id, swiped_id: travelerId, direction })

      if (direction !== 'left') {
        const { data: match } = await supabase
          .from('matches')
          .select('*')
          .or(`and(user1_id.eq.${user.id},user2_id.eq.${travelerId}),and(user1_id.eq.${travelerId},user2_id.eq.${user.id})`)
          .maybeSingle()

        if (match) {
          const traveler = travelers.find(t => t.id === travelerId)
          if (traveler) { setPendingMatch(traveler); setShowMatch(true) }
        }
      }
    } catch {
      // swipe failure is non-critical; card already dismissed from UI
    }
  }

  const handleSwipeRight = useCallback((traveler: Traveler) => {
    setTravelers(prev => prev.filter(t => t.id !== traveler.id))
    recordSwipe(traveler.id, 'right')
    nextCardProgress.value = 0
  }, [travelers, user])

  const handleSwipeLeft = useCallback((travelerId: string) => {
    setTravelers(prev => prev.filter(t => t.id !== travelerId))
    recordSwipe(travelerId, 'left')
    nextCardProgress.value = 0
  }, [user])

  const handlePass = useCallback(() => {
    const top = travelers[0]
    if (top) handleSwipeLeft(top.id)
  }, [travelers, handleSwipeLeft])

  const handleBuddy = useCallback(() => {
    const top = travelers[0]
    if (top) handleSwipeRight(top)
  }, [travelers, handleSwipeRight])

  const handleSuper = useCallback(() => {
    const top = travelers[0]
    if (!top) return
    setTravelers(prev => prev.filter(t => t.id !== top.id))
    recordSwipe(top.id, 'super')
    nextCardProgress.value = 0
  }, [travelers, user])

  const handleCloseMatch = useCallback(() => {
    setShowMatch(false)
    setPendingMatch(null)
    nextCardProgress.value = 0
  }, [])

  const topTraveler = travelers[0]
  const nextTraveler = travelers[1]
  const HEADER_H = 56 + insets.top
  const cardAreaH = SCREEN_H - HEADER_H
  const buttonAreaH = 96

  const currentUserProfile = profile ? {
    id: profile.id,
    name: profile.name,
    age: profile.age ?? 0,
    gender: (profile.gender ?? 'nonbinary') as 'female' | 'male' | 'nonbinary',
    photoUrl: profile.photo_url ?? '',
    destination: {
      neighborhood: profile.destination_neighborhood,
      city: profile.destination_city,
      country: profile.destination_country,
    },
    dates: { start: profile.date_start ?? '', end: profile.date_end ?? '' },
    styles: profile.styles ?? [],
    languages: profile.languages ?? [],
    bio: profile.bio,
    verified: profile.verified,
    femaleOnly: profile.female_only,
  } : null

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.wordmark}>pacto.</Text>
        <View style={styles.headerRight}>
          <TouchableOpacity style={styles.iconBtn} activeOpacity={0.7}>
            <Bell size={22} color={colors.ink} strokeWidth={1.8} />
          </TouchableOpacity>
          {profile?.female_only && (
            <TouchableOpacity style={styles.iconBtn} activeOpacity={0.7}>
              <Shield size={22} color={colors.terracotta} strokeWidth={1.8} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      <View style={[styles.cardArea, { height: cardAreaH - buttonAreaH }]}>
        {loading ? (
          <View style={styles.emptyState}>
            <ActivityIndicator size="large" color={colors.terracotta} />
          </View>
        ) : travelers.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyTitle}>
              {profile?.destination_city ? 'All caught up.' : 'Set your trip first.'}
            </Text>
            <Text style={styles.emptySubtitle}>
              {profile?.destination_city
                ? `No travelers heading to ${profile.destination_city} during your dates yet. Check back soon.`
                : 'Go to your Profile and add your destination and travel dates to start discovering.'}
            </Text>
            {profile?.destination_city && (
              <TouchableOpacity style={styles.resetBtn} onPress={loadTravelers} activeOpacity={0.8}>
                <Text style={styles.resetBtnText}>Refresh</Text>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          <>
            {nextTraveler && (
              <TravelerCard
                key={`back-${nextTraveler.id}`}
                traveler={nextTraveler}
                isTop={false}
                nextCardProgress={backCardProgress}
                onSwipeRight={handleSwipeRight}
                onSwipeLeft={handleSwipeLeft}
              />
            )}
            {topTraveler && (
              <TravelerCard
                key={`top-${topTraveler.id}`}
                traveler={topTraveler}
                isTop={true}
                nextCardProgress={nextCardProgress}
                onSwipeRight={handleSwipeRight}
                onSwipeLeft={handleSwipeLeft}
              />
            )}
          </>
        )}
      </View>

      {!loading && travelers.length > 0 && (
        <View style={[styles.buttonArea, { paddingBottom: insets.bottom + space.lg }]}>
          <SwipeButtons onPass={handlePass} onBuddy={handleBuddy} onSuper={handleSuper} />
        </View>
      )}

      {currentUserProfile && (
        <MatchOverlay
          visible={showMatch}
          traveler={pendingMatch}
          currentUser={currentUserProfile}
          onKeepExploring={handleCloseMatch}
          onMessage={handleCloseMatch}
        />
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.cream },
  header: {
    height: 56, flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', paddingHorizontal: space.xl,
    backgroundColor: colors.cream,
  },
  wordmark: { fontFamily: 'Fraunces_700Bold_Italic', fontSize: 26, letterSpacing: -0.8, color: colors.ink },
  headerRight: { flexDirection: 'row', gap: space.sm },
  iconBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  cardArea: { flex: 1, position: 'relative' },
  buttonArea: { paddingTop: space.lg, alignItems: 'center' },
  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.xl },
  emptyTitle: { fontFamily: 'Fraunces_700Bold_Italic', fontSize: 32, color: colors.ink, marginBottom: space.md, letterSpacing: -0.8 },
  emptySubtitle: { ...type.body, color: colors.stone, textAlign: 'center', marginBottom: space.xxl, lineHeight: 24 },
  resetBtn: { backgroundColor: colors.terracotta, borderRadius: 999, paddingHorizontal: space.xxl, paddingVertical: space.md },
  resetBtnText: { fontFamily: 'PlusJakartaSans_600SemiBold', fontSize: 15, color: colors.white },
})
