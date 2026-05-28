import { Body, Controller, Inject, Post } from "@nestjs/common";

import type { QueryDto } from "../dto/query.dto.js";
import { SearchService } from "../services/search.service.js";

@Controller("search")
export class SearchController {
  constructor(@Inject(SearchService) private readonly searchService: SearchService) {}

  @Post()
  async search(@Body() payload: QueryDto) {
    const results = await this.searchService.search(payload.query);
    return { results };
  }
}
