import { renderHook, act } from '@testing-library/react-native'
import { useSearch } from '../../hooks/useSearch'

jest.mock('../../lib/insforge', () => ({
  insforge: {
    database: {
      from: jest.fn(() => ({
        select: jest.fn(() => Promise.resolve({ data: [] })),
      })),
    },
    functions: {
      invoke: jest.fn()
        .mockResolvedValueOnce({ data: { id: 'sc1', title: 'Bag' } }) // analyze
        .mockResolvedValueOnce({ data: { screenshots: [{ id: 'sc1', title: 'Bag', thumbnailUrl: 'http://x.jpg', type: 'product' }] } }), // search
    },
  },
}))

jest.mock('../../lib/screenshots', () => ({
  requestPhotoPermission: jest.fn().mockResolvedValue(true),
  getScreenshotAssets: jest.fn().mockResolvedValue([{ id: 'a1', uri: 'file://a1.png' }]),
  assetToBase64: jest.fn().mockResolvedValue('base64data'),
}))

describe('useSearch', () => {
  it('returns results after search', async () => {
    // RNTL v14 renderHook returns a Promise, must be awaited
    const { result } = await renderHook(() => useSearch())
    await act(async () => {
      await result.current.search('bag')
    })
    expect(result.current.results).toHaveLength(1)
    expect(result.current.results[0].title).toBe('Bag')
    expect(result.current.loading).toBe(false)
  })
})
