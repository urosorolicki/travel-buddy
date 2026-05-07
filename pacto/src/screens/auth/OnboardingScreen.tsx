import React, { useState } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Image,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import * as ImagePicker from 'expo-image-picker'
import { DatePickerField } from '../../components/DatePickerField'
import { CityAutocomplete } from '../../components/CityAutocomplete'
import { colors, type, space, radius } from '../../theme'
import { useAuth } from '../../state/AuthContext'
import { supabase } from '../../lib/supabase'
import { TravelStyle } from '../../types'

const ALL_STYLES: TravelStyle[] = ['Culture', 'Foodie', 'Budget', 'Party', 'Nature', 'Luxury', 'Adventure', 'Wellness']
const GENDERS = [
  { label: 'Woman', value: 'female' as const },
  { label: 'Man', value: 'male' as const },
  { label: 'Nonbinary', value: 'nonbinary' as const },
]

type Step = 'basics' | 'trip' | 'styles' | 'photo'
const STEPS: Step[] = ['basics', 'trip', 'styles', 'photo']

export function OnboardingScreen() {
  const { user, refreshProfile } = useAuth()
  const insets = useSafeAreaInsets()

  const [step, setStep] = useState<Step>('basics')
  const [name, setName] = useState('')
  const [age, setAge] = useState('')
  const [gender, setGender] = useState<'female' | 'male' | 'nonbinary' | null>(null)
  const [bio, setBio] = useState('')
  const [city, setCity] = useState('')
  const [neighborhood, setNeighborhood] = useState('')
  const [country, setCountry] = useState('')
  const [dateStart, setDateStart] = useState('')
  const [dateEnd, setDateEnd] = useState('')
  const [travelStyles, setTravelStyles] = useState<TravelStyle[]>([])
  const [photoUri, setPhotoUri] = useState<string | null>(null)
  const [photoBase64, setPhotoBase64] = useState<string | null>(null)
  const [photoMime, setPhotoMime] = useState<string>('image/jpeg')
  const [tosAccepted, setTosAccepted] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const stepIndex = STEPS.indexOf(step)

  function toggleStyle(s: TravelStyle) {
    setTravelStyles(prev => prev.includes(s) ? prev.filter(x => x !== s) : [...prev, s])
  }

  async function pickPhoto() {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync()
    if (!perm.granted) { setError('Photo library permission is required.'); return }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: 'images' as const,
      allowsEditing: true,
      aspect: [3, 4],
      quality: 0.8,
      base64: true,
    })
    if (!result.canceled) {
      const asset = result.assets[0]
      setPhotoUri(asset.uri)
      setPhotoBase64(asset.base64 ?? null)
      setPhotoMime(asset.mimeType ?? 'image/jpeg')
    }
  }

  async function uploadPhoto(): Promise<string | null> {
    if (!photoBase64) return null
    const ext = photoMime.split('/')[1] ?? 'jpeg'
    const path = `${user!.id}/avatar.${ext}`
    const binaryString = atob(photoBase64)
    const bytes = new Uint8Array(binaryString.length)
    for (let i = 0; i < binaryString.length; i++) bytes[i] = binaryString.charCodeAt(i)
    const { error: uploadError } = await supabase.storage.from('avatars').upload(path, bytes, { upsert: true, contentType: photoMime })
    if (uploadError) return null
    const { data } = supabase.storage.from('avatars').getPublicUrl(path)
    return `${data.publicUrl}?t=${Date.now()}`
  }

  function validateStep(): string | null {
    if (step === 'basics') {
      if (!name.trim()) return 'Enter your name.'
      if (!gender) return 'Select your gender.'
      const ageNum = parseInt(age)
      if (!age || isNaN(ageNum) || ageNum < 18 || ageNum > 99) return 'Enter a valid age (18–99).'
    }
    if (step === 'trip') {
      if (!city.trim()) return 'Enter your destination city.'
      if (!dateStart) return 'Select your arrival date.'
      if (!dateEnd) return 'Select your departure date.'
      if (dateEnd < dateStart) return 'Departure must be after arrival.'
    }
    if (step === 'photo') {
      if (!photoUri) return 'Add a profile photo to continue.'
      if (!tosAccepted) return 'Please accept the Terms of Service to continue.'
    }
    return null
  }

  async function handleFinish() {
    const validationError = validateStep()
    if (validationError) { setError(validationError); return }
    setError(null)
    setLoading(true)

    let photoUrl: string | null = null
    if (photoUri) photoUrl = await uploadPhoto()

    const { error: dbError } = await supabase
      .from('profiles')
      .update({
        name: name.trim(),
        age: age ? parseInt(age) : null,
        gender,
        bio: bio.trim(),
        destination_city: city.trim(),
        destination_neighborhood: neighborhood.trim(),
        destination_country: country.trim(),
        date_start: dateStart || null,
        date_end: dateEnd || null,
        styles: travelStyles,
        photo_url: photoUrl,
        onboarding_complete: true,
        updated_at: new Date().toISOString(),
      })
      .eq('id', user!.id)

    setLoading(false)
    if (dbError) { setError(dbError.message); return }
    await refreshProfile()
  }

  return (
    <View style={[s.container, { paddingTop: insets.top }]}>
      <View style={s.progress}>
        {STEPS.map((st, i) => (
          <View key={st} style={[s.progressDot, i <= stepIndex && s.progressDotActive]} />
        ))}
      </View>

      <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
        {step === 'basics' && (
          <View style={s.stepContent}>
            <Text style={s.stepTitle}>About you.</Text>
            <Text style={s.stepSub}>How should other travelers see you?</Text>

            <Text style={s.label}>Name</Text>
            <TextInput style={s.input} value={name} onChangeText={setName} placeholder="Your first name" placeholderTextColor={colors.stoneSoft} />

            <Text style={s.label}>Age</Text>
            <TextInput style={s.input} value={age} onChangeText={setAge} placeholder="25" placeholderTextColor={colors.stoneSoft} keyboardType="number-pad" maxLength={2} />

            <Text style={s.label}>I am a</Text>
            <View style={s.genderRow}>
              {GENDERS.map(g => (
                <TouchableOpacity
                  key={g.value}
                  style={[s.genderBtn, gender === g.value && s.genderBtnActive]}
                  onPress={() => setGender(g.value)}
                  activeOpacity={0.75}
                >
                  <Text style={[s.genderBtnText, gender === g.value && s.genderBtnTextActive]}>{g.label}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={s.label}>Bio</Text>
            <TextInput
              style={[s.input, s.textArea]}
              value={bio}
              onChangeText={setBio}
              placeholder="What are you looking for in a travel buddy?"
              placeholderTextColor={colors.stoneSoft}
              multiline
              numberOfLines={3}
            />
          </View>
        )}

        {step === 'trip' && (
          <View style={s.stepContent}>
            <Text style={s.stepTitle}>Your trip.</Text>
            <Text style={s.stepSub}>Where are you heading, and when?</Text>

            <CityAutocomplete label="City" value={city} onChange={setCity} placeholder="Lisbon" />

            <Text style={s.label}>Neighbourhood</Text>
            <TextInput style={s.input} value={neighborhood} onChangeText={setNeighborhood} placeholder="Alfama" placeholderTextColor={colors.stoneSoft} />

            <Text style={s.label}>Country</Text>
            <TextInput style={s.input} value={country} onChangeText={setCountry} placeholder="Portugal" placeholderTextColor={colors.stoneSoft} />

            <DatePickerField
              label="Start date"
              value={dateStart}
              onChange={setDateStart}
              minimumDate={new Date()}
              placeholder="When do you arrive?"
            />
            <DatePickerField
              label="End date"
              value={dateEnd}
              onChange={setDateEnd}
              minimumDate={dateStart ? new Date(dateStart + 'T00:00:00') : new Date()}
              placeholder="When do you leave?"
            />
          </View>
        )}

        {step === 'styles' && (
          <View style={s.stepContent}>
            <Text style={s.stepTitle}>Travel style.</Text>
            <Text style={s.stepSub}>Pick what fits you.</Text>
            <View style={s.styleGrid}>
              {ALL_STYLES.map(st => (
                <TouchableOpacity
                  key={st}
                  style={[s.styleChip, travelStyles.includes(st) && s.styleChipActive]}
                  onPress={() => toggleStyle(st)}
                  activeOpacity={0.75}
                >
                  <Text style={[s.styleChipText, travelStyles.includes(st) && s.styleChipTextActive]}>{st}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {step === 'photo' && (
          <View style={s.stepContent}>
            <Text style={s.stepTitle}>Your photo.</Text>
            <Text style={s.stepSub}>Make a first impression. A photo is required.</Text>
            <TouchableOpacity style={s.photoContainer} onPress={pickPhoto} activeOpacity={0.8}>
              {photoUri
                ? <Image source={{ uri: photoUri }} style={s.photo} />
                : (
                  <View style={s.photoPlaceholder}>
                    <Text style={s.photoPlaceholderText}>Tap to choose a photo</Text>
                  </View>
                )
              }
            </TouchableOpacity>
            <TouchableOpacity style={s.tosRow} onPress={() => setTosAccepted(v => !v)} activeOpacity={0.7}>
              <View style={[s.checkbox, tosAccepted && s.checkboxActive]}>
                {tosAccepted && <Text style={s.checkmark}>✓</Text>}
              </View>
              <Text style={s.tosText}>
                I accept the <Text style={s.tosLink}>Terms of Service</Text> and <Text style={s.tosLink}>Privacy Policy</Text>. I am at least 18 years old.
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {error && <Text style={s.error}>{error}</Text>}

        <View style={s.navRow}>
          {stepIndex > 0 && (
            <TouchableOpacity style={s.backBtn} onPress={() => setStep(STEPS[stepIndex - 1])} activeOpacity={0.7}>
              <Text style={s.backBtnText}>Back</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={[s.nextBtn, loading && s.btnDisabled]}
            onPress={step === 'photo' ? handleFinish : () => {
              const err = validateStep()
              if (err) { setError(err); return }
              setError(null)
              setStep(STEPS[stepIndex + 1])
            }}
            activeOpacity={0.85}
            disabled={loading}
          >
            {loading
              ? <ActivityIndicator color={colors.white} />
              : <Text style={s.nextBtnText}>{step === 'photo' ? 'Finish' : 'Continue'}</Text>
            }
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  )
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.cream },
  progress: { flexDirection: 'row', gap: space.sm, paddingHorizontal: space.xl, paddingTop: space.lg, paddingBottom: space.md },
  progressDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.creamDeep },
  progressDotActive: { backgroundColor: colors.terracotta },
  scroll: { paddingHorizontal: space.xl, paddingBottom: space.xxxl },
  stepContent: { paddingTop: space.xl, gap: space.md },
  stepTitle: { fontFamily: 'Fraunces_700Bold_Italic', fontSize: 36, letterSpacing: -1, color: colors.ink },
  stepSub: { ...type.bodyLg, color: colors.stone, marginBottom: space.md },
  label: { ...type.label, color: colors.stone, textTransform: 'uppercase', letterSpacing: 0.8 },
  input: {
    height: 52, backgroundColor: colors.white, borderRadius: radius.md,
    paddingHorizontal: space.lg, ...type.body, color: colors.ink,
    borderWidth: 1, borderColor: colors.creamDeep,
  },
  textArea: { height: 96, paddingTop: space.md, textAlignVertical: 'top' },
  genderRow: { flexDirection: 'row', gap: space.sm },
  genderBtn: {
    flex: 1, height: 44, borderRadius: radius.md, borderWidth: 1.5,
    borderColor: colors.creamDeep, alignItems: 'center', justifyContent: 'center',
    backgroundColor: colors.white,
  },
  genderBtnActive: { borderColor: colors.terracotta, backgroundColor: colors.terracottaPale },
  genderBtnText: { ...type.bodySemi, color: colors.stone },
  genderBtnTextActive: { color: colors.terracotta },
  styleGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  styleChip: {
    paddingHorizontal: space.lg, paddingVertical: space.sm, borderRadius: radius.full,
    backgroundColor: colors.white, borderWidth: 1.5, borderColor: colors.creamDeep,
  },
  styleChipActive: { backgroundColor: colors.terracottaPale, borderColor: colors.terracotta },
  styleChipText: { ...type.label, color: colors.stone },
  styleChipTextActive: { color: colors.terracotta },
  photoContainer: { width: '100%', aspectRatio: 0.75, borderRadius: radius.lg, overflow: 'hidden', marginTop: space.md },
  photo: { width: '100%', height: '100%' },
  photoPlaceholder: { flex: 1, backgroundColor: colors.creamDeep, alignItems: 'center', justifyContent: 'center' },
  photoPlaceholderText: { ...type.body, color: colors.stone },
  error: { ...type.bodySm, color: colors.passRed, marginTop: space.md },
  navRow: { flexDirection: 'row', gap: space.md, marginTop: space.xl },
  backBtn: {
    height: 52, paddingHorizontal: space.xl, borderRadius: radius.md,
    borderWidth: 1.5, borderColor: colors.creamDeep, alignItems: 'center', justifyContent: 'center',
  },
  backBtnText: { ...type.bodySemi, color: colors.stone },
  nextBtn: { flex: 1, height: 52, backgroundColor: colors.terracotta, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  btnDisabled: { opacity: 0.6 },
  nextBtnText: { fontFamily: 'PlusJakartaSans_600SemiBold', fontSize: 16, color: colors.white },
  tosRow: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md, marginTop: space.lg },
  checkbox: {
    width: 22, height: 22, borderRadius: 6, borderWidth: 1.5,
    borderColor: colors.creamDeep, backgroundColor: colors.white,
    alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 1,
  },
  checkboxActive: { backgroundColor: colors.terracotta, borderColor: colors.terracotta },
  checkmark: { color: colors.white, fontSize: 13, fontFamily: 'PlusJakartaSans_700Bold' },
  tosText: { ...type.bodySm, color: colors.stone, flex: 1, lineHeight: 20 },
  tosLink: { color: colors.terracotta, fontFamily: 'PlusJakartaSans_600SemiBold' },
})
