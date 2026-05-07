import React, { createContext, useContext, useEffect, useState } from 'react'
import { Session, User } from '@supabase/supabase-js'
import * as WebBrowser from 'expo-web-browser'
import { makeRedirectUri } from 'expo-auth-session'
import { supabase } from '../lib/supabase'
import { registerPushToken } from '../lib/notifications'
import { Profile } from '../types'

WebBrowser.maybeCompleteAuthSession()

type AuthContextType = {
  session: Session | null
  user: User | null
  profile: Profile | null
  loading: boolean
  signIn: (email: string, password: string) => Promise<string | null>
  signUp: (email: string, password: string) => Promise<string | null>
  signInWithGoogle: () => Promise<string | null>
  signOut: () => Promise<void>
  refreshProfile: () => Promise<void>
  resetPassword: (email: string) => Promise<string | null>
  deleteAccount: () => Promise<string | null>
}

const AuthContext = createContext<AuthContextType | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)

  async function fetchProfile(userId: string) {
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single()
    if (data) {
      setProfile(data)
      registerPushToken(userId).catch(() => {})
    }
  }

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      setUser(session?.user ?? null)
      if (session?.user) fetchProfile(session.user.id).finally(() => setLoading(false))
      else setLoading(false)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
      setUser(session?.user ?? null)
      if (session?.user) fetchProfile(session.user.id)
      else setProfile(null)
    })

    return () => subscription.unsubscribe()
  }, [])

  async function signIn(email: string, password: string): Promise<string | null> {
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    return error?.message ?? null
  }

  async function signUp(email: string, password: string): Promise<string | null> {
    const { error } = await supabase.auth.signUp({ email, password })
    return error?.message ?? null
  }

  async function signInWithGoogle(): Promise<string | null> {
    const redirectTo = makeRedirectUri({ scheme: 'pacto', path: 'auth/callback' })

    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo, skipBrowserRedirect: true },
    })
    if (error || !data.url) return error?.message ?? 'Could not start Google sign-in.'

    const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo)
    if (result.type !== 'success') return null

    const url = result.url

    // PKCE flow (Supabase JS v2 default): code in query string
    const queryParams = new URLSearchParams(url.split('?')[1] ?? '')
    const code = queryParams.get('code')
    if (code) {
      const { error: err } = await supabase.auth.exchangeCodeForSession(code)
      return err?.message ?? null
    }

    // Implicit flow fallback: tokens in URL fragment
    const fragmentParams = new URLSearchParams(url.split('#')[1] ?? '')
    const access_token = fragmentParams.get('access_token')
    const refresh_token = fragmentParams.get('refresh_token')
    if (access_token && refresh_token) {
      const { error: err } = await supabase.auth.setSession({ access_token, refresh_token })
      return err?.message ?? null
    }

    return 'Sign-in failed. Please try again.'
  }

  async function signOut() {
    await supabase.auth.signOut()
  }

  async function resetPassword(email: string): Promise<string | null> {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: 'pacto://auth/reset-password',
    })
    return error?.message ?? null
  }

  async function deleteAccount(): Promise<string | null> {
    const { error } = await supabase.functions.invoke('delete-account')
    if (error) return error.message
    await supabase.auth.signOut()
    return null
  }

  async function refreshProfile() {
    if (user) await fetchProfile(user.id)
  }

  return (
    <AuthContext.Provider value={{ session, user, profile, loading, signIn, signUp, signInWithGoogle, signOut, refreshProfile, resetPassword, deleteAccount }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
