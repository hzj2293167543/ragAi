import { StringOutputParser } from "@langchain/core/output_parsers";
import { ChatPromptTemplate } from "@langchain/core/prompts";
import { ChatOpenAI } from "@langchain/openai";
import { Injectable, Logger } from "@nestjs/common";

import type { SearchResult } from "../types.js";

export interface LlmChainInput {
  query: string;
  context: string;
}

export interface LlmChain {
  invoke(input: LlmChainInput): Promise<string>;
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
  return prompt.pipe(model).pipe(parser);
}

@Injectable()
export class LlmAnswerService {
  private readonly logger = new Logger(LlmAnswerService.name);
  private readonly chain: LlmChain;

  constructor(chain?: LlmChain) {
    this.chain = chain ?? createDefaultChain();
  }

  async generate(query: string, results: SearchResult[]): Promise<string> {
    if (!process.env.LLM_API_KEY) {
      this.logger.warn("未配置 LLM_API_KEY，跳过真实 LLM 调用并回退 mock。");
      return "";
    }

    const context = results
      .map((item, index) => `[${index + 1}] ${item.title} (score: ${item.score})\n${item.snippet}`)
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
}
