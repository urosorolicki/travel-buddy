import React, { useEffect, useState, useRef, useCallback } from 'react'
import {
  View,
  Text,
  FlatList,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Image,
  Alert,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Send, ArrowLeft, MoreVertical } from 'lucide-react-native'
import { colors, type, space, radius } from '../theme'
import { useAuth } from '../state/AuthContext'
import { supabase } from '../lib/supabase'
import { formatDateRange } from '../utils/dates'

type Message = {
  id: string
  sender_id: string
  text: string
  created_at: string
  read_at: string | null
}

function dayLabel(iso: string): string {
  const d = new Date(iso)
  const today = new Date()
  const yesterday = new Date(today)
  yesterday.setDate(today.getDate() - 1)
  if (d.toDateString() === today.toDateString()) return 'Today'
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday'
  return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
}

function timeLabel(iso: string): string {
  return new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
}

type MatchProfile = {
  id: string
  name: string
  age: number
  photo_url: string | null
  destination_city: string
  date_start: string | null
  date_end: string | null
}

export function ChatScreen({ route, navigation }: any) {
  const { user } = useAuth()
  const insets = useSafeAreaInsets()
  const matchId: string | undefined = route?.params?.matchId
  const profileId: string | undefined = route?.params?.profileId

  const [messages, setMessages] = useState<Message[]>([])
  const [otherProfile, setOtherProfile] = useState<MatchProfile | null>(null)
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [loading, setLoading] = useState(true)
  const flatListRef = useRef<FlatList>(null)

  const loadMessages = useCallback(async () => {
    if (!matchId) return
    try {
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .eq('match_id', matchId)
        .order('created_at', { ascending: true })
      if (!error) setMessages(data ?? [])
    } catch {
      // keep existing messages on network error
    } finally {
      setLoading(false)
    }
  }, [matchId])

  useEffect(() => {
    if (profileId) {
      supabase
        .from('profiles')
        .select('id, name, age, photo_url, destination_city, date_start, date_end')
        .eq('id', profileId)
        .single()
        .then(({ data }) => setOtherProfile(data))
    }
    loadMessages()
  }, [matchId, profileId])

  // Mark all messages from the other user as read when opening chat
  useEffect(() => {
    if (!matchId || !user) return
    supabase
      .from('messages')
      .update({ read_at: new Date().toISOString() })
      .eq('match_id', matchId)
      .neq('sender_id', user.id)
      .is('read_at', null)
      .then(() => {})
  }, [matchId, user?.id])

  useEffect(() => {
    if (!matchId) return

    const channel = supabase
      .channel(`chat:${matchId}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
        filter: `match_id=eq.${matchId}`,
      }, (payload) => {
        setMessages(prev => [...prev, payload.new as Message])
        setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100)
      })
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [matchId])

  async function sendMessage() {
    if (!input.trim() || !matchId || !user || sending) return
    const text = input.trim()
    setInput('')
    setSending(true)
    try {
      const { error } = await supabase.from('messages').insert({ match_id: matchId, sender_id: user.id, text })
      if (error) setInput(text) // restore on failure
    } catch {
      setInput(text)
    } finally {
      setSending(false)
    }
  }

  async function blockUser() {
    if (!user || !profileId) return
    Alert.alert(
      'Block user',
      `Block ${otherProfile?.name ?? 'this user'}? They won't be able to see your profile and this match will be removed.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Block',
          style: 'destructive',
          onPress: async () => {
            await supabase.from('blocks').insert({ blocker_id: user.id, blocked_id: profileId })
            navigation?.goBack()
          },
        },
      ]
    )
  }

  async function reportUser() {
    if (!user || !profileId) return
    Alert.alert(
      'Report user',
      `Why are you reporting ${otherProfile?.name ?? 'this user'}?`,
      [
        { text: 'Inappropriate content', onPress: () => submitReport('inappropriate') },
        { text: 'Spam or scam', onPress: () => submitReport('spam') },
        { text: 'Fake profile', onPress: () => submitReport('fake') },
        { text: 'Harassment', onPress: () => submitReport('harassment') },
        { text: 'Cancel', style: 'cancel' },
      ]
    )
  }

  async function submitReport(reason: string) {
    if (!user || !profileId) return
    await supabase.from('reports').insert({ reporter_id: user.id, reported_id: profileId, reason })
    Alert.alert('Report submitted', 'Thank you. We review all reports within 24 hours.')
  }

  function showOptions() {
    Alert.alert(otherProfile?.name ?? 'User', undefined, [
      { text: 'Report', onPress: reportUser },
      { text: 'Block', style: 'destructive', onPress: blockUser },
      { text: 'Cancel', style: 'cancel' },
    ])
  }

  const dateStr = otherProfile?.date_start
    ? formatDateRange(otherProfile.date_start, otherProfile.date_end ?? otherProfile.date_start)
    : ''

  if (!matchId) {
    return (
      <View style={[s.container, { paddingTop: insets.top }]}>
        <View style={s.empty}>
          <Text style={s.emptyTitle}>No conversations yet.</Text>
          <Text style={s.emptySubtitle}>Match with someone to start a conversation.</Text>
        </View>
      </View>
    )
  }

  function renderMessage({ item, index }: { item: Message; index: number }) {
    const mine = item.sender_id === user?.id
    const prev = messages[index - 1]
    const prevDay = prev ? new Date(prev.created_at).toDateString() : null
    const thisDay = new Date(item.created_at).toDateString()
    const showDaySep = prevDay !== thisDay

    // Show "Seen" only on the last message sent by me that has been read
    const isLastMine = mine && messages.slice(index + 1).every(m => m.sender_id !== user?.id)
    const showSeen = isLastMine && item.read_at != null

    return (
      <>
        {showDaySep && (
          <View style={s.daySep}>
            <Text style={s.daySepText}>{dayLabel(item.created_at)}</Text>
          </View>
        )}
        <View style={[s.bubble, mine ? s.bubbleMine : s.bubbleTheirs]}>
          <Text style={[s.bubbleText, mine ? s.bubbleTextMine : s.bubbleTextTheirs]}>{item.text}</Text>
          <Text style={[s.timestamp, mine ? s.timestampMine : s.timestampTheirs]}>
            {timeLabel(item.created_at)}
          </Text>
        </View>
        {showSeen && <Text style={s.seen}>Seen</Text>}
      </>
    )
  }

  return (
    <KeyboardAvoidingView
      style={[s.container, { paddingTop: insets.top }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={0}
    >
      {/* Header */}
      <View style={s.header}>
        <TouchableOpacity onPress={() => navigation?.goBack()} style={s.backBtn} activeOpacity={0.7}>
          <ArrowLeft size={22} color={colors.ink} strokeWidth={2} />
        </TouchableOpacity>
        <Image
          source={{ uri: otherProfile?.photo_url ?? 'https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?w=200&q=80' }}
          style={s.headerAvatar}
        />
        <View style={s.headerText}>
          <Text style={s.headerName}>{otherProfile?.name ?? ''}, {otherProfile?.age ?? ''}</Text>
          {otherProfile?.destination_city ? (
            <Text style={s.headerDest}>
              {otherProfile.destination_city}{dateStr ? ` · ${dateStr.split('  ·')[0]}` : ''}
            </Text>
          ) : null}
        </View>
        <TouchableOpacity onPress={showOptions} style={s.moreBtn} activeOpacity={0.7}>
          <MoreVertical size={22} color={colors.stone} strokeWidth={2} />
        </TouchableOpacity>
      </View>

      <View style={s.divider} />

      {loading ? (
        <View style={s.empty}>
          <ActivityIndicator color={colors.terracotta} />
        </View>
      ) : (
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={item => item.id}
          renderItem={renderMessage}
          contentContainerStyle={s.messageList}
          onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: false })}
          ListEmptyComponent={
            <View style={s.emptyMessages}>
              <Text style={s.emptyMessagesText}>Send the first message.</Text>
            </View>
          }
        />
      )}

      {/* Input */}
      <View style={[s.inputRow, { paddingBottom: insets.bottom + space.sm }]}>
        <TextInput
          style={s.input}
          value={input}
          onChangeText={setInput}
          placeholder="Say something..."
          placeholderTextColor={colors.stoneSoft}
          multiline
          onSubmitEditing={sendMessage}
          returnKeyType="send"
        />
        <TouchableOpacity
          style={[s.sendBtn, (!input.trim() || sending) && s.sendBtnDisabled]}
          onPress={sendMessage}
          activeOpacity={0.8}
          disabled={!input.trim() || sending}
        >
          <Send size={18} color={colors.white} strokeWidth={2} />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  )
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.cream },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.lg, paddingVertical: space.md, gap: space.md },
  backBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  moreBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  headerAvatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.creamDeep },
  headerText: { flex: 1 },
  headerName: { ...type.bodySemi, color: colors.ink },
  headerDest: { ...type.metaMono, color: colors.stone, textTransform: 'uppercase', marginTop: 2 },
  divider: { height: 1, backgroundColor: colors.creamDeep },
  messageList: { padding: space.xl, paddingBottom: space.xxl, gap: space.sm },
  bubble: {
    maxWidth: '78%', paddingHorizontal: space.lg, paddingVertical: space.sm + 2,
    borderRadius: radius.lg, marginBottom: space.sm,
  },
  bubbleMine: { alignSelf: 'flex-end', backgroundColor: colors.terracotta, borderBottomRightRadius: radius.sm },
  bubbleTheirs: { alignSelf: 'flex-start', backgroundColor: colors.white, borderBottomLeftRadius: radius.sm },
  bubbleText: { ...type.body, lineHeight: 22 },
  bubbleTextMine: { color: colors.white },
  bubbleTextTheirs: { color: colors.ink },
  timestamp: { fontSize: 10, marginTop: 3, opacity: 0.7 },
  timestampMine: { color: colors.white, textAlign: 'right' },
  timestampTheirs: { color: colors.stone },
  daySep: { alignItems: 'center', marginVertical: space.md },
  daySepText: { ...type.caption, color: colors.stoneSoft, textTransform: 'uppercase', letterSpacing: 0.8 },
  seen: { ...type.caption, color: colors.stoneSoft, textAlign: 'right', paddingRight: space.xl, marginTop: -space.xs, marginBottom: space.xs },
  inputRow: {
    flexDirection: 'row', alignItems: 'flex-end', gap: space.sm,
    paddingHorizontal: space.lg, paddingTop: space.sm,
    backgroundColor: colors.cream, borderTopWidth: 1, borderTopColor: colors.creamDeep,
  },
  input: {
    flex: 1, minHeight: 44, maxHeight: 120, backgroundColor: colors.white,
    borderRadius: radius.lg, paddingHorizontal: space.lg, paddingVertical: space.sm,
    ...type.body, color: colors.ink, borderWidth: 1, borderColor: colors.creamDeep,
  },
  sendBtn: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: colors.terracotta,
    alignItems: 'center', justifyContent: 'center',
  },
  sendBtnDisabled: { opacity: 0.4 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.xl },
  emptyTitle: { fontFamily: 'Fraunces_400Regular_Italic', fontSize: 24, color: colors.ink, marginBottom: space.sm },
  emptySubtitle: { ...type.body, color: colors.stoneSoft, textAlign: 'center' },
  emptyMessages: { flex: 1, alignItems: 'center', paddingTop: space.xxxl },
  emptyMessagesText: { ...type.body, color: colors.stoneSoft },
})
