import { Body, Controller, Inject, Post, Res } from "@nestjs/common";
import type { Response } from "express";

import type { QueryDto } from "../dto/query.dto.js";
import { AskService } from "../services/ask.service.js";
import type { AskStreamEvent } from "../types/ask-stream.js";

function writeSse(res: Response, event: AskStreamEvent): void {
  res.write(`event: ${event.event}\ndata: ${JSON.stringify(event.data)}\n\n`);
}

@Controller("ask")
export class AskController {
  constructor(@Inject(AskService) private readonly askService: AskService) {}

  @Post()
  ask(@Body() payload: QueryDto) {
    return this.askService.ask(payload.query);
  }

  @Post("stream")
  async askStream(@Body() payload: QueryDto, @Res() res: Response): Promise<void> {
    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders();

    try {
      for await (const event of this.askService.askStream(payload.query)) {
        writeSse(res, event);
      }
    } catch (error) {
      writeSse(res, {
        event: "error",
        data: { message: (error as Error).message },
      });
    }

    res.end();
  }
}
