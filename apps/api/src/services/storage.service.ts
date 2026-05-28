import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { Injectable } from "@nestjs/common";

import type { KnowledgeAsset } from "../types.js";

const SEED_ASSETS: KnowledgeAsset[] = [
  {
    id: "asset-1",
    title: "AIOS 平台介绍",
    content:
      "AIOS 是一个面向企业的智能体操作平台，支持知识库、工具调用、工作流编排和多智能体协作。",
    tags: ["aios", "平台", "智能体"],
    createdAt: "2026-05-28T00:00:00.000Z",
  },
  {
    id: "asset-2",
    title: "数字资产知识库",
    content:
      "数字资产知识库用于沉淀企业文档、业务流程、销售资料、客户案例和产品说明，并支持智能检索和问答。",
    tags: ["知识库", "数字资产", "检索"],
    createdAt: "2026-05-28T00:00:00.000Z",
  },
  {
    id: "asset-3",
    title: "Agent 工作流",
    content:
      "Agent 可以通过任务拆解、工具调用、上下文记忆和结果校验完成复杂任务，但需要可观测性和权限控制来保证可靠性。",
    tags: ["agent", "工作流", "可观测性"],
    createdAt: "2026-05-28T00:00:00.000Z",
  },
];

@Injectable()
export class StorageService {
  private readonly filePath = resolve(process.cwd(), "data/assets.json");

  async ensureSeeded(): Promise<void> {
    if (existsSync(this.filePath)) {
      return;
    }

    await mkdir(dirname(this.filePath), { recursive: true });
    await writeFile(this.filePath, JSON.stringify(SEED_ASSETS, null, 2), "utf8");
  }

  async readAssets(): Promise<KnowledgeAsset[]> {
    await this.ensureSeeded();
    const raw = await readFile(this.filePath, "utf8");
    return JSON.parse(raw) as KnowledgeAsset[];
  }

  async writeAssets(assets: KnowledgeAsset[]): Promise<void> {
    await writeFile(this.filePath, JSON.stringify(assets, null, 2), "utf8");
  }
}
