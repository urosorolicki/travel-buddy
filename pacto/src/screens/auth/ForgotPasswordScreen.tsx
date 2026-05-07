import React, { useState } from 'react'
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform, ActivityIndicator,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { colors, type, space, radius } from '../../theme'
import { useAuth } from '../../state/AuthContext'

type Props = {
  onBack: () => void
}

export function ForgotPasswordScreen({ onBack }: Props) {
  const { resetPassword } = useAuth()
  const insets = useSafeAreaInsets()
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleReset() {
    if (!email.trim()) { setError('Enter your email address.'); return }
    setError(null)
    setLoading(true)
    const err = await resetPassword(email.trim().toLowerCase())
    setLoading(false)
    if (err) setError(err)
    else setSent(true)
  }

  return (
    <KeyboardAvoidingView
      style={[s.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={s.inner}>
        <TouchableOpacity onPress={onBack} style={s.back} activeOpacity={0.7}>
          <Text style={s.backText}>← Back</Text>
        </TouchableOpacity>

        <Text style={s.title}>Reset{'\n'}password.</Text>

        {sent ? (
          <View style={s.sentBox}>
            <Text style={s.sentTitle}>Check your email.</Text>
            <Text style={s.sentBody}>
              We sent a reset link to <Text style={s.sentEmail}>{email}</Text>. Open it to set a new password.
            </Text>
            <TouchableOpacity style={s.btn} onPress={onBack} activeOpacity={0.85}>
              <Text style={s.btnText}>Back to sign in</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={s.form}>
            <Text style={s.label}>Your email address</Text>
            <TextInput
              style={s.input}
              placeholder="you@example.com"
              placeholderTextColor={colors.stoneSoft}
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              autoCorrect={false}
              autoFocus
            />
            {error && <Text style={s.error}>{error}</Text>}
            <TouchableOpacity
              style={[s.btn, loading && s.btnDisabled]}
              onPress={handleReset}
              activeOpacity={0.85}
              disabled={loading}
            >
              {loading
                ? <ActivityIndicator color={colors.white} />
                : <Text style={s.btnText}>Send reset link</Text>
              }
            </TouchableOpacity>
          </View>
        )}
      </View>
    </KeyboardAvoidingView>
  )
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.cream },
  inner: { flex: 1, paddingHorizontal: space.xl, justifyContent: 'center' },
  back: { position: 'absolute', top: space.xl, left: space.xl },
  backText: { ...type.bodySemi, color: colors.stone },
  title: {
    fontFamily: 'Fraunces_700Bold_Italic', fontSize: 48,
    letterSpacing: -1.5, color: colors.ink, marginBottom: space.xxxl, lineHeight: 52,
  },
  form: { gap: space.md },
  label: { ...type.label, color: colors.stone, textTransform: 'uppercase', letterSpacing: 0.8 },
  input: {
    height: 52, backgroundColor: colors.white, borderRadius: radius.md,
    paddingHorizontal: space.lg, ...type.body, color: colors.ink,
    borderWidth: 1, borderColor: colors.creamDeep,
  },
  error: { ...type.bodySm, color: colors.passRed, paddingHorizontal: space.xs },
  btn: {
    height: 52, backgroundColor: colors.terracotta, borderRadius: radius.md,
    alignItems: 'center', justifyContent: 'center', marginTop: space.sm,
  },
  btnDisabled: { opacity: 0.6 },
  btnText: { fontFamily: 'PlusJakartaSans_600SemiBold', fontSize: 16, color: colors.white },
  sentBox: { gap: space.lg },
  sentTitle: {
    fontFamily: 'Fraunces_700Bold_Italic', fontSize: 28,
    letterSpacing: -0.8, color: colors.ink,
  },
  sentBody: { ...type.body, color: colors.stone, lineHeight: 24 },
  sentEmail: { fontFamily: 'PlusJakartaSans_600SemiBold', color: colors.ink },
})
