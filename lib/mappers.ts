import { AnalyzedScreenshot } from './types'

export function mapScreenshot(row: any): AnalyzedScreenshot {
  return {
    id: row.id,
    userId: row.user_id,
    assetId: row.asset_id,
    thumbnailUrl: row.thumbnail_url,
    title: row.title,
    description: row.description,
    type: row.type,
    tags: row.tags ?? [],
    detectedDate: row.detected_date,
    planId: row.plan_id,
    createdAt: row.created_at,
  }
}
