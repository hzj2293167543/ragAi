import { Inject, Injectable } from '@nestjs/common'

import type { SearchResult } from '../types.js'
import { AssetsService } from './assets.service.js'

function normalize(value: string): string {
  return value.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ')
}

function tokenize(value: string): string[] {
  return normalize(value).split(/\s+/).map((token) => token.trim()).filter(Boolean)
}

@Injectable()
export class SearchService {
  constructor(@Inject(AssetsService) private readonly assetsService: AssetsService) {}

  async search(query: string): Promise<SearchResult[]> {
    const terms = tokenize(query)
    if (terms.length === 0) {
      return []
    }

    const assets = await this.assetsService.list()
    const scored = assets
      .map((asset) => {
        const title = normalize(asset.title)
        const content = normalize(asset.content)
        const tags = normalize(asset.tags.join(' '))
        let score = 0

        for (const term of terms) {
          if (title.includes(term)) score += 3
          if (content.includes(term)) score += 1
          if (tags.includes(term)) score += 2
        }

        return {
          asset,
          score
        }
      })
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)

    return scored.map((item) => ({
      assetId: item.asset.id,
      title: item.asset.title,
      snippet: item.asset.content.slice(0, 120),
      score: Number(item.score.toFixed(2))
    }))
  }
}
