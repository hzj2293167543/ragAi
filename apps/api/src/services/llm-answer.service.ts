import { ChatOpenAI } from "@langchain/openai";
import { Injectable, Logger } from "@nestjs/common";

import type { SearchResult } from "../types.js";

export interface LlmClient {
  invoke(input: string): Promise<{ content?: unknown }>;
}

function normalizeBaseUrl(url?: string): string | undefined {
  if (!url) {
    return undefined;
  }
  return url.replace(/\/chat\/completions\/?$/u, "");
}

function createDefaultClient(): LlmClient {
  const baseURL = normalizeBaseUrl(process.env.LLM_BASE_URL ?? process.env.LLM_CHAT_URL);

  return new ChatOpenAI({
    model: process.env.LLM_MODEL ?? "glm-4-flash",
    apiKey: process.env.LLM_API_KEY,
    configuration: {
      baseURL,
    },
    timeout: Number(process.env.LLM_TIMEOUT_MS ?? 10000),
  });
}

@Injectable()
export class LlmAnswerService {
  private readonly logger = new Logger(LlmAnswerService.name);
  private readonly client: LlmClient;

  constructor(client?: LlmClient) {
    this.client = client ?? createDefaultClient();
  }

  async generate(query: string, results: SearchResult[]): Promise<string> {
    if (!process.env.LLM_API_KEY) {
      this.logger.warn("未配置 LLM_API_KEY，跳过真实 LLM 调用并回退 mock。");
      return "";
    }

    const context = results
      .map((item, index) => `[${index + 1}] ${item.title} (score: ${item.score})\n${item.snippet}`)
      .join("\n\n");
    const prompt = [
      "你是企业知识库问答助手。",
      "请只基于给定检索结果回答，不要编造未出现的信息。",
      `用户问题：${query}`,
      "检索结果：",
      context,
    ].join("\n");

    try {
      const response = await this.client.invoke(prompt);
      const content = response.content;
      if (typeof content === "string") {
        return content.trim();
      }
      return "";
    } catch (error) {
      this.logger.warn(`LLM 调用失败：${(error as Error).message}`);
      throw error;
    }
  }
}
