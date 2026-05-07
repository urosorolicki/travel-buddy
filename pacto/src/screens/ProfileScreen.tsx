import React, { useState } from 'react'
import {
  View,
  Text,
  ScrollView,
  Image,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  ActivityIndicator,
  Alert,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Check, Pencil, Settings } from 'lucide-react-native'
import * as ImagePicker from 'expo-image-picker'
import { colors, type, space, radius } from '../theme'
import { useAuth } from '../state/AuthContext'
import { supabase } from '../lib/supabase'
import { FemaleOnlyToggle } from '../components/FemaleOnlyToggle'
import { StyleTag } from '../components/StyleTag'
import { DatePickerField } from '../components/DatePickerField'
import { CityAutocomplete } from '../components/CityAutocomplete'
import { TravelStyle } from '../types'

const ALL_STYLES: TravelStyle[] = ['Culture', 'Foodie', 'Budget', 'Party', 'Nature', 'Luxury', 'Adventure', 'Wellness']

function SectionLabel({ children }: { children: string }) {
  return <Text style={sectionStyle.label}>{children}</Text>
}
const sectionStyle = StyleSheet.create({
  label: { ...type.label, color: colors.stone, textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: space.sm, marginTop: space.xl },
})

export function ProfileScreen({ navigation }: any) {
  const { user, profile, signOut, refreshProfile, deleteAccount } = useAuth()
  const insets = useSafeAreaInsets()

  const [saving, setSaving] = useState(false)
  const [uploadingPhoto, setUploadingPhoto] = useState(false)
  const [bio, setBio] = useState(profile?.bio ?? '')

  // Name/age editing
  const [editingBasics, setEditingBasics] = useState(false)
  const [editName, setEditName] = useState(profile?.name ?? '')
  const [editAge, setEditAge] = useState(String(profile?.age ?? ''))
  const [savingBasics, setSavingBasics] = useState(false)

  // Trip editing
  const [editingTrip, setEditingTrip] = useState(false)
  const [tripCity, setTripCity] = useState(profile?.destination_city ?? '')
  const [tripNeighborhood, setTripNeighborhood] = useState(profile?.destination_neighborhood ?? '')
  const [tripCountry, setTripCountry] = useState(profile?.destination_country ?? '')
  const [tripDateStart, setTripDateStart] = useState(profile?.date_start ?? '')
  const [tripDateEnd, setTripDateEnd] = useState(profile?.date_end ?? '')
  const [savingTrip, setSavingTrip] = useState(false)

  // Languages editing
  const [editingLangs, setEditingLangs] = useState(false)
  const [langText, setLangText] = useState((profile?.languages ?? []).join(', '))
  const [savingLangs, setSavingLangs] = useState(false)

  if (!profile) return null

  async function pickAndUploadPhoto() {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync()
    if (!perm.granted) {
      Alert.alert('Permission required', 'Allow photo access in Settings to update your profile picture.')
      return
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: 'images' as const,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
      base64: true,
    })
    if (result.canceled) return

    setUploadingPhoto(true)
    try {
      const asset = result.assets[0]
      const base64 = asset.base64
      if (!base64) throw new Error('Could not read image data.')
      const mimeType = asset.mimeType ?? 'image/jpeg'
      const ext = mimeType.split('/')[1] ?? 'jpeg'
      const path = `${user!.id}/avatar.${ext}`

      // decode base64 → Uint8Array (avoids fetch/blob issues on Android)
      const binaryString = atob(base64)
      const bytes = new Uint8Array(binaryString.length)
      for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i)
      }

      const { error } = await supabase.storage
        .from('avatars')
        .upload(path, bytes, { upsert: true, contentType: mimeType })
      if (error) throw error
      const { data } = supabase.storage.from('avatars').getPublicUrl(path)
      const photoUrl = `${data.publicUrl}?t=${Date.now()}`
      await supabase.from('profiles').update({ photo_url: photoUrl }).eq('id', user!.id)
      await refreshProfile()
    } catch (err: any) {
      Alert.alert('Upload failed', err.message ?? 'Could not upload photo. Try again.')
    } finally {
      setUploadingPhoto(false)
    }
  }

  async function toggleStyle(style: TravelStyle) {
    const current = profile!.styles ?? []
    const updated = current.includes(style) ? current.filter(s => s !== style) : [...current, style]
    const { error } = await supabase.from('profiles').update({ styles: updated }).eq('id', user!.id)
    if (error) Alert.alert('Error', error.message)
    else await refreshProfile()
  }

  async function toggleFemaleOnly() {
    const { error } = await supabase.from('profiles').update({ female_only: !profile!.female_only }).eq('id', user!.id)
    if (error) Alert.alert('Error', error.message)
    else await refreshProfile()
  }

  async function saveBasics() {
    const ageNum = parseInt(editAge)
    if (!editName.trim()) { Alert.alert('Error', 'Name cannot be empty.'); return }
    if (isNaN(ageNum) || ageNum < 18 || ageNum > 99) { Alert.alert('Error', 'Enter a valid age (18–99).'); return }
    setSavingBasics(true)
    const { error } = await supabase.from('profiles').update({
      name: editName.trim(),
      age: ageNum,
      updated_at: new Date().toISOString(),
    }).eq('id', user!.id)
    if (error) Alert.alert('Error', error.message)
    else { await refreshProfile(); setEditingBasics(false) }
    setSavingBasics(false)
  }

  async function saveBio() {
    setSaving(true)
    const { error } = await supabase
      .from('profiles')
      .update({ bio: bio.trim(), updated_at: new Date().toISOString() })
      .eq('id', user!.id)
    if (error) Alert.alert('Error', error.message)
    else await refreshProfile()
    setSaving(false)
  }

  async function saveTrip() {
    setSavingTrip(true)
    const { error } = await supabase.from('profiles').update({
      destination_city: tripCity.trim(),
      destination_neighborhood: tripNeighborhood.trim(),
      destination_country: tripCountry.trim(),
      date_start: tripDateStart || null,
      date_end: tripDateEnd || null,
      updated_at: new Date().toISOString(),
    }).eq('id', user!.id)
    if (error) Alert.alert('Error', error.message)
    else { await refreshProfile(); setEditingTrip(false) }
    setSavingTrip(false)
  }

  async function saveLanguages() {
    setSavingLangs(true)
    const langs = langText.split(',').map(l => l.trim()).filter(Boolean)
    const { error } = await supabase.from('profiles').update({ languages: langs }).eq('id', user!.id)
    if (error) Alert.alert('Error', error.message)
    else { await refreshProfile(); setEditingLangs(false) }
    setSavingLangs(false)
  }

  const dateLabel = profile.date_start
    ? `${new Date(profile.date_start).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} — ${new Date(profile.date_end ?? profile.date_start).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}`
    : 'Not set'

  return (
    <ScrollView
      style={[styles.container, { paddingTop: insets.top }]}
      contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.header}>
        <Text style={styles.title}>Profile</Text>
        <TouchableOpacity onPress={() => navigation?.navigate('Settings')} style={styles.settingsBtn} activeOpacity={0.7}>
          <Settings size={22} color={colors.stone} strokeWidth={1.8} />
        </TouchableOpacity>
      </View>

      <View style={styles.avatarSection}>
        <TouchableOpacity activeOpacity={0.85} style={styles.avatarWrap} onPress={pickAndUploadPhoto} disabled={uploadingPhoto}>
          <Image
            source={{ uri: profile.photo_url ?? 'https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?w=300&q=80' }}
            style={styles.avatar}
          />
          {uploadingPhoto ? (
            <View style={styles.editOverlay}>
              <ActivityIndicator size="small" color={colors.white} />
            </View>
          ) : (
            <View style={styles.editOverlay}>
              <Text style={styles.editText}>Edit</Text>
            </View>
          )}
        </TouchableOpacity>

        {editingBasics ? (
          <View style={styles.basicsEditCard}>
            <TextInput
              style={styles.basicsInput}
              value={editName}
              onChangeText={setEditName}
              placeholder="Name"
              placeholderTextColor={colors.stoneSoft}
              autoFocus
            />
            <TextInput
              style={[styles.basicsInput, { width: 80, textAlign: 'center' }]}
              value={editAge}
              onChangeText={setEditAge}
              placeholder="Age"
              placeholderTextColor={colors.stoneSoft}
              keyboardType="number-pad"
              maxLength={2}
            />
            <View style={styles.basicsActions}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => { setEditingBasics(false); setEditName(profile.name ?? ''); setEditAge(String(profile.age ?? '')) }} activeOpacity={0.7}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={saveBasics} disabled={savingBasics} activeOpacity={0.85}>
                {savingBasics ? <ActivityIndicator size="small" color={colors.white} /> : <Text style={styles.saveBtnText}>Save</Text>}
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <TouchableOpacity onPress={() => { setEditingBasics(true); setEditName(profile.name ?? ''); setEditAge(String(profile.age ?? '')) }} activeOpacity={0.7} style={styles.nameRow}>
            <Text style={styles.name}>{profile.name}, {profile.age}</Text>
            <Pencil size={14} color={colors.terracotta} strokeWidth={2} style={{ marginLeft: space.xs }} />
          </TouchableOpacity>
        )}
        <Text style={styles.subtitle}>{profile.gender}</Text>
      </View>

      <View style={styles.body}>
        {/* ── Trip ── */}
        <View style={styles.sectionHeaderRow}>
          <SectionLabel>Your trip</SectionLabel>
          {!editingTrip && (
            <TouchableOpacity onPress={() => setEditingTrip(true)} style={styles.editBtn} activeOpacity={0.7}>
              <Pencil size={13} color={colors.terracotta} strokeWidth={2} />
              <Text style={styles.editBtnText}>Edit</Text>
            </TouchableOpacity>
          )}
        </View>

        {editingTrip ? (
          <View style={styles.editCard}>
            <CityAutocomplete label="City" value={tripCity} onChange={setTripCity} placeholder="Lisbon" />
            <Text style={[styles.fieldLabel, { marginTop: space.md }]}>Neighbourhood</Text>
            <TextInput style={styles.input} value={tripNeighborhood} onChangeText={setTripNeighborhood} placeholder="Alfama" placeholderTextColor={colors.stoneSoft} />
            <Text style={[styles.fieldLabel, { marginTop: space.md }]}>Country</Text>
            <TextInput style={styles.input} value={tripCountry} onChangeText={setTripCountry} placeholder="Portugal" placeholderTextColor={colors.stoneSoft} />
            <View style={{ marginTop: space.md }}>
              <DatePickerField
                label="Start date"
                value={tripDateStart}
                onChange={setTripDateStart}
                minimumDate={new Date()}
                placeholder="When do you arrive?"
              />
            </View>
            <View style={{ marginTop: space.md }}>
              <DatePickerField
                label="End date"
                value={tripDateEnd}
                onChange={setTripDateEnd}
                minimumDate={tripDateStart ? new Date(tripDateStart + 'T00:00:00') : new Date()}
                placeholder="When do you leave?"
              />
            </View>
            <View style={styles.editActions}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setEditingTrip(false)} activeOpacity={0.7}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={saveTrip} disabled={savingTrip} activeOpacity={0.85}>
                {savingTrip ? <ActivityIndicator size="small" color={colors.white} /> : <Text style={styles.saveBtnText}>Save</Text>}
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <>
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Destination</Text>
              <View style={styles.fieldDisplay}>
                <Text style={styles.fieldValue}>
                  {[profile.destination_neighborhood, profile.destination_city, profile.destination_country].filter(Boolean).join(', ') || 'Not set'}
                </Text>
              </View>
            </View>
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Dates</Text>
              <View style={styles.fieldDisplay}>
                <Text style={styles.fieldValue}>{dateLabel}</Text>
              </View>
            </View>
          </>
        )}

        {/* ── Travel style ── */}
        <SectionLabel>Travel style</SectionLabel>
        <View style={styles.styleGrid}>
          {ALL_STYLES.map((st, i) => (
            <TouchableOpacity key={`${i}-${st}`} onPress={() => toggleStyle(st)} activeOpacity={0.75}>
              <StyleTag style={st} active={(profile.styles ?? []).includes(st)} />
            </TouchableOpacity>
          ))}
        </View>

        {/* ── Languages ── */}
        <View style={styles.sectionHeaderRow}>
          <SectionLabel>Languages</SectionLabel>
          {!editingLangs && (
            <TouchableOpacity onPress={() => setEditingLangs(true)} style={styles.editBtn} activeOpacity={0.7}>
              <Pencil size={13} color={colors.terracotta} strokeWidth={2} />
              <Text style={styles.editBtnText}>Edit</Text>
            </TouchableOpacity>
          )}
        </View>

        {editingLangs ? (
          <View style={styles.editCard}>
            <Text style={styles.fieldLabel}>Comma-separated (e.g. English, Spanish)</Text>
            <TextInput
              style={styles.input}
              value={langText}
              onChangeText={setLangText}
              placeholder="English, Spanish, French"
              placeholderTextColor={colors.stoneSoft}
              autoFocus
            />
            <View style={styles.editActions}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setEditingLangs(false)} activeOpacity={0.7}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={saveLanguages} disabled={savingLangs} activeOpacity={0.85}>
                {savingLangs ? <ActivityIndicator size="small" color={colors.white} /> : <Text style={styles.saveBtnText}>Save</Text>}
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <View style={styles.fieldDisplay}>
            <Text style={styles.fieldValue}>{(profile.languages ?? []).join(', ') || 'Not set'}</Text>
          </View>
        )}

        {/* ── Bio ── */}
        <SectionLabel>Bio</SectionLabel>
        <TextInput
          style={styles.bioInput}
          value={bio}
          onChangeText={setBio}
          onBlur={saveBio}
          placeholder="What are you looking for in a travel buddy?"
          placeholderTextColor={colors.stoneSoft}
          multiline
          textAlignVertical="top"
        />
        {saving && <ActivityIndicator size="small" color={colors.terracotta} style={{ marginTop: space.sm }} />}

        {/* ── Safety — only shown to female users ── */}
        {profile.gender === 'female' && (
          <>
            <SectionLabel>Safety</SectionLabel>
            <View style={styles.safetyCard}>
              <FemaleOnlyToggle value={profile.female_only} onToggle={toggleFemaleOnly} />
              <View style={styles.separator} />
              <TouchableOpacity style={styles.verifiedRow} activeOpacity={0.7}>
                {profile.verified ? (
                  <>
                    <View style={styles.verifiedCheck}>
                      <Check size={14} color={colors.white} strokeWidth={3} />
                    </View>
                    <Text style={styles.verifiedText}>Verified account</Text>
                  </>
                ) : (
                  <Text style={styles.verifyLink}>Verify your account →</Text>
                )}
              </TouchableOpacity>
            </View>
          </>
        )}

        {profile.gender !== 'female' && (
          <>
            <SectionLabel>Account</SectionLabel>
            <View style={styles.safetyCard}>
              <TouchableOpacity style={styles.verifiedRow} activeOpacity={0.7}>
                {profile.verified ? (
                  <>
                    <View style={styles.verifiedCheck}>
                      <Check size={14} color={colors.white} strokeWidth={3} />
                    </View>
                    <Text style={styles.verifiedText}>Verified account</Text>
                  </>
                ) : (
                  <Text style={styles.verifyLink}>Verify your account →</Text>
                )}
              </TouchableOpacity>
            </View>
          </>
        )}

        <TouchableOpacity style={styles.signOut} onPress={signOut} activeOpacity={0.7}>
          <Text style={styles.signOutText}>Sign out</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.deleteAccount}
          activeOpacity={0.7}
          onPress={() => {
            Alert.alert(
              'Delete account',
              'This will permanently delete your profile, matches, and messages. This cannot be undone.',
              [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'Delete permanently',
                  style: 'destructive',
                  onPress: async () => {
                    const err = await deleteAccount()
                    if (err) Alert.alert('Error', err)
                  },
                },
              ]
            )
          }}
        >
          <Text style={styles.deleteAccountText}>Delete account</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.cream },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.xl, paddingTop: space.lg, paddingBottom: space.md },
  title: { ...type.display, color: colors.ink },
  settingsBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  avatarSection: { alignItems: 'center', paddingVertical: space.xxl },
  avatarWrap: { position: 'relative', marginBottom: space.lg },
  avatar: { width: 96, height: 96, borderRadius: 48, backgroundColor: colors.creamDeep },
  editOverlay: {
    position: 'absolute', bottom: 0, right: 0, backgroundColor: colors.terracotta,
    borderRadius: 999, width: 28, height: 28, alignItems: 'center', justifyContent: 'center',
  },
  editText: { ...type.caption, color: colors.white, fontSize: 9, fontFamily: 'PlusJakartaSans_700Bold' },
  nameRow: { flexDirection: 'row', alignItems: 'center', marginBottom: space.xs },
  name: { ...type.displaySm, color: colors.ink },
  subtitle: { ...type.bodySm, color: colors.stone, textTransform: 'capitalize' },
  basicsEditCard: { alignItems: 'center', gap: space.sm, marginBottom: space.xs, width: '100%', paddingHorizontal: space.xl },
  basicsInput: {
    height: 48, backgroundColor: colors.white, borderRadius: radius.md,
    paddingHorizontal: space.lg, ...type.body, color: colors.ink,
    borderWidth: 1, borderColor: colors.creamDeep, width: '100%', textAlign: 'center',
  },
  basicsActions: { flexDirection: 'row', gap: space.sm, width: '100%' },
  body: { paddingHorizontal: space.xl },
  sectionHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  editBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: space.xs },
  editBtnText: { ...type.caption, color: colors.terracotta, fontFamily: 'PlusJakartaSans_600SemiBold' },
  fieldGroup: { marginBottom: space.sm },
  fieldLabel: { ...type.caption, color: colors.stoneSoft, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: space.xs },
  fieldDisplay: { backgroundColor: colors.white, borderRadius: radius.md, padding: space.md },
  fieldValue: { ...type.body, color: colors.ink },
  editCard: { backgroundColor: colors.white, borderRadius: radius.lg, padding: space.lg, marginBottom: space.sm },
  input: {
    height: 48, backgroundColor: colors.cream, borderRadius: radius.md,
    paddingHorizontal: space.md, ...type.body, color: colors.ink,
    borderWidth: 1, borderColor: colors.creamDeep,
  },
  editActions: { flexDirection: 'row', gap: space.sm, marginTop: space.lg },
  cancelBtn: {
    flex: 1, height: 44, borderRadius: radius.md, borderWidth: 1.5,
    borderColor: colors.creamDeep, alignItems: 'center', justifyContent: 'center',
  },
  cancelBtnText: { ...type.bodySemi, color: colors.stone },
  saveBtn: { flex: 1, height: 44, backgroundColor: colors.terracotta, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  saveBtnText: { fontFamily: 'PlusJakartaSans_600SemiBold', fontSize: 15, color: colors.white },
  styleGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginBottom: space.xs },
  bioInput: { backgroundColor: colors.white, borderRadius: radius.md, padding: space.md, ...type.body, color: colors.ink, height: 100 },
  safetyCard: { backgroundColor: colors.white, borderRadius: radius.lg, overflow: 'hidden' },
  separator: { height: 1, backgroundColor: colors.creamDeep, marginHorizontal: space.lg },
  verifiedRow: { flexDirection: 'row', alignItems: 'center', padding: space.lg, gap: space.sm },
  verifiedCheck: { width: 20, height: 20, borderRadius: 10, backgroundColor: colors.matchGreen, alignItems: 'center', justifyContent: 'center' },
  verifiedText: { ...type.body, color: colors.ink },
  verifyLink: { ...type.body, color: colors.terracotta },
  signOut: { marginTop: space.xxxl, alignItems: 'center', paddingVertical: space.md },
  signOutText: { ...type.bodySm, color: colors.stoneSoft },
  deleteAccount: { marginTop: space.sm, alignItems: 'center', paddingVertical: space.md },
  deleteAccountText: { ...type.bodySm, color: colors.passRed },
})
