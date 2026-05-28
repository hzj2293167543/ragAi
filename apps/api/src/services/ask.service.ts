import { Inject, Injectable, Logger } from "@nestjs/common";

import type { AskResponse, ChatTraceMeta } from "../types.js";
import { LlmAnswerService } from "./llm-answer.service.js";
import { SearchService } from "./search.service.js";

@Injectable()
export class AskService {
  private readonly logger = new Logger(AskService.name);

  constructor(
    @Inject(SearchService) private readonly searchService: SearchService,
    @Inject(LlmAnswerService) private readonly llmAnswerService: LlmAnswerService,
  ) {}

  async ask(query: string): Promise<AskResponse> {
    const results = await this.searchService.search(query);
    const citations = results.map((result) => ({
      assetId: result.assetId,
      title: result.title,
    }));

    const fallbackAnswer =
      results.length === 0
        ? "未检索到相关知识，请尝试更具体的问题。"
        : `根据知识库，${results
            .map((item) => item.snippet)
            .join("；")
            .slice(0, 220)}。`;

    let answer = fallbackAnswer;
    const traceMeta: ChatTraceMeta = {
      llmUsed: false,
      fallbackUsed: true,
      promptChars: query.length + results.map((item) => item.snippet).join("").length,
    };

    const startedAt = Date.now();
    try {
      const llmAnswer = await this.llmAnswerService.generate(query, results);
      traceMeta.llmLatencyMs = Date.now() - startedAt;
      if (llmAnswer) {
        answer = llmAnswer;
        traceMeta.llmUsed = true;
        traceMeta.fallbackUsed = false;
      } else {
        traceMeta.fallbackReason = "llm-empty-answer";
      }
    } catch (error) {
      traceMeta.llmLatencyMs = Date.now() - startedAt;
      traceMeta.fallbackReason = (error as Error).message;
      this.logger.warn(`LLM 回答失败，已回退 mock：${(error as Error).message}`);
    }

    this.logger.log(`ASK_TRACE ${JSON.stringify(traceMeta)}`);

    return {
      query,
      results,
      answer,
      citations,
      traceMeta,
    };
  }
}
