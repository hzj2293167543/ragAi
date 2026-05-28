export interface RerankScoreItem {
  assetId: string;
  score: number;
}

type ParsedRow = {
  assetId?: string;
  id?: string;
  index?: number;
  score?: number;
  relevance?: number;
};

export function parseRerankScores(raw: string, assetIds: string[]): Map<string, number> {
  const scores = new Map<string, number>();
  const trimmed = raw
    .trim()
    .replace(/^```(?:json)?/iu, "")
    .replace(/```$/u, "")
    .trim();

  const jsonMatch = trimmed.match(/\[[\s\S]*\]/u);
  if (jsonMatch) {
    try {
      const parsed = JSON.parse(jsonMatch[0]) as ParsedRow[];
      for (const [index, item] of parsed.entries()) {
        const scoreValue = item.score ?? item.relevance;
        if (typeof scoreValue !== "number") {
          continue;
        }

        if (item.assetId && assetIds.includes(item.assetId)) {
          scores.set(item.assetId, clampScore(scoreValue));
          continue;
        }
        if (item.id && assetIds.includes(item.id)) {
          scores.set(item.id, clampScore(scoreValue));
          continue;
        }
        if (typeof item.index === "number") {
          const assetId = assetIds[item.index - 1];
          if (assetId) {
            scores.set(assetId, clampScore(scoreValue));
            continue;
          }
        }

        const assetIdByOrder = assetIds[index];
        if (assetIdByOrder) {
          scores.set(assetIdByOrder, clampScore(scoreValue));
        }
      }
    } catch {
      // fall through
    }
  }

  if (scores.size === 0) {
    for (const assetId of assetIds) {
      const pattern = new RegExp(`${assetId}[^\\d]{0,40}(\\d+(?:\\.\\d+)?)`, "iu");
      const match = trimmed.match(pattern);
      if (match) {
        scores.set(assetId, clampScore(Number(match[1])));
      }
    }
  }

  if (scores.size === 0) {
    for (const line of trimmed.split("\n")) {
      const match = line.match(/(asset-[a-z0-9-]+)\D+(\d+(?:\.\d+)?)/iu);
      if (!match) {
        continue;
      }
      const assetId = match[1];
      const score = Number(match[2]);
      if (assetIds.includes(assetId) && Number.isFinite(score)) {
        scores.set(assetId, clampScore(score));
      }
    }
  }

  return scores;
}

function clampScore(value: number): number {
  if (value < 0) {
    return 0;
  }
  if (value > 10) {
    return 10;
  }
  return Number(value.toFixed(2));
}
