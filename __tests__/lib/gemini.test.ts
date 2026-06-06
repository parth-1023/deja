import { analyzeScreenshot, embedText } from '../../lib/gemini'

jest.mock('@google/generative-ai', () => ({
  GoogleGenerativeAI: jest.fn().mockImplementation(() => ({
    getGenerativeModel: jest.fn().mockReturnValue({
      generateContent: jest.fn().mockResolvedValue({
        response: {
          text: () => JSON.stringify({
            title: 'Nike Sneakers',
            description: 'Screenshot of Nike shoes on sale',
            type: 'product',
            tags: ['shoes', 'nike'],
            detectedDate: null,
          }),
        },
      }),
      embedContent: jest.fn().mockResolvedValue({
        embedding: { values: new Array(768).fill(0.1) },
      }),
    }),
  })),
}))

describe('analyzeScreenshot', () => {
  it('returns a parsed GeminiAnalysis object', async () => {
    const result = await analyzeScreenshot('base64data')
    expect(result.title).toBe('Nike Sneakers')
    expect(result.type).toBe('product')
    expect(result.tags).toContain('shoes')
    expect(result.detectedDate).toBeNull()
  })
})

describe('embedText', () => {
  it('returns a 768-element number array', async () => {
    const result = await embedText('some text')
    expect(result).toHaveLength(768)
    expect(typeof result[0]).toBe('number')
  })
})
