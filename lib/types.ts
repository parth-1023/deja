export type ScreenshotType = 'event' | 'product' | 'place' | 'contact' | 'other'

export type ActionCardType =
  | 'BuyTickets'
  | 'BestPrice'
  | 'AddToCalendar'
  | 'GetDirections'
  | 'SaveContact'
  | 'PlanTrip'

export interface ActionCard {
  type: ActionCardType
  title: string
  subtitle?: string
  url?: string
  price?: string
  date?: string
  venue?: string
  address?: string
  name?: string
  phone?: string
  email?: string
}

export interface AnalyzedScreenshot {
  id: string
  userId: string
  assetId: string
  thumbnailUrl: string
  title: string
  description: string
  type: ScreenshotType
  tags: string[]
  detectedDate: string | null
  planId: string | null
  createdAt: string
}

export interface Plan {
  id: string
  userId: string
  title: string
  emoji: string
  createdAt: string
  screenshots?: AnalyzedScreenshot[]
}

export interface ResearchResult {
  id: string
  screenshotId: string
  cards: ActionCard[]
  createdAt: string
}

export interface GeminiAnalysis {
  title: string
  description: string
  type: ScreenshotType
  tags: string[]
  detectedDate: string | null
}
