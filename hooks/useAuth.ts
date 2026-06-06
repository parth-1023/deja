import { useEffect, useState, useSyncExternalStore } from 'react'
import { Platform } from 'react-native'
import { useRouter } from 'expo-router'
import * as Linking from 'expo-linking'
import { insforge } from '../lib/insforge'
import {
  saveSession,
  loadSession,
  clearSession,
  saveCodeVerifier,
  loadCodeVerifier,
  clearCodeVerifier,
} from '../lib/auth-storage'

const processedCodes = new Set<string>()

// Module-level shared state so every useAuth() call reads/writes the same data.
let sharedSession: any = null
let sharedLoading = true
const listeners = new Set<() => void>()

function notify() {
  for (const l of listeners) l()
}

function setSharedSession(next: any) {
  sharedSession = next
  notify()
}

function setSharedLoading(next: boolean) {
  sharedLoading = next
  notify()
}

let initStarted = false

export function useAuth() {
  const session = useSyncExternalStore(
    (cb) => { listeners.add(cb); return () => { listeners.delete(cb) } },
    () => sharedSession,
    () => sharedSession,
  )
  const loading = useSyncExternalStore(
    (cb) => { listeners.add(cb); return () => { listeners.delete(cb) } },
    () => sharedLoading,
    () => sharedLoading,
  )
  const router = useRouter()

  useEffect(() => {
    if (initStarted) return
    initStarted = true

    const initAuth = async () => {
      try {
        await insforge.auth.getCurrentUser()
        const activeSession = (insforge as any).tokenManager?.getSession()

        if (activeSession) {
          await saveSession(activeSession)
          setSharedSession(activeSession)
          insforge.setAccessToken(activeSession.accessToken)
        } else {
          const persisted = await loadSession()
          if (persisted) {
            setSharedSession(persisted)
            insforge.setAccessToken(persisted.accessToken)
            const manager = (insforge as any).tokenManager
            if (manager) {
              manager.saveSession({
                accessToken: persisted.accessToken,
                user: persisted.user,
              })
            }
          }
        }
      } catch (e) {
        console.error('Failed to initialize auth state', e)
      } finally {
        setSharedLoading(false)
      }
    }

    initAuth()

    const handleDeepLink = async (event: { url: string }) => {
      if (Platform.OS === 'web') return
      try {
        const parsed = Linking.parse(event.url)
        const code = parsed.queryParams?.insforge_code as string | undefined
        if (code) {
          if (processedCodes.has(code)) return
          processedCodes.add(code)
          setSharedLoading(true)
          const verifier = await loadCodeVerifier()
          if (!verifier) return
          await clearCodeVerifier()

          const { data, error } = await insforge.auth.exchangeOAuthCode(code, verifier)
          if (error) {
            console.error('OAuth exchange error', error)
          } else if (data?.accessToken && data?.user) {
            const sessionData = { accessToken: data.accessToken, user: data.user }
            await saveSession(sessionData)
            setSharedSession(sessionData)
            insforge.setAccessToken(data.accessToken)
          }
        }
      } catch (e) {
        console.error('Error handling deep link callback', e)
      } finally {
        setSharedLoading(false)
      }
    }

    const subscription = Linking.addEventListener('url', handleDeepLink)
    if (Platform.OS !== 'web') {
      Linking.getInitialURL().then((url) => { if (url) handleDeepLink({ url }) })
    }
    return () => { subscription.remove() }
  }, [])

  const signInWithGoogle = async () => {
    try {
      const redirectUrl = Linking.createURL('/')
      console.log('[signIn] redirectUrl:', redirectUrl)
      const { data, error } = await insforge.auth.signInWithOAuth('google', {
        redirectTo: redirectUrl,
        skipBrowserRedirect: true,
      })
      if (error) {
        console.error('Google Sign In initialization failed', error)
        return
      }
      if (data?.codeVerifier) await saveCodeVerifier(data.codeVerifier)
      if (data?.url) await Linking.openURL(data.url)
    } catch (e) {
      console.error('Google Sign In failed', e)
    }
  }

  const signOut = async () => {
    try {
      setSharedLoading(true)
      await insforge.auth.signOut()
    } catch (e) {
      console.error('Error signing out of InsForge backend', e)
    } finally {
      await clearSession()
      insforge.setAccessToken(null)
      setSharedSession(null)
      setSharedLoading(false)
      router.replace('/(auth)/login')
    }
  }

  return { session, loading, signInWithGoogle, signOut }
}
