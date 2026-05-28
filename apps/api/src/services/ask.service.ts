import { Inject, Injectable, Logger } from "@nestjs/common";

import type { AskCitation, AskExecution, AskResponse, SearchResult } from "../types.js";
import type { AskStreamEvent } from "../types/ask-stream.js";
import { checkGrounding } from "../utils/grounding.js";
import { LlmAnswerService } from "./llm-answer.service.js";
import { LlmRerankService } from "./llm-rerank.service.js";
import { SearchService } from "./search.service.js";

async function* chunkText(text: string, size = 12): AsyncGenerator<string> {
  for (let index = 0; index < text.length; index += size) {
    yield text.slice(index, index + size);
  }
}

@Injectable()
export class AskService {
  private readonly logger = new Logger(AskService.name);

  constructor(
    @Inject(SearchService) private readonly searchService: SearchService,
    @Inject(LlmRerankService) private readonly llmRerankService: LlmRerankService,
    @Inject(LlmAnswerService) private readonly llmAnswerService: LlmAnswerService,
  ) {}

  async ask(query: string): Promise<AskResponse> {
    let final: AskResponse | undefined;
    for await (const event of this.askStream(query)) {
      if (event.event === "done") {
        final = event.data;
      }
      if (event.event === "error") {
        throw new Error(event.data.message);
      }
    }
    if (!final) {
      throw new Error("ask-stream-empty");
    }
    return final;
  }

  async *askStream(query: string): AsyncGenerator<AskStreamEvent> {
    const retrieved = await this.searchService.search(query);
    const citations = this.buildCitations(retrieved);

    yield {
      event: "retrieval",
      data: {
        retrieval: { query, results: retrieved, hitCount: retrieved.length },
        citations,
      },
    };

    const { results, meta: rerank } = await this.llmRerankService.rerank(query, retrieved);

    yield {
      event: "rerank",
      data: { rerank, results },
    };

    const fallbackAnswer = this.buildFallbackAnswer(results);
    let answer = "";
    const execution: AskExecution = {
      llmUsed: false,
      fallbackUsed: true,
      promptChars: query.length + results.map((item) => item.snippet).join("").length,
    };

    const startedAt = Date.now();
    let streamedFromLlm = false;

    try {
      for await (const delta of this.llmAnswerService.generateStream(query, results)) {
        streamedFromLlm = true;
        answer += delta;
        yield { event: "answer", data: { delta } };
      }

      if (streamedFromLlm) {
        answer = answer.trim();
        execution.llmLatencyMs = Date.now() - startedAt;
        execution.llmUsed = true;
        execution.fallbackUsed = false;
      } else {
        answer = fallbackAnswer;
        for await (const delta of chunkText(fallbackAnswer)) {
          yield { event: "answer", data: { delta } };
        }
        execution.fallbackReason = "llm-key-missing";
      }
    } catch (error) {
      execution.llmLatencyMs = Date.now() - startedAt;
      execution.fallbackReason = (error as Error).message;
      this.logger.warn(`LLM 回答失败，已回退 mock：${(error as Error).message}`);
      answer = fallbackAnswer;
      for await (const delta of chunkText(fallbackAnswer)) {
        yield { event: "answer", data: { delta } };
      }
    }

    const evidenceTexts = citations.map((item) => `${item.title} ${item.snippet}`);
    const retrievalTerms = results.flatMap((item) => item.matchedTerms);
    const grounding = checkGrounding(answer, evidenceTexts, retrievalTerms);

    this.logger.log(`ASK_TRACE ${JSON.stringify({ rerank, execution })}`);

    yield {
      event: "done",
      data: {
        query,
        answer,
        citations,
        retrieval: { query, results, hitCount: results.length },
        rerank,
        grounding,
        execution,
      },
    };
  }

  private buildCitations(results: SearchResult[]): AskCitation[] {
    return results.map((result) => ({
      assetId: result.assetId,
      title: result.title,
      snippet: result.snippet,
    }));
  }

  private buildFallbackAnswer(results: SearchResult[]): string {
    if (results.length === 0) {
      return "未检索到相关知识，请尝试更具体的问题。";
    }
    return `根据知识库，${results
      .map((item) => item.snippet)
      .join("；")
      .slice(0, 220)}。`;
  }
}
