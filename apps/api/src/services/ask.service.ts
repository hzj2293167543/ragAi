import { Inject, Injectable, Logger } from "@nestjs/common";

import type { AskExecution, AskResponse } from "../types.js";
import { checkGrounding } from "../utils/grounding.js";
import { LlmAnswerService } from "./llm-answer.service.js";
import { LlmRerankService } from "./llm-rerank.service.js";
import { SearchService } from "./search.service.js";

@Injectable()
export class AskService {
  private readonly logger = new Logger(AskService.name);

  constructor(
    @Inject(SearchService) private readonly searchService: SearchService,
    @Inject(LlmRerankService) private readonly llmRerankService: LlmRerankService,
    @Inject(LlmAnswerService) private readonly llmAnswerService: LlmAnswerService,
  ) {}

  async ask(query: string): Promise<AskResponse> {
    const retrieved = await this.searchService.search(query);
    const { results, meta: rerank } = await this.llmRerankService.rerank(query, retrieved);

    const citations = results.map((result) => ({
      assetId: result.assetId,
      title: result.title,
      snippet: result.snippet,
    }));

    const fallbackAnswer =
      results.length === 0
        ? "未检索到相关知识，请尝试更具体的问题。"
        : `根据知识库，${results
            .map((item) => item.snippet)
            .join("；")
            .slice(0, 220)}。`;

    let answer = fallbackAnswer;
    const execution: AskExecution = {
      llmUsed: false,
      fallbackUsed: true,
      promptChars: query.length + results.map((item) => item.snippet).join("").length,
    };

    const startedAt = Date.now();
    try {
      const llmAnswer = await this.llmAnswerService.generate(query, results);
      execution.llmLatencyMs = Date.now() - startedAt;
      if (llmAnswer) {
        answer = llmAnswer;
        execution.llmUsed = true;
        execution.fallbackUsed = false;
      } else {
        execution.fallbackReason = "llm-empty-answer";
      }
    } catch (error) {
      execution.llmLatencyMs = Date.now() - startedAt;
      execution.fallbackReason = (error as Error).message;
      this.logger.warn(`LLM 回答失败，已回退 mock：${(error as Error).message}`);
    }

    const evidenceTexts = citations.map((item) => `${item.title} ${item.snippet}`);
    const retrievalTerms = results.flatMap((item) => item.matchedTerms);
    const grounding = checkGrounding(answer, evidenceTexts, retrievalTerms);

    this.logger.log(`ASK_TRACE ${JSON.stringify({ rerank, execution })}`);

    return {
      query,
      answer,
      citations,
      retrieval: {
        query,
        results,
        hitCount: results.length,
      },
      rerank,
      grounding,
      execution,
    };
  }
}
