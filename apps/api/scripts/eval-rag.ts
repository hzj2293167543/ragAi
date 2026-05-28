import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { Test } from "@nestjs/testing";

import { AppModule } from "../src/app.module.js";
import { AskService } from "../src/services/ask.service.js";

interface EvalCase {
  query: string;
  expectHit: boolean;
}

const scriptDir = dirname(fileURLToPath(import.meta.url));
const evalPath = join(scriptDir, "../data/eval-qa.json");
const cases = JSON.parse(readFileSync(evalPath, "utf8")) as EvalCase[];

async function main() {
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();

  const app = moduleRef.createNestApplication();
  await app.init();
  const askService = moduleRef.get(AskService);

  let retrievalHits = 0;
  let groundingPass = 0;
  let fallbackCount = 0;

  for (const item of cases) {
    const response = await askService.ask(item.query);
    const hit = response.retrieval.hitCount > 0;
    if (hit === item.expectHit) {
      retrievalHits += 1;
    }
    if (response.grounding.isGrounded) {
      groundingPass += 1;
    }
    if (response.execution.fallbackUsed) {
      fallbackCount += 1;
    }
  }

  const total = cases.length;
  console.log("RAG Eval Summary");
  console.log(`cases: ${total}`);
  console.log(`retrieval_expect_match_rate: ${(retrievalHits / total).toFixed(2)}`);
  console.log(`grounding_pass_rate: ${(groundingPass / total).toFixed(2)}`);
  console.log(`fallback_rate: ${(fallbackCount / total).toFixed(2)}`);

  await app.close();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
