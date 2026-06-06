export async function requestPhotoPermission(): Promise<boolean> {
  // Always grant permission on web for mock purposes
  return true
}

export interface WebMediaAsset {
  id: string
  uri: string
}

export async function getScreenshotAssets(): Promise<WebMediaAsset[]> {
  // Return an empty array on web since there is no local camera roll/media library
  return []
}

export async function assetToBase64(uri: string): Promise<string> {
  return ''
}
