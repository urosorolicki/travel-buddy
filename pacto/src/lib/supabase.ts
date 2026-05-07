import 'react-native-url-polyfill/auto'
import { createClient } from '@supabase/supabase-js'
import * as SecureStore from 'expo-secure-store'

const CHUNK_SIZE = 1800
const CHUNK_COUNT_KEY = (key: string) => `${key}__chunks`

// SecureStore has a 2048-byte limit per key. Split large values into chunks.
const ExpoSecureStoreAdapter = {
  async getItem(key: string): Promise<string | null> {
    const countStr = await SecureStore.getItemAsync(CHUNK_COUNT_KEY(key))
    if (countStr === null) return SecureStore.getItemAsync(key)
    const count = parseInt(countStr, 10)
    const parts: string[] = []
    for (let i = 0; i < count; i++) {
      const chunk = await SecureStore.getItemAsync(`${key}__chunk_${i}`)
      if (chunk === null) return null
      parts.push(chunk)
    }
    return parts.join('')
  },

  async setItem(key: string, value: string): Promise<void> {
    if (value.length <= CHUNK_SIZE) {
      await SecureStore.setItemAsync(key, value)
      return
    }
    const chunks: string[] = []
    for (let i = 0; i < value.length; i += CHUNK_SIZE) {
      chunks.push(value.slice(i, i + CHUNK_SIZE))
    }
    await SecureStore.setItemAsync(CHUNK_COUNT_KEY(key), String(chunks.length))
    await Promise.all(chunks.map((chunk, i) => SecureStore.setItemAsync(`${key}__chunk_${i}`, chunk)))
  },

  async removeItem(key: string): Promise<void> {
    const countStr = await SecureStore.getItemAsync(CHUNK_COUNT_KEY(key))
    if (countStr !== null) {
      const count = parseInt(countStr, 10)
      await Promise.all([
        SecureStore.deleteItemAsync(CHUNK_COUNT_KEY(key)),
        ...Array.from({ length: count }, (_, i) => SecureStore.deleteItemAsync(`${key}__chunk_${i}`)),
      ])
    }
    await SecureStore.deleteItemAsync(key)
  },
}

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL!
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: ExpoSecureStoreAdapter,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
})
