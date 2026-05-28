import { Body, Controller, Inject, Post } from "@nestjs/common";

import type { QueryDto } from "../dto/query.dto.js";
import { AskService } from "../services/ask.service.js";

@Controller("ask")
export class AskController {
  constructor(@Inject(AskService) private readonly askService: AskService) {}

  @Post()
  ask(@Body() payload: QueryDto) {
    return this.askService.ask(payload.query);
  }
}
