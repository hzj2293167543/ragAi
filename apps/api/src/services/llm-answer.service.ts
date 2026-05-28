import { StringOutputParser } from "@langchain/core/output_parsers";
import { ChatPromptTemplate } from "@langchain/core/prompts";
import { ChatOpenAI } from "@langchain/openai";
import { Injectable, Logger } from "@nestjs/common";

import type { SearchResult } from "../types.js";
import { asPipeInput } from "../utils/langchain-typing.js";

export interface LlmChainInput {
  query: string;
  context: string;
}

export interface LlmChain {
  invoke(input: LlmChainInput): Promise<string>;
  stream(input: LlmChainInput): AsyncGenerator<string>;
}

function normalizeBaseUrl(url?: string): string | undefined {
  if (!url) {
    return undefined;
  }
  return url.replace(/\/chat\/completions\/?$/u, "");
}

function createDefaultChain(): LlmChain {
  const baseURL = normalizeBaseUrl(process.env.LLM_BASE_URL ?? process.env.LLM_CHAT_URL);
  const prompt = ChatPromptTemplate.fromMessages([
    ["system", "你是企业知识库问答助手。请只基于检索结果回答，不要编造检索结果中不存在的信息。"],
    ["human", "用户问题：{query}\n\n检索结果：\n{context}"],
  ]);

  const model = new ChatOpenAI({
    model: process.env.LLM_MODEL ?? "glm-4-flash",
    apiKey: process.env.LLM_API_KEY,
    configuration: {
      baseURL,
    },
    timeout: Number(process.env.LLM_TIMEOUT_MS ?? 10000),
  });
  const parser = new StringOutputParser();
  const modelRunnable = asPipeInput<Parameters<typeof prompt.pipe>[0]>(model);
  const chain = prompt.pipe(modelRunnable).pipe(parser);
  return {
    invoke: (input) => chain.invoke(input),
    stream: async function* (input) {
      const stream = await chain.stream(input);
      for await (const chunk of stream) {
        if (typeof chunk === "string" && chunk.length > 0) {
          yield chunk;
        }
      }
    },
  };
}

@Injectable()
export class LlmAnswerService {
  private readonly logger = new Logger(LlmAnswerService.name);
  private readonly chain: LlmChain;

  constructor(chain?: LlmChain) {
    this.chain = chain ?? createDefaultChain();
    const model = process.env.LLM_MODEL ?? "glm-4-flash";
    const baseURL = normalizeBaseUrl(process.env.LLM_BASE_URL ?? process.env.LLM_CHAT_URL);
    const hasApiKey = Boolean(process.env.LLM_API_KEY);

    this.logger.log(
      `LLM_CONFIG model=${model} baseURL=${baseURL ?? "undefined"} apiKeyConfigured=${hasApiKey}`,
    );
    if (!hasApiKey) {
      this.logger.warn("LLM_API_KEY 未配置，当前将默认使用 mock 回退。");
    }
  }

  async generate(query: string, results: SearchResult[]): Promise<string> {
    if (!process.env.LLM_API_KEY) {
      this.logger.warn("未配置 LLM_API_KEY，跳过真实 LLM 调用并回退 mock。");
      return "";
    }

    const context = results
      .map((item, index) => {
        const rankScore = item.rerankScore ?? item.score;
        return `[${index + 1}] ${item.title} (rerank: ${rankScore}, retrieval: ${item.score})\n${item.snippet}`;
      })
      .join("\n\n");

    try {
      const text = await this.chain.invoke({
        query,
        context: context || "（无命中知识）",
      });
      return text.trim();
    } catch (error) {
      this.logger.warn(`LLM 调用失败：${(error as Error).message}`);
      throw error;
    }
  }

  async *generateStream(query: string, results: SearchResult[]): AsyncGenerator<string> {
    if (!process.env.LLM_API_KEY) {
      return;
    }

    const context = results
      .map((item, index) => {
        const rankScore = item.rerankScore ?? item.score;
        return `[${index + 1}] ${item.title} (rerank: ${rankScore}, retrieval: ${item.score})\n${item.snippet}`;
      })
      .join("\n\n");

    try {
      yield* this.chain.stream({
        query,
        context: context || "（无命中知识）",
      });
    } catch (error) {
      this.logger.warn(`LLM 流式调用失败：${(error as Error).message}`);
      throw error;
    }
  }
}
