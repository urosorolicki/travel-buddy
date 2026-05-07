import React, { useState } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { colors, type, space, radius } from '../../theme'
import { useAuth } from '../../state/AuthContext'

type Props = {
  onNavigateToLogin: () => void
}

export function RegisterScreen({ onNavigateToLogin }: Props) {
  const { signUp, signInWithGoogle } = useAuth()
  const insets = useSafeAreaInsets()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [done, setDone] = useState(false)

  async function handleRegister() {
    if (!email || !password) { setError('Enter your email and password.'); return }
    if (password.length < 6) { setError('Password must be at least 6 characters.'); return }
    if (password !== confirm) { setError('Passwords do not match.'); return }
    setError(null)
    setLoading(true)
    const err = await signUp(email.trim().toLowerCase(), password)
    setLoading(false)
    if (err) setError(err)
    else setDone(true)
  }

  async function handleGoogle() {
    setGoogleLoading(true)
    const err = await signInWithGoogle()
    setGoogleLoading(false)
    if (err) setError(err)
  }

  if (done) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <View style={styles.inner}>
          <Text style={styles.wordmark}>pacto.</Text>
          <Text style={styles.confirmedTitle}>Check your email.</Text>
          <Text style={styles.confirmedBody}>
            We sent a confirmation link to {email}. Open it to activate your account, then sign in.
          </Text>
          <TouchableOpacity style={styles.btn} onPress={onNavigateToLogin} activeOpacity={0.85}>
            <Text style={styles.btnText}>Back to sign in</Text>
          </TouchableOpacity>
        </View>
      </View>
    )
  }

  return (
    <KeyboardAvoidingView
      style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={styles.inner}>
        <Text style={styles.wordmark}>pacto.</Text>
        <Text style={styles.tagline}>Create your account.</Text>

        <View style={styles.form}>
          <TextInput
            style={styles.input}
            placeholder="Email"
            placeholderTextColor={colors.stoneSoft}
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            autoCorrect={false}
          />
          <TextInput
            style={styles.input}
            placeholder="Password"
            placeholderTextColor={colors.stoneSoft}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />
          <TextInput
            style={styles.input}
            placeholder="Confirm password"
            placeholderTextColor={colors.stoneSoft}
            value={confirm}
            onChangeText={setConfirm}
            secureTextEntry
          />

          {error && <Text style={styles.error}>{error}</Text>}

          <TouchableOpacity
            style={[styles.btn, loading && styles.btnDisabled]}
            onPress={handleRegister}
            activeOpacity={0.85}
            disabled={loading}
          >
            {loading
              ? <ActivityIndicator color={colors.white} />
              : <Text style={styles.btnText}>Create account</Text>
            }
          </TouchableOpacity>

          <View style={styles.dividerRow}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>or</Text>
            <View style={styles.dividerLine} />
          </View>

          <TouchableOpacity
            style={[styles.googleBtn, googleLoading && styles.btnDisabled]}
            onPress={handleGoogle}
            activeOpacity={0.85}
            disabled={googleLoading}
          >
            {googleLoading ? (
              <ActivityIndicator color={colors.ink} />
            ) : (
              <>
                <Text style={styles.googleG}>G</Text>
                <Text style={styles.googleText}>Continue with Google</Text>
              </>
            )}
          </TouchableOpacity>

          <TouchableOpacity onPress={onNavigateToLogin} activeOpacity={0.7} style={styles.link}>
            <Text style={styles.linkText}>Already have an account? <Text style={styles.linkBold}>Sign in</Text></Text>
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.cream,
  },
  inner: {
    flex: 1,
    paddingHorizontal: space.xl,
    justifyContent: 'center',
  },
  wordmark: {
    fontFamily: 'Fraunces_700Bold_Italic',
    fontSize: 48,
    letterSpacing: -1.5,
    color: colors.ink,
    marginBottom: space.sm,
  },
  tagline: {
    ...type.bodyLg,
    color: colors.stone,
    marginBottom: space.xxxl,
  },
  form: {
    gap: space.md,
  },
  input: {
    height: 52,
    backgroundColor: colors.white,
    borderRadius: radius.md,
    paddingHorizontal: space.lg,
    ...type.body,
    color: colors.ink,
    borderWidth: 1,
    borderColor: colors.creamDeep,
  },
  error: {
    ...type.bodySm,
    color: colors.passRed,
    paddingHorizontal: space.xs,
  },
  btn: {
    height: 52,
    backgroundColor: colors.terracotta,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: space.sm,
  },
  btnDisabled: {
    opacity: 0.6,
  },
  btnText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 16,
    color: colors.white,
  },
  link: {
    alignItems: 'center',
    paddingVertical: space.sm,
  },
  linkText: {
    ...type.body,
    color: colors.stone,
  },
  linkBold: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: colors.terracotta,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    marginVertical: space.xs,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.creamDeep,
  },
  dividerText: {
    ...type.caption,
    color: colors.stoneSoft,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  googleBtn: {
    height: 52,
    backgroundColor: colors.white,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.creamDeep,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
  },
  googleG: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 18,
    color: '#4285F4',
    lineHeight: 22,
  },
  googleText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 15,
    color: colors.ink,
  },
  confirmedTitle: {
    ...type.display,
    color: colors.ink,
    marginBottom: space.md,
  },
  confirmedBody: {
    ...type.bodyLg,
    color: colors.stone,
    lineHeight: 26,
    marginBottom: space.xxxl,
  },
})
