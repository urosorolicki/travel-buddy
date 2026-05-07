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
  onNavigateToRegister: () => void
  onNavigateToForgot: () => void
}

export function LoginScreen({ onNavigateToRegister, onNavigateToForgot }: Props) {
  const { signIn, signInWithGoogle } = useAuth()
  const insets = useSafeAreaInsets()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)

  async function handleLogin() {
    if (!email || !password) { setError('Enter your email and password.'); return }
    setError(null)
    setLoading(true)
    const err = await signIn(email.trim().toLowerCase(), password)
    setLoading(false)
    if (err) setError(err)
  }

  async function handleGoogle() {
    setGoogleLoading(true)
    const err = await signInWithGoogle()
    setGoogleLoading(false)
    if (err) setError(err)
  }

  return (
    <KeyboardAvoidingView
      style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={styles.inner}>
        <Text style={styles.wordmark}>pacto.</Text>
        <Text style={styles.tagline}>Solo trip. Not alone.</Text>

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

          {error && <Text style={styles.error}>{error}</Text>}

          <TouchableOpacity
            style={[styles.btn, loading && styles.btnDisabled]}
            onPress={handleLogin}
            activeOpacity={0.85}
            disabled={loading}
          >
            {loading
              ? <ActivityIndicator color={colors.white} />
              : <Text style={styles.btnText}>Sign in</Text>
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

          <TouchableOpacity onPress={onNavigateToForgot} activeOpacity={0.7} style={styles.link}>
            <Text style={styles.linkText}>Forgot password? <Text style={styles.linkBold}>Reset it</Text></Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={onNavigateToRegister} activeOpacity={0.7} style={styles.link}>
            <Text style={styles.linkText}>No account? <Text style={styles.linkBold}>Create one</Text></Text>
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
})
