import { Platform } from 'react-native'

if (Platform.OS !== 'web') {
  // Polyfill global.crypto
  if (!global.crypto) {
    (global as any).crypto = {}
  }

  // Use lazy require to avoid importing expo-crypto on web where it might fail or is not needed
  const ExpoCrypto = require('expo-crypto')

  if (!global.crypto.getRandomValues) {
    global.crypto.getRandomValues = (array: any) => {
      return ExpoCrypto.getRandomValues(array)
    }
  }

  if (!global.crypto.subtle) {
    global.crypto.subtle = {
      digest: async (algorithm: string | { name: string }, data: ArrayBuffer) => {
        let algo: any
        if (typeof algorithm === 'string') {
          algo = algorithm
        } else if (algorithm && algorithm.name) {
          algo = algorithm.name
        }

        // expo-crypto digest method accepts typed array data and returns ArrayBuffer
        // Map algorithms standard string format
        return ExpoCrypto.digest(algo, data)
      }
    } as any
  }

  // Polyfill TextEncoder if not present
  if (typeof global.TextEncoder === 'undefined') {
    (global as any).TextEncoder = class TextEncoder {
      encode(str: string) {
        const arr = new Uint8Array(str.length)
        for (let i = 0; i < str.length; i++) {
          arr[i] = str.charCodeAt(i) & 0xff
        }
        return arr
      }
    }
  }
}
