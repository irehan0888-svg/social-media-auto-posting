import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import * as SecureStore from 'expo-secure-store'
import { Platform } from 'react-native'

interface User {
  id: number
  email: string
  full_name: string | null
  is_active: boolean
  is_verified: boolean
  is_superuser: boolean
}

interface AuthState {
  user: User | null
  accessToken: string | null
  loading: boolean
  login: (email: string, password: string) => Promise<void>
  signup: (data: { email: string; full_name: string; password: string }) => Promise<void>
  logout: () => void
  refreshUser: () => Promise<void>
}

const API_URL = 'http://10.0.2.2:8000' // Android emulator localhost

export const useAuth = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      loading: true,

      login: async (email: string, password: string) => {
        const response = await fetch(`${API_URL}/api/v1/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({ username: email, password }),
        })

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.detail || 'Login failed')
        }

        const token = data.access_token
        await SecureStore.setItemAsync('access_token', token)

        // Fetch user
        const userRes = await fetch(`${API_URL}/api/v1/users/me`, {
          headers: { 'Authorization': `Bearer ${token}` },
        })
        const user = await userRes.json()

        set({ user, accessToken: token, loading: false })
      },

      signup: async (data: { email: string; full_name: string; password: string }) => {
        const response = await fetch(`${API_URL}/api/v1/auth/signup`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        })

        if (!response.ok) {
          const error = await response.json()
          throw new Error(error.detail || 'Signup failed')
        }
      },

      logout: async () => {
        await SecureStore.deleteItemAsync('access_token')
        set({ user: null, accessToken: null })
      },

      refreshUser: async () => {
        const token = await SecureStore.getItemAsync('access_token')
        if (!token) {
          set({ user: null, accessToken: null, loading: false })
          return
        }

        try {
          const response = await fetch(`${API_URL}/api/v1/users/me`, {
            headers: { 'Authorization': `Bearer ${token}` },
          })

          if (response.ok) {
            const user = await response.json()
            set({ user, accessToken: token, loading: false })
          } else {
            await SecureStore.deleteItemAsync('access_token')
            set({ user: null, accessToken: null, loading: false })
          }
        } catch {
          set({ user: null, accessToken: null, loading: false })
        }
      },
    }),
    {
      name: 'auth-storage',
      storage: {
        getItem: async (name) => {
          if (Platform.OS === 'web') {
            return localStorage.getItem(name)
          }
          return SecureStore.getItemAsync(name)
        },
        setItem: async (name, value) => {
          if (Platform.OS === 'web') {
            localStorage.setItem(name, value)
          } else {
            await SecureStore.setItemAsync(name, value)
          }
        },
        removeItem: async (name) => {
          if (Platform.OS === 'web') {
            localStorage.removeItem(name)
          } else {
            await SecureStore.deleteItemAsync(name)
          }
        },
      },
      partialize: (state) => ({ user: state.user, accessToken: state.accessToken }),
    }
  )
)