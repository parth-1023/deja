import { Platform } from 'react-native'
import * as FileSystem from 'expo-file-system/legacy'

const SESSION_FILE = FileSystem.documentDirectory ? `${FileSystem.documentDirectory}auth_session.json` : ''
const VERIFIER_FILE = FileSystem.documentDirectory ? `${FileSystem.documentDirectory}pkce_verifier.txt` : ''

export interface SessionData {
  accessToken: string
  user: any
}

export async function saveSession(session: SessionData): Promise<void> {
  if (Platform.OS === 'web') {
    try {
      localStorage.setItem('auth_session', JSON.stringify(session))
    } catch (e) {
      console.error('Failed to save auth session on web', e)
    }
    return
  }

  try {
    await FileSystem.writeAsStringAsync(SESSION_FILE, JSON.stringify(session))
  } catch (e) {
    console.error('Failed to save auth session', e)
  }
}

export async function loadSession(): Promise<SessionData | null> {
  if (Platform.OS === 'web') {
    try {
      const content = localStorage.getItem('auth_session')
      return content ? JSON.parse(content) as SessionData : null
    } catch (e) {
      console.error('Failed to load auth session on web', e)
      return null
    }
  }

  try {
    const info = await FileSystem.getInfoAsync(SESSION_FILE)
    if (info.exists) {
      const content = await FileSystem.readAsStringAsync(SESSION_FILE)
      return JSON.parse(content) as SessionData
    }
  } catch (e) {
    console.error('Failed to load auth session', e)
  }
  return null
}

export async function clearSession(): Promise<void> {
  if (Platform.OS === 'web') {
    try {
      localStorage.removeItem('auth_session')
    } catch (e) {
      console.error('Failed to clear auth session on web', e)
    }
    return
  }

  try {
    const info = await FileSystem.getInfoAsync(SESSION_FILE)
    if (info.exists) {
      await FileSystem.deleteAsync(SESSION_FILE, { idempotent: true })
    }
  } catch (e) {
    // Silently ignore to prevent console spam in race conditions
  }
}

export async function saveCodeVerifier(verifier: string): Promise<void> {
  if (Platform.OS === 'web') {
    try {
      localStorage.setItem('pkce_code_verifier', verifier)
    } catch (e) {
      console.error('Failed to save PKCE verifier on web', e)
    }
    return
  }

  try {
    await FileSystem.writeAsStringAsync(VERIFIER_FILE, verifier)
  } catch (e) {
    console.error('Failed to save PKCE verifier', e)
  }
}

export async function loadCodeVerifier(): Promise<string | null> {
  if (Platform.OS === 'web') {
    try {
      return localStorage.getItem('pkce_code_verifier')
    } catch (e) {
      console.error('Failed to load PKCE verifier on web', e)
      return null
    }
  }

  try {
    const info = await FileSystem.getInfoAsync(VERIFIER_FILE)
    if (info.exists) {
      return await FileSystem.readAsStringAsync(VERIFIER_FILE)
    }
  } catch (e) {
    console.error('Failed to load PKCE verifier', e)
  }
  return null
}

export async function clearCodeVerifier(): Promise<void> {
  if (Platform.OS === 'web') {
    try {
      localStorage.removeItem('pkce_code_verifier')
    } catch (e) {
      console.error('Failed to clear PKCE verifier on web', e)
    }
    return
  }

  try {
    const info = await FileSystem.getInfoAsync(VERIFIER_FILE)
    if (info.exists) {
      await FileSystem.deleteAsync(VERIFIER_FILE, { idempotent: true })
    }
  } catch (e) {
    // Silently ignore to prevent console spam in race conditions
  }
}

