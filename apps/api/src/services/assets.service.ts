import { randomUUID } from "node:crypto";
import { Inject, Injectable } from "@nestjs/common";

import type { CreateAssetDto } from "../dto/create-asset.dto.js";
import type { KnowledgeAsset } from "../types.js";
import { StorageService } from "./storage.service.js";

@Injectable()
export class AssetsService {
  constructor(@Inject(StorageService) private readonly storageService: StorageService) {}

  async list(): Promise<KnowledgeAsset[]> {
    const assets = await this.storageService.readAssets();
    return assets.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async create(payload: CreateAssetDto): Promise<KnowledgeAsset> {
    const assets = await this.storageService.readAssets();
    const entity: KnowledgeAsset = {
      id: randomUUID(),
      title: payload.title.trim(),
      content: payload.content.trim(),
      tags: payload.tags.map((tag) => tag.trim()).filter(Boolean),
      createdAt: new Date().toISOString(),
    };

    assets.unshift(entity);
    await this.storageService.writeAssets(assets);
    return entity;
  }
}
