import { Body, Controller, Get, Inject, Post } from "@nestjs/common";

import type { CreateAssetDto } from "../dto/create-asset.dto.js";
import { AssetsService } from "../services/assets.service.js";

@Controller("assets")
export class AssetsController {
  constructor(@Inject(AssetsService) private readonly assetsService: AssetsService) {}

  @Get()
  list() {
    return this.assetsService.list();
  }

  @Post()
  create(@Body() payload: CreateAssetDto) {
    return this.assetsService.create(payload);
  }
}
