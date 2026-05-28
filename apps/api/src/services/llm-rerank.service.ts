import { StringOutputParser } from "@langchain/core/output_parsers";
import { ChatPromptTemplate } from "@langchain/core/prompts";
import { ChatOpenAI } from "@langchain/openai";
import { Injectable, Logger } from "@nestjs/common";

import type { AskRerank, SearchResult } from "../types.js";
import { asPipeInput } from "../utils/langchain-typing.js";
import { parseRerankScores } from "../utils/rerank-parse.js";

export interface RerankChainInput {
  query: string;
  candidates: string;
}

export interface RerankChain {
  invoke(input: RerankChainInput): Promise<string>;
}

function normalizeBaseUrl(url?: string): string | undefined {
  if (!url) {
    return undefined;
  }
  return url.replace(/\/chat\/completions\/?$/u, "");
}

function createDefaultChain(): RerankChain {
  const baseURL = normalizeBaseUrl(process.env.LLM_BASE_URL ?? process.env.LLM_CHAT_URL);
  const prompt = ChatPromptTemplate.fromMessages([
    [
      "system",
      '你是检索重排助手。根据用户问题，为每条候选知识评估相关性得分(0-10，可为小数)。只输出 JSON 数组，不要 markdown，不要解释。格式：[{{"assetId":"id","score":8.5}}]',
    ],
    ["human", "用户问题：{query}\n\n候选知识：\n{candidates}"],
  ]);

  const model = new ChatOpenAI({
    model: process.env.LLM_MODEL ?? "glm-4-flash",
    apiKey: process.env.LLM_API_KEY,
    configuration: { baseURL },
    timeout: Number(process.env.LLM_TIMEOUT_MS ?? 10000),
  });
  const parser = new StringOutputParser();
  const modelRunnable = asPipeInput<Parameters<typeof prompt.pipe>[0]>(model);
  return prompt.pipe(modelRunnable).pipe(parser);
}

function buildCandidatesBlock(results: SearchResult[]): string {
  return results
    .map(
      (item, index) =>
        `[${index + 1}] assetId=${item.assetId}\ntitle=${item.title}\nretrievalScore=${item.score}\nsnippet=${item.snippet}`,
    )
    .join("\n\n");
}

@Injectable()
export class LlmRerankService {
  private readonly logger = new Logger(LlmRerankService.name);
  private readonly chain: RerankChain;

  constructor(chain?: RerankChain) {
    this.chain = chain ?? createDefaultChain();
  }

  async rerank(
    query: string,
    results: SearchResult[],
  ): Promise<{ results: SearchResult[]; meta: AskRerank }> {
    if (results.length === 0) {
      return {
        results,
        meta: { used: false, fallbackUsed: false },
      };
    }

    if (!process.env.LLM_API_KEY) {
      return {
        results: this.fallbackRerank(results),
        meta: { used: false, fallbackUsed: true, fallbackReason: "llm-key-missing" },
      };
    }

    const startedAt = Date.now();
    try {
      const raw = await this.chain.invoke({
        query,
        candidates: buildCandidatesBlock(results),
      });
      const scoreMap = parseRerankScores(
        raw,
        results.map((item) => item.assetId),
      );
      if (scoreMap.size === 0) {
        this.logger.warn(`LLM 重排结果无法解析，原始输出：${raw.slice(0, 500)}`);
        throw new Error("rerank-parse-empty");
      }

      const reranked = [...results]
        .map((item) => ({
          ...item,
          rerankScore: scoreMap.get(item.assetId) ?? item.score,
        }))
        .sort((a, b) => (b.rerankScore ?? 0) - (a.rerankScore ?? 0));

      return {
        results: reranked,
        meta: {
          used: true,
          fallbackUsed: false,
          latencyMs: Date.now() - startedAt,
        },
      };
    } catch (error) {
      this.logger.warn(`LLM 重排失败，保留检索顺序：${(error as Error).message}`);
      return {
        results: this.fallbackRerank(results),
        meta: {
          used: false,
          fallbackUsed: true,
          fallbackReason: (error as Error).message,
          latencyMs: Date.now() - startedAt,
        },
      };
    }
  }

  private fallbackRerank(results: SearchResult[]): SearchResult[] {
    return results.map((item) => ({
      ...item,
      rerankScore: item.score,
    }));
  }
}
