import * as MediaLibrary from 'expo-media-library/legacy'
import { readAsStringAsync, EncodingType } from 'expo-file-system/legacy'

export async function requestPhotoPermission(): Promise<boolean> {
  const { status } = await MediaLibrary.requestPermissionsAsync()
  return status === 'granted'
}

export async function getScreenshotAssets(): Promise<MediaLibrary.Asset[]> {
  const albums = await MediaLibrary.getAlbumsAsync()
  const album = albums.find(a => a.title === 'Screenshots')
  
  const options: any = {
    mediaType: MediaLibrary.MediaType.photo,
    sortBy: MediaLibrary.SortBy.creationTime,
    first: 500,
  }
  
  if (album) {
    options.album = album
  }
  
  const { assets } = await MediaLibrary.getAssetsAsync(options)
  return assets
}

export async function assetToBase64(assetOrUri: MediaLibrary.Asset | string): Promise<string> {
  let fileUri = typeof assetOrUri === 'string' ? assetOrUri : assetOrUri.uri

  if (typeof assetOrUri !== 'string' || assetOrUri.startsWith('ph://') || !assetOrUri.startsWith('file://')) {
    try {
      const assetId = typeof assetOrUri === 'string' 
        ? assetOrUri.replace('ph://', '')
        : assetOrUri.id
      
      const assetInfo = await MediaLibrary.getAssetInfoAsync(assetId)
      if (assetInfo && assetInfo.localUri) {
        fileUri = assetInfo.localUri
      }
    } catch (e) {
      console.warn('Failed to resolve localUri for asset:', assetOrUri, e)
    }
  }
  return readAsStringAsync(fileUri, { encoding: EncodingType.Base64 })
}
