import { useCallback, useEffect, useMemo, useState } from "react";

import { type AskStreamEvent, askQuestionStream } from "./api/ask-stream";
import { createAsset, getAssets } from "./api/services";
import { ErrorNotice } from "./components/error-notice";
import { Alert } from "./components/ui/alert";
import { Button } from "./components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./components/ui/card";
import { Input } from "./components/ui/input";
import { Label } from "./components/ui/label";
import { Textarea } from "./components/ui/textarea";
import type { AskResponse, KnowledgeAsset } from "./types";
import { parseTags } from "./utils/parse-tags";

function createInitialAskResult(query: string): AskResponse {
  return {
    query,
    answer: "",
    citations: [],
    retrieval: { query, results: [], hitCount: 0 },
    rerank: { used: false, fallbackUsed: false },
    grounding: {
      isGrounded: true,
      warnings: [],
      supportedPhrases: [],
      missingPhrases: [],
    },
    execution: { llmUsed: false, fallbackUsed: true },
  };
}

function applyStreamEvent(prev: AskResponse, event: AskStreamEvent): AskResponse {
  if (event.event === "retrieval") {
    return {
      ...prev,
      citations: event.data.citations,
      retrieval: event.data.retrieval,
    };
  }
  if (event.event === "rerank") {
    return {
      ...prev,
      rerank: event.data.rerank,
      retrieval: { ...prev.retrieval, results: event.data.results },
    };
  }
  if (event.event === "answer") {
    return { ...prev, answer: prev.answer + event.data.delta };
  }
  if (event.event === "done") {
    return event.data;
  }
  return prev;
}

export function App() {
  const [assets, setAssets] = useState<KnowledgeAsset[]>([]);
  const [loadingAssets, setLoadingAssets] = useState(false);
  const [asking, setAsking] = useState(false);
  const [assetsError, setAssetsError] = useState<string | null>(null);
  const [askError, setAskError] = useState<string | null>(null);
  const [askResult, setAskResult] = useState<AskResponse | null>(null);

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [tags, setTags] = useState("");
  const [query, setQuery] = useState("");

  const loadAssets = useCallback(async () => {
    setLoadingAssets(true);
    setAssetsError(null);
    try {
      const data = await getAssets();
      setAssets(data);
    } catch (e) {
      setAssetsError((e as Error).message);
    } finally {
      setLoadingAssets(false);
    }
  }, []);

  useEffect(() => {
    void loadAssets();
  }, [loadAssets]);

  async function onCreateAsset(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAssetsError(null);
    try {
      await createAsset({
        title,
        content,
        tags: parseTags(tags),
      });
      setTitle("");
      setContent("");
      setTags("");
      await loadAssets();
    } catch (e) {
      setAssetsError((e as Error).message);
    }
  }

  async function onAsk(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedQuery = query.trim();
    if (!trimmedQuery) {
      return;
    }
    setAsking(true);
    setAskError(null);
    setAskResult(createInitialAskResult(trimmedQuery));
    try {
      await askQuestionStream(trimmedQuery, (event) => {
        setAskResult((prev) => (prev ? applyStreamEvent(prev, event) : prev));
      });
    } catch (e) {
      setAskError((e as Error).message);
      setAskResult(null);
    } finally {
      setAsking(false);
    }
  }

  const assetCountText = useMemo(() => `资产数量：${assets.length}`, [assets.length]);

  const waitingRerank = useMemo(() => {
    if (!asking || !askResult || askResult.answer) {
      return false;
    }
    if (askResult.retrieval.hitCount === 0) {
      return false;
    }
    return askResult.rerank.latencyMs === undefined && !askResult.rerank.fallbackReason;
  }, [asking, askResult]);

  const waitingGenerate = useMemo(() => {
    if (!asking || !askResult || askResult.answer || waitingRerank) {
      return false;
    }
    return askResult.retrieval.hitCount > 0;
  }, [asking, askResult, waitingRerank]);

  return (
    <main className="layout space-y-4">
      <header className="header rounded-xl border border-gray-200 bg-white px-5 py-4 shadow-sm">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">知识资产问答工作台</h1>
          <p className="mt-1 text-sm text-gray-500">面向演示场景的最小 RAG 问答工作流</p>
        </div>
        <span className="rounded-md bg-gray-100 px-3 py-1 text-sm font-medium text-gray-700">
          {assetCountText}
        </span>
      </header>

      <ErrorNotice message={assetsError ?? askError} />

      <section className="grid gap-4 xl:grid-cols-3">
        <aside>
          <Card className="min-h-[420px]">
            <CardHeader>
              <CardTitle>知识资产</CardTitle>
              <CardDescription>录入资产并用于后续检索问答。</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <form onSubmit={onCreateAsset} className="space-y-3">
                <div className="space-y-1">
                  <Label htmlFor="asset-title">标题</Label>
                  <Input
                    id="asset-title"
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                    placeholder="例如：AIOS 平台能力总览"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="asset-content">内容</Label>
                  <Textarea
                    id="asset-content"
                    value={content}
                    onChange={(event) => setContent(event.target.value)}
                    placeholder="粘贴或输入知识内容摘要"
                    required
                    rows={4}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="asset-tags">标签</Label>
                  <Input
                    id="asset-tags"
                    value={tags}
                    onChange={(event) => setTags(event.target.value)}
                    placeholder="多个标签用逗号分隔"
                  />
                </div>
                <Button type="submit" className="w-full">
                  新增资产
                </Button>
              </form>

              {loadingAssets ? (
                <Alert>正在加载资产列表...</Alert>
              ) : assets.length === 0 ? (
                <Alert>暂无资产，先添加一条知识再发起问答。</Alert>
              ) : (
                <ul className="space-y-2">
                  {assets.map((asset) => (
                    <li
                      key={asset.id}
                      className="rounded-lg border border-gray-200 p-3 transition-colors hover:bg-gray-50"
                    >
                      <p className="text-sm font-semibold text-gray-900">{asset.title}</p>
                      <p className="mt-1 text-sm text-gray-600">{asset.content.slice(0, 80)}...</p>
                      <p className="mt-1 text-xs text-gray-500">
                        {asset.tags.join(" / ") || "无标签"}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </aside>

        <section>
          <Card className="min-h-[420px]">
            <CardHeader>
              <CardTitle>问答</CardTitle>
              <CardDescription>输入问题后返回答案、引用与检索结果。</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <form onSubmit={onAsk} className="space-y-3">
                <div className="space-y-1">
                  <Label htmlFor="ask-query">问题</Label>
                  <Input
                    id="ask-query"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="请输入问题，如：AIOS 支持哪些能力？"
                    required
                  />
                </div>
                <Button type="submit" className="w-full" disabled={asking}>
                  {asking ? "生成中..." : "提交问题"}
                </Button>
              </form>

              {askError ? <Alert variant="destructive">{askError}</Alert> : null}

              {asking && askResult && askResult.retrieval.hitCount === 0 && !askResult.answer ? (
                <Alert>正在检索…</Alert>
              ) : null}

              {waitingRerank ? (
                <Alert>正在重排…（LLM 对 Top3 打分，通常需数秒；完成后才开始流式生成答案）</Alert>
              ) : null}

              {waitingGenerate ? <Alert>正在生成回答…</Alert> : null}

              {askResult ? (
                <div className="space-y-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-semibold text-gray-900">答案</h3>
                      {waitingGenerate ? (
                        <span className="text-xs text-gray-500">流式生成中…</span>
                      ) : null}
                    </div>
                    <p className="mt-1 whitespace-pre-wrap text-sm text-gray-700">
                      {askResult.answer || (asking ? "…" : "")}
                    </p>
                    {!askResult.grounding.isGrounded && askResult.grounding.warnings.length > 0 ? (
                      <Alert className="mt-2" variant="destructive">
                        {askResult.grounding.warnings.join("；")}
                      </Alert>
                    ) : null}
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-gray-900">引用</h3>
                    <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-gray-700">
                      {askResult.citations.map((citation) => (
                        <li key={citation.assetId}>{citation.title}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-gray-900">Top3 检索结果</h3>
                    <ul className="mt-2 space-y-2">
                      {askResult.retrieval.results.map((result) => (
                        <li key={result.assetId} className="rounded-lg border border-gray-200 p-3">
                          <p className="text-sm font-semibold text-gray-900">{result.title}</p>
                          <p className="mt-1 text-sm text-gray-600">{result.snippet}</p>
                          <p className="mt-1 text-xs text-gray-500">
                            检索相似度：{result.score}
                            {result.rerankScore !== undefined
                              ? ` · 重排相似度：${result.rerankScore}`
                              : ""}{" "}
                            · 命中：{result.matchReasons.join("/") || "无"} · 词：{" "}
                            {result.matchedTerms.join(", ") || "无"}
                          </p>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ) : (
                <Alert>提交问题后，将在此展示答案与引用结果。</Alert>
              )}
            </CardContent>
          </Card>
        </section>

        <aside>
          <Card className="min-h-[420px]">
            <CardHeader>
              <CardTitle>Agent Trace</CardTitle>
              <CardDescription>展示检索与生成过程中的关键信息。</CardDescription>
            </CardHeader>
            <CardContent>
              {askResult ? (
                <div className="space-y-3 text-sm">
                  <div className="rounded-md border border-gray-200 p-3">
                    <p className="font-medium text-gray-900">Step 1 · Query</p>
                    <p className="mt-1 text-gray-700">{askResult.query}</p>
                  </div>
                  <div className="rounded-md border border-gray-200 p-3">
                    <p className="font-medium text-gray-900">Step 2 · 检索</p>
                    <p className="mt-1 text-gray-700">
                      初检命中 {askResult.retrieval.hitCount} 条（规则检索 Top3）
                    </p>
                    <ul className="mt-2 space-y-1 text-gray-600">
                      {askResult.retrieval.results.map((item) => (
                        <li key={item.assetId}>
                          {item.title} · 检索相似度 {item.score}
                        </li>
                      ))}
                      {askResult.retrieval.results.length === 0 ? <li>无候选</li> : null}
                    </ul>
                  </div>
                  <div className="rounded-md border border-gray-200 p-3">
                    <p className="font-medium text-gray-900">Step 3 · 重排（相似度）</p>
                    {waitingRerank ? (
                      <p className="mt-1 text-amber-700">正在重排…（等待 LLM 对候选打分）</p>
                    ) : (
                      <p className="mt-1 text-gray-700">
                        LLM 重排: {askResult.rerank.used ? "已执行" : "未执行（回退检索分）"}
                        {askResult.rerank.latencyMs !== undefined
                          ? ` · ${askResult.rerank.latencyMs}ms`
                          : ""}
                      </p>
                    )}
                    {askResult.rerank.fallbackReason ? (
                      <p className="mt-1 text-xs text-amber-700">
                        重排回退原因: {askResult.rerank.fallbackReason}
                      </p>
                    ) : null}
                    <ul className="mt-2 space-y-1 text-gray-600">
                      {askResult.retrieval.results.map((item) => (
                        <li key={item.assetId}>
                          {item.title} · 检索相似度 {item.score}
                          {item.rerankScore !== undefined
                            ? ` → 重排相似度 ${item.rerankScore}`
                            : ""}
                        </li>
                      ))}
                      {askResult.retrieval.results.length === 0 ? <li>无候选</li> : null}
                    </ul>
                  </div>
                  <div className="rounded-md border border-gray-200 p-3">
                    <p className="font-medium text-gray-900">Step 4 · Generation</p>
                    <p className="mt-1 text-gray-700">
                      LLM: {askResult.execution.llmUsed ? "已使用" : "未使用"} · Fallback:{" "}
                      {askResult.execution.fallbackUsed ? "是" : "否"}
                    </p>
                    {askResult.execution.fallbackReason ? (
                      <p className="mt-1 text-xs text-gray-500">
                        原因: {askResult.execution.fallbackReason}
                      </p>
                    ) : null}
                    {askResult.execution.llmLatencyMs !== undefined ? (
                      <p className="mt-1 text-xs text-gray-500">
                        耗时: {askResult.execution.llmLatencyMs}ms
                      </p>
                    ) : null}
                  </div>
                  <div className="rounded-md border border-gray-200 p-3">
                    <p className="font-medium text-gray-900">Step 5 · Grounding</p>
                    <p className="mt-1 text-gray-700">
                      判定: {askResult.grounding.isGrounded ? "通过" : "需复核"}
                    </p>
                    {askResult.grounding.warnings.length > 0 ? (
                      <p className="mt-1 text-xs text-amber-700">
                        {askResult.grounding.warnings.join("；")}
                      </p>
                    ) : null}
                  </div>
                </div>
              ) : (
                <Alert>暂无 Trace 数据，提交问题后自动生成。</Alert>
              )}
            </CardContent>
          </Card>
        </aside>
      </section>
    </main>
  );
}
