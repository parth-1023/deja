import { renderHook, act } from '@testing-library/react-native'
import { useResearch } from '../../hooks/useResearch'

jest.mock('../../lib/insforge', () => ({
  insforge: {
    functions: {
      invoke: jest.fn().mockResolvedValue({
        data: { cards: [{ type: 'BestPrice', title: 'Nike Air Max', subtitle: '$129', url: 'https://nike.com' }] },
      }),
    },
  },
}))

describe('useResearch', () => {
  it('fetches and stores action cards for a screenshot', async () => {
    const { result } = await renderHook(() => useResearch('sc-123'))
    await act(async () => {
      await result.current.fetchCards()
    })
    expect(result.current.cards).toHaveLength(1)
    expect(result.current.cards[0].type).toBe('BestPrice')
    expect(result.current.loading).toBe(false)
  })

  it('sets error when fetch fails', async () => {
    const { insforge } = require('../../lib/insforge')
    insforge.functions.invoke.mockRejectedValueOnce(new Error('timeout'))
    const { result } = await renderHook(() => useResearch('sc-123'))
    await act(async () => {
      await result.current.fetchCards()
    })
    expect(result.current.error).toBe('timeout')
    expect(result.current.cards).toHaveLength(0)
  })
})
