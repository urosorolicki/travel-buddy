import React, { useEffect, useState, useCallback } from 'react'
import {
  View,
  Text,
  FlatList,
  Image,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { colors, type, space } from '../theme'
import { useAuth } from '../state/AuthContext'
import { supabase } from '../lib/supabase'
import { formatDateRange } from '../utils/dates'

type MatchItem = {
  matchId: string
  profile: {
    id: string
    name: string
    age: number
    photo_url: string | null
    destination_city: string
    date_start: string | null
    date_end: string | null
  }
  lastMessage: string | null
  unread: boolean
}

export function MatchesScreen({ navigation }: any) {
  const { user } = useAuth()
  const insets = useSafeAreaInsets()
  const [matches, setMatches] = useState<MatchItem[]>([])
  const [loading, setLoading] = useState(true)

  const loadMatches = useCallback(async () => {
    if (!user) return
    setLoading(true)
    try {
      const { data: matchRows } = await supabase
        .from('matches')
        .select('id, user1_id, user2_id, created_at')
        .or(`user1_id.eq.${user.id},user2_id.eq.${user.id}`)
        .order('created_at', { ascending: false })

      if (!matchRows) return

      const items: MatchItem[] = await Promise.all(
        matchRows.map(async (m: any) => {
          const otherId = m.user1_id === user.id ? m.user2_id : m.user1_id
          try {
            const [{ data: profile }, { data: lastMsg }] = await Promise.all([
              supabase
                .from('profiles')
                .select('id, name, age, photo_url, destination_city, date_start, date_end')
                .eq('id', otherId)
                .single(),
              supabase
                .from('messages')
                .select('text')
                .eq('match_id', m.id)
                .order('created_at', { ascending: false })
                .limit(1)
                .maybeSingle(),
            ])
            const { count: unreadCount } = await supabase
              .from('messages')
              .select('*', { count: 'exact', head: true })
              .eq('match_id', m.id)
              .neq('sender_id', user.id)
              .is('read_at', null)

            return {
              matchId: m.id,
              profile: profile ?? { id: otherId, name: '', age: 0, photo_url: null, destination_city: '', date_start: null, date_end: null },
              lastMessage: lastMsg?.text ?? null,
              unread: (unreadCount ?? 0) > 0,
            }
          } catch {
            return {
              matchId: m.id,
              profile: { id: otherId, name: '', age: 0, photo_url: null, destination_city: '', date_start: null, date_end: null },
              lastMessage: null,
              unread: false,
            }
          }
        })
      )

      setMatches(items)
      const totalUnread = items.filter(i => i.unread).length
      // Surface unread count on the Pacts tab badge
      navigation?.getParent()?.setOptions({ tabBarBadge: totalUnread > 0 ? totalUnread : undefined })
    } catch {
      // keep stale list on network error
    } finally {
      setLoading(false)
    }
  }, [user, navigation])

  useEffect(() => { loadMatches() }, [loadMatches])

  function renderRow({ item, index }: { item: MatchItem; index: number }) {
    const dateStr = item.profile.date_start
      ? formatDateRange(item.profile.date_start, item.profile.date_end ?? item.profile.date_start)
      : ''

    return (
      <TouchableOpacity
        style={s.row}
        activeOpacity={0.7}
        onPress={() => navigation?.navigate?.('Chat', { matchId: item.matchId, profileId: item.profile.id })}
      >
        <Image
          source={{ uri: item.profile.photo_url ?? 'https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?w=200&q=80' }}
          style={s.avatar}
        />
        <View style={s.rowContent}>
          <View style={s.rowTop}>
            <Text style={s.name}>{item.profile.name}, {item.profile.age}</Text>
            {item.unread && <View style={s.unreadDot} />}
          </View>
          <Text style={s.dest}>
            {item.profile.destination_city}{dateStr ? ` · ${dateStr.split('  ·')[0]}` : ''}
          </Text>
          {item.lastMessage && (
            <Text style={s.preview} numberOfLines={1}>{item.lastMessage}</Text>
          )}
        </View>
      </TouchableOpacity>
    )
  }

  return (
    <View style={[s.container, { paddingTop: insets.top }]}>
      <View style={s.header}>
        <Text style={s.title}>Your Pacts</Text>
        <Text style={s.count}>{matches.length} active</Text>
      </View>

      {loading ? (
        <View style={s.empty}>
          <ActivityIndicator size="large" color={colors.terracotta} />
        </View>
      ) : matches.length === 0 ? (
        <View style={s.empty}>
          <Text style={s.emptyTitle}>No pacts yet.</Text>
          <Text style={s.emptySubtitle}>
            Right-swipe travelers heading where you're heading.
          </Text>
        </View>
      ) : (
        <FlatList
          data={matches}
          keyExtractor={item => item.matchId}
          renderItem={renderRow}
          ItemSeparatorComponent={() => <View style={s.separator} />}
          contentContainerStyle={{ paddingBottom: insets.bottom + 20 }}
          onRefresh={loadMatches}
          refreshing={loading}
        />
      )}
    </View>
  )
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.cream },
  header: { paddingHorizontal: space.xl, paddingTop: space.lg, paddingBottom: space.xl },
  title: { ...type.display, color: colors.ink, marginBottom: space.xs },
  count: { ...type.metaMono, color: colors.stoneSoft, textTransform: 'uppercase' },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.xl, paddingVertical: space.lg, gap: space.lg },
  avatar: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.creamDeep },
  rowContent: { flex: 1 },
  rowTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: space.xs },
  name: { ...type.bodySemi, color: colors.ink },
  unreadDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.terracotta },
  dest: { ...type.metaMono, color: colors.stone, marginBottom: space.xs, textTransform: 'uppercase' },
  preview: { ...type.bodySm, color: colors.stoneSoft },
  separator: { height: 1, backgroundColor: colors.creamDeep, marginHorizontal: space.xl },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.xl },
  emptyTitle: { fontFamily: 'Fraunces_400Regular_Italic', fontSize: 28, color: colors.ink, marginBottom: space.md, letterSpacing: -0.6 },
  emptySubtitle: { ...type.body, color: colors.stoneSoft, textAlign: 'center', lineHeight: 24 },
})
