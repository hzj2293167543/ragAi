import { Module } from "@nestjs/common";

import { AskController } from "./controllers/ask.controller.js";
import { AssetsController } from "./controllers/assets.controller.js";
import { SearchController } from "./controllers/search.controller.js";
import { AskService } from "./services/ask.service.js";
import { AssetsService } from "./services/assets.service.js";
import { LlmAnswerService } from "./services/llm-answer.service.js";
import { LlmRerankService } from "./services/llm-rerank.service.js";
import { SearchService } from "./services/search.service.js";
import { StorageService } from "./services/storage.service.js";

@Module({
  imports: [],
  controllers: [AssetsController, SearchController, AskController],
  providers: [
    StorageService,
    AssetsService,
    SearchService,
    LlmRerankService,
    AskService,
    LlmAnswerService,
  ],
})
export class AppModule {}
