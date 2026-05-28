import type { AskResponse } from "../types";

export type AskStreamEvent =
  | { event: "retrieval"; data: Pick<AskResponse, "retrieval" | "citations"> }
  | {
      event: "rerank";
      data: Pick<AskResponse, "rerank"> & { results: AskResponse["retrieval"]["results"] };
    }
  | { event: "answer"; data: { delta: string } }
  | { event: "done"; data: AskResponse }
  | { event: "error"; data: { message: string } };

const ASK_STREAM_TIMEOUT_MS = 60_000;

function parseSseChunk(buffer: string): { events: AskStreamEvent[]; rest: string } {
  const events: AskStreamEvent[] = [];
  const blocks = buffer.split("\n\n");
  const rest = blocks.pop() ?? "";

  for (const block of blocks) {
    if (!block.trim()) {
      continue;
    }
    let eventName = "message";
    let dataLine = "";
    for (const line of block.split("\n")) {
      if (line.startsWith("event:")) {
        eventName = line.slice(6).trim();
      }
      if (line.startsWith("data:")) {
        dataLine = line.slice(5).trim();
      }
    }
    if (!dataLine) {
      continue;
    }
    const data = JSON.parse(dataLine) as AskStreamEvent["data"];
    events.push({ event: eventName, data } as AskStreamEvent);
  }

  return { events, rest };
}

export async function askQuestionStream(
  query: string,
  onEvent: (event: AskStreamEvent) => void,
  signal?: AbortSignal,
): Promise<void> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), ASK_STREAM_TIMEOUT_MS);

  try {
    const response = await fetch("/api/ask/stream", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query }),
      signal: signal ?? controller.signal,
    });

    if (!response.ok) {
      throw new Error(`请求失败（${response.status}）`);
    }

    const reader = response.body?.getReader();
    if (!reader) {
      throw new Error("浏览器不支持流式响应");
    }

    const decoder = new TextDecoder();
    let buffer = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) {
        break;
      }
      buffer += decoder.decode(value, { stream: true });
      const parsed = parseSseChunk(buffer);
      buffer = parsed.rest;
      for (const event of parsed.events) {
        if (event.event === "error") {
          throw new Error(event.data.message);
        }
        onEvent(event);
      }
    }

    if (buffer.trim()) {
      const parsed = parseSseChunk(`${buffer}\n\n`);
      for (const event of parsed.events) {
        if (event.event === "error") {
          throw new Error(event.data.message);
        }
        onEvent(event);
      }
    }
  } finally {
    clearTimeout(timeoutId);
  }
}
