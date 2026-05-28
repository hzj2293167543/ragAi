import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { Test } from "@nestjs/testing";

import { AppModule } from "../src/app.module.js";
import { SearchService } from "../src/services/search.service.js";
import { macroAverage, precisionAtK, recallAtK } from "../src/utils/retrieval-metrics.js";

interface EvalCase {
  query: string;
  expectedAssetIds: string[];
  expectHit: boolean;
}

const TOP_K = 3;
const scriptDir = dirname(fileURLToPath(import.meta.url));
const evalPath = join(scriptDir, "../data/eval-qa.json");
const cases = JSON.parse(readFileSync(evalPath, "utf8")) as EvalCase[];

async function main() {
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();

  const app = moduleRef.createNestApplication();
  await app.init();
  const searchService = moduleRef.get(SearchService);

  const precisionScores: number[] = [];
  const recallScores: number[] = [];
  let hitExpectationMatches = 0;

  for (const item of cases) {
    const results = await searchService.search(item.query);
    const retrievedIds = results.map((result) => result.assetId);
    const hit = results.length > 0;

    precisionScores.push(precisionAtK(retrievedIds, item.expectedAssetIds, TOP_K));
    recallScores.push(recallAtK(retrievedIds, item.expectedAssetIds, TOP_K));

    if (hit === item.expectHit) {
      hitExpectationMatches += 1;
    }
  }

  const total = cases.length;
  console.log("Retrieval Eval Summary");
  console.log(`cases: ${total}`);
  console.log(`top_k: ${TOP_K}`);
  console.log(`precision@${TOP_K}: ${macroAverage(precisionScores).toFixed(2)}`);
  console.log(`recall@${TOP_K}: ${macroAverage(recallScores).toFixed(2)}`);
  console.log(`hit_expectation_accuracy: ${(hitExpectationMatches / total).toFixed(2)}`);

  await app.close();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
