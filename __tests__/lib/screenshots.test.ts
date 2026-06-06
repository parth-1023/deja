import { getScreenshotAssets, assetToBase64 } from '../../lib/screenshots'
import * as MediaLibrary from 'expo-media-library'
import * as FileSystem from 'expo-file-system'

jest.mock('expo-file-system', () => ({
  readAsStringAsync: jest.fn(() => Promise.resolve('base64string')),
  EncodingType: { Base64: 'base64' },
}))

describe('getScreenshotAssets', () => {
  it('returns assets from the Screenshots album', async () => {
    const mockAssets = [{ id: 'a1', uri: 'file://a1.png' }]
    ;(MediaLibrary.getAlbumsAsync as jest.Mock).mockResolvedValue([
      { id: 'album1', title: 'Screenshots' }
    ])
    ;(MediaLibrary.getAssetsAsync as jest.Mock).mockResolvedValue({ assets: mockAssets })

    const result = await getScreenshotAssets()
    expect(result).toEqual(mockAssets)
    expect(MediaLibrary.getAssetsAsync).toHaveBeenCalledWith(
      expect.objectContaining({ album: { id: 'album1', title: 'Screenshots' } })
    )
  })

  it('falls back to general library when Screenshots album is missing', async () => {
    const mockAssets = [{ id: 'a1', uri: 'file://a1.png' }]
    ;(MediaLibrary.getAlbumsAsync as jest.Mock).mockResolvedValue([])
    ;(MediaLibrary.getAssetsAsync as jest.Mock).mockResolvedValue({ assets: mockAssets })

    const result = await getScreenshotAssets()
    expect(result).toEqual(mockAssets)
    expect(MediaLibrary.getAssetsAsync).toHaveBeenCalledWith(
      expect.not.objectContaining({ album: expect.anything() })
    )
  })
})

describe('assetToBase64', () => {
  it('reads file as base64 string', async () => {
    ;(FileSystem.readAsStringAsync as jest.Mock).mockResolvedValue('abc123')
    expect(await assetToBase64('file://test.png')).toBe('abc123')
  })
})
