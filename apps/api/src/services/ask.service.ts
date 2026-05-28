import { Inject, Injectable } from '@nestjs/common'

import type { AskResponse } from '../types.js'
import { SearchService } from './search.service.js'

@Injectable()
export class AskService {
  constructor(@Inject(SearchService) private readonly searchService: SearchService) {}

  async ask(query: string): Promise<AskResponse> {
    const results = await this.searchService.search(query)
    const citations = results.map((result) => ({
      assetId: result.assetId,
      title: result.title
    }))

    const answer =
      results.length === 0
        ? '未检索到相关知识，请尝试更具体的问题。'
        : `根据知识库，${results
            .map((item) => item.snippet)
            .join('；')
            .slice(0, 220)}。`

    return {
      query,
      results,
      answer,
      citations
    }
  }
}
