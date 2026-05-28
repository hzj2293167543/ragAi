import type {
  AskCitation,
  AskExecution,
  AskGrounding,
  AskRerank,
  AskResponse,
  AskRetrieval,
  SearchResult,
} from "../types.js";

export type AskStreamRetrievalPayload = {
  retrieval: AskRetrieval;
  citations: AskCitation[];
};

export type AskStreamRerankPayload = {
  rerank: AskRerank;
  results: SearchResult[];
};

export type AskStreamAnswerPayload = {
  delta: string;
};

export type AskStreamDonePayload = AskResponse;

export type AskStreamErrorPayload = {
  message: string;
};

export type AskStreamEvent =
  | { event: "retrieval"; data: AskStreamRetrievalPayload }
  | { event: "rerank"; data: AskStreamRerankPayload }
  | { event: "answer"; data: AskStreamAnswerPayload }
  | { event: "done"; data: AskStreamDonePayload }
  | { event: "error"; data: AskStreamErrorPayload };
