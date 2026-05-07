import React, { useState, useEffect } from 'react'
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  Switch, Alert, ActivityIndicator, Linking,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { ArrowLeft } from 'lucide-react-native'
import { colors, type, space, radius } from '../theme'
import { useAuth } from '../state/AuthContext'
import { supabase } from '../lib/supabase'
import Constants from 'expo-constants'

type BlockedUser = {
  id: string
  blocked_id: string
  name: string
  photo_url: string | null
}

function Row({ label, onPress, danger }: { label: string; onPress: () => void; danger?: boolean }) {
  return (
    <TouchableOpacity style={s.row} onPress={onPress} activeOpacity={0.7}>
      <Text style={[s.rowLabel, danger && s.rowLabelDanger]}>{label}</Text>
      <Text style={s.rowChevron}>›</Text>
    </TouchableOpacity>
  )
}

function ToggleRow({ label, desc, value, onChange }: { label: string; desc: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <View style={s.toggleRow}>
      <View style={s.toggleText}>
        <Text style={s.rowLabel}>{label}</Text>
        <Text style={s.toggleDesc}>{desc}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: colors.creamDeep, true: colors.terracotta }}
        thumbColor={colors.white}
      />
    </View>
  )
}

export function SettingsScreen({ navigation }: any) {
  const { user, signOut } = useAuth()
  const insets = useSafeAreaInsets()

  const [notifyMatches, setNotifyMatches] = useState(true)
  const [notifyMessages, setNotifyMessages] = useState(true)
  const [blockedUsers, setBlockedUsers] = useState<BlockedUser[]>([])
  const [loadingBlocks, setLoadingBlocks] = useState(true)
  const [savingNotifs, setSavingNotifs] = useState(false)

  useEffect(() => {
    if (!user) return
    // Load notification prefs from profile
    supabase.from('profiles').select('notification_prefs').eq('id', user.id).single()
      .then(({ data }) => {
        if (data?.notification_prefs) {
          setNotifyMatches(data.notification_prefs.matches ?? true)
          setNotifyMessages(data.notification_prefs.messages ?? true)
        }
      })
    // Load blocked users
    supabase.from('blocks').select('id, blocked_id').eq('blocker_id', user.id)
      .then(async ({ data: blocks }) => {
        if (!blocks?.length) { setLoadingBlocks(false); return }
        const ids = blocks.map((b: any) => b.blocked_id)
        const { data: profiles } = await supabase
          .from('profiles').select('id, name, photo_url').in('id', ids)
        setBlockedUsers((blocks as any[]).map(b => {
          const p = profiles?.find((pr: any) => pr.id === b.blocked_id)
          return { id: b.id, blocked_id: b.blocked_id, name: p?.name ?? 'Unknown', photo_url: p?.photo_url ?? null }
        }))
        setLoadingBlocks(false)
      })
  }, [user])

  async function saveNotifPref(key: 'matches' | 'messages', value: boolean) {
    if (!user) return
    setSavingNotifs(true)
    const prefs = { matches: notifyMatches, messages: notifyMessages, [key]: value }
    await supabase.from('profiles').update({ notification_prefs: prefs }).eq('id', user.id)
    setSavingNotifs(false)
  }

  async function unblock(block: BlockedUser) {
    Alert.alert('Unblock user', `Unblock ${block.name}? They may appear in your discovery again.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Unblock', onPress: async () => {
          await supabase.from('blocks').delete().eq('id', block.id)
          setBlockedUsers(prev => prev.filter(b => b.id !== block.id))
        },
      },
    ])
  }

  async function handleChangePassword() {
    if (!user?.email) return
    Alert.alert('Change password', 'We will send a password reset email to ' + user.email, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Send email', onPress: async () => {
          const { error } = await supabase.auth.resetPasswordForEmail(user.email!, {
            redirectTo: 'pacto://auth/reset-password',
          })
          if (error) Alert.alert('Error', error.message)
          else Alert.alert('Email sent', 'Check your inbox.')
        },
      },
    ])
  }

  return (
    <ScrollView
      style={[s.container, { paddingTop: insets.top }]}
      contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}
      showsVerticalScrollIndicator={false}
    >
      <View style={s.header}>
        <TouchableOpacity onPress={() => navigation?.goBack()} style={s.backBtn} activeOpacity={0.7}>
          <ArrowLeft size={22} color={colors.ink} strokeWidth={2} />
        </TouchableOpacity>
        <Text style={s.title}>Settings</Text>
      </View>

      {/* Notifications */}
      <Text style={s.sectionLabel}>Notifications</Text>
      <View style={s.card}>
        <ToggleRow
          label="New matches"
          desc="Get notified when you match with someone"
          value={notifyMatches}
          onChange={(v) => { setNotifyMatches(v); saveNotifPref('matches', v) }}
        />
        <View style={s.sep} />
        <ToggleRow
          label="Messages"
          desc="Get notified when you receive a message"
          value={notifyMessages}
          onChange={(v) => { setNotifyMessages(v); saveNotifPref('messages', v) }}
        />
        {savingNotifs && <ActivityIndicator size="small" color={colors.terracotta} style={{ padding: space.md }} />}
      </View>

      {/* Privacy */}
      <Text style={s.sectionLabel}>Privacy</Text>
      <View style={s.card}>
        {loadingBlocks ? (
          <ActivityIndicator size="small" color={colors.terracotta} style={{ padding: space.lg }} />
        ) : blockedUsers.length === 0 ? (
          <View style={s.emptyBlock}>
            <Text style={s.emptyBlockText}>No blocked users.</Text>
          </View>
        ) : (
          blockedUsers.map((b, i) => (
            <React.Fragment key={b.id}>
              {i > 0 && <View style={s.sep} />}
              <View style={s.blockedRow}>
                <Text style={s.rowLabel}>{b.name}</Text>
                <TouchableOpacity onPress={() => unblock(b)} activeOpacity={0.7}>
                  <Text style={s.unblockText}>Unblock</Text>
                </TouchableOpacity>
              </View>
            </React.Fragment>
          ))
        )}
      </View>

      {/* Account */}
      <Text style={s.sectionLabel}>Account</Text>
      <View style={s.card}>
        <Row label="Change password" onPress={handleChangePassword} />
      </View>

      {/* Legal */}
      <Text style={s.sectionLabel}>Legal</Text>
      <View style={s.card}>
        <Row label="Privacy Policy" onPress={() => Linking.openURL('https://pactoapp.co/privacy')} />
        <View style={s.sep} />
        <Row label="Terms of Service" onPress={() => Linking.openURL('https://pactoapp.co/privacy')} />
      </View>

      <Text style={s.version}>
        Pacto v{Constants.expoConfig?.version ?? '1.0.0'}
      </Text>
    </ScrollView>
  )
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.cream },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.xl, paddingTop: space.lg, paddingBottom: space.md, gap: space.md },
  backBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  title: { ...type.display, color: colors.ink },
  sectionLabel: { ...type.label, color: colors.stone, textTransform: 'uppercase', letterSpacing: 0.8, marginTop: space.xl, marginBottom: space.sm, paddingHorizontal: space.xl },
  card: { backgroundColor: colors.white, borderRadius: radius.lg, marginHorizontal: space.xl, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: space.lg },
  rowLabel: { ...type.body, color: colors.ink },
  rowLabelDanger: { color: colors.passRed },
  rowChevron: { ...type.body, color: colors.stoneSoft, fontSize: 20, lineHeight: 24 },
  toggleRow: { flexDirection: 'row', alignItems: 'center', padding: space.lg, gap: space.md },
  toggleText: { flex: 1 },
  toggleDesc: { ...type.bodySm, color: colors.stone, marginTop: space.xs },
  sep: { height: 1, backgroundColor: colors.creamDeep, marginHorizontal: space.lg },
  emptyBlock: { padding: space.lg },
  emptyBlockText: { ...type.body, color: colors.stoneSoft },
  blockedRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: space.lg },
  unblockText: { ...type.bodySm, color: colors.terracotta, fontFamily: 'PlusJakartaSans_600SemiBold' },
  version: { ...type.caption, color: colors.stoneSoft, textAlign: 'center', marginTop: space.xxl, paddingBottom: space.lg },
})
