import { Inject, Injectable } from "@nestjs/common";

import type { MatchReason, SearchResult } from "../types.js";
import {
  buildSearchTerms,
  containsTerm,
  normalize,
  stripQuerySuffixes,
} from "../utils/search-query.js";
import { AssetsService } from "./assets.service.js";

const TOP_K = 3;

@Injectable()
export class SearchService {
  constructor(@Inject(AssetsService) private readonly assetsService: AssetsService) {}

  async search(query: string): Promise<SearchResult[]> {
    const terms = buildSearchTerms(query);
    const queryNorm = normalize(query);
    const subjectNorm = stripQuerySuffixes(query);

    if (terms.length === 0 && subjectNorm.length < 2) {
      return [];
    }

    const assets = await this.assetsService.list();
    const scored = assets
      .map((asset) => {
        const title = normalize(asset.title);
        const content = normalize(asset.content);
        const tags = asset.tags.map((tag) => normalize(tag));
        let score = 0;
        const matchReasons = new Set<MatchReason>();
        const matchedTerms = new Set<string>();

        const mark = (reason: MatchReason, term: string, points: number) => {
          score += points;
          matchReasons.add(reason);
          matchedTerms.add(term);
        };

        for (const term of terms) {
          if (containsTerm(title, term)) {
            mark("title", term, 3);
          }
          if (tags.some((tag) => containsTerm(tag, term))) {
            mark("tag", term, 2);
          }
          if (containsTerm(content, term)) {
            mark("content", term, 1);
          }
        }

        if (subjectNorm.length >= 2) {
          if (containsTerm(queryNorm, title) || containsTerm(subjectNorm, title)) {
            mark("title", subjectNorm, 5);
          } else if (containsTerm(title, subjectNorm)) {
            mark("title", subjectNorm, 4);
          }

          for (const tag of tags) {
            if (
              tag.length >= 2 &&
              (containsTerm(queryNorm, tag) || containsTerm(subjectNorm, tag))
            ) {
              mark("tag", tag, 3);
            }
          }
        }

        return {
          asset,
          score,
          matchReasons: [...matchReasons],
          matchedTerms: [...matchedTerms],
        };
      })
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, TOP_K);

    return scored.map((item) => ({
      assetId: item.asset.id,
      title: item.asset.title,
      snippet: item.asset.content.slice(0, 120),
      score: Number(item.score.toFixed(2)),
      matchReasons: item.matchReasons,
      matchedTerms: item.matchedTerms,
    }));
  }
}
