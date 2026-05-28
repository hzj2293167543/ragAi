# Design: rag-core-bonus

## AskResponse V2
- `query`, `answer`, `citations`
- `retrieval`: `{ query, results, hitCount }`，`results` 含 `matchReasons`
- `grounding`: `{ isGrounded, warnings, supportedPhrases?, missingPhrases? }`
- `execution`: `{ llmUsed, fallbackUsed, fallbackReason?, llmLatencyMs?, promptChars? }`

## Grounding
- 从 answer 提取关键短语（宽松规则），检查是否出现在 citation/retrieval snippet 中。
- 不硬拒答，仅输出 warnings。

## Frontend Trace
- Step1 Query → Step2 Retrieval → Step3 Generation/Fallback → Step4 Grounding

## Eval
- `apps/api/data/eval-qa.json` 固定问答集
- `apps/api/scripts/eval-rag.ts` 输出三项指标
