import { useCallback, useEffect, useMemo, useState } from "react";

import { askQuestion, createAsset, getAssets } from "./api/services";
import { ErrorNotice } from "./components/error-notice";
import type { AskResponse, KnowledgeAsset } from "./types";
import { parseTags } from "./utils/parse-tags";

export function App() {
  const [assets, setAssets] = useState<KnowledgeAsset[]>([]);
  const [loadingAssets, setLoadingAssets] = useState(false);
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [askResult, setAskResult] = useState<AskResponse | null>(null);

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [tags, setTags] = useState("");
  const [query, setQuery] = useState("");

  const loadAssets = useCallback(async () => {
    setLoadingAssets(true);
    setError(null);
    try {
      const data = await getAssets();
      setAssets(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoadingAssets(false);
    }
  }, []);

  useEffect(() => {
    void loadAssets();
  }, [loadAssets]);

  async function onCreateAsset(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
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
      setError((e as Error).message);
    }
  }

  async function onAsk(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!query.trim()) {
      return;
    }
    setAsking(true);
    setError(null);
    try {
      const data = await askQuestion(query.trim());
      setAskResult(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setAsking(false);
    }
  }

  const assetCountText = useMemo(() => `资产数量：${assets.length}`, [assets.length]);

  return (
    <main className="layout">
      <header className="header">
        <h1>知识资产问答工作台</h1>
        <span>{assetCountText}</span>
      </header>

      <ErrorNotice message={error} />

      <section className="grid">
        <aside className="panel">
          <h2>知识资产</h2>
          <form onSubmit={onCreateAsset} className="stack">
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Title"
              required
            />
            <textarea
              value={content}
              onChange={(event) => setContent(event.target.value)}
              placeholder="Content"
              required
              rows={3}
            />
            <input
              value={tags}
              onChange={(event) => setTags(event.target.value)}
              placeholder="Tags（逗号分隔）"
            />
            <button type="submit">新增资产</button>
          </form>
          {loadingAssets ? (
            <p>加载中...</p>
          ) : assets.length === 0 ? (
            <p>暂无资产</p>
          ) : (
            <ul className="stack">
              {assets.map((asset) => (
                <li key={asset.id} className="card">
                  <strong>{asset.title}</strong>
                  <p>{asset.content.slice(0, 80)}...</p>
                  <small>{asset.tags.join(" / ")}</small>
                </li>
              ))}
            </ul>
          )}
        </aside>

        <section className="panel">
          <h2>问答</h2>
          <form onSubmit={onAsk} className="stack">
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="请输入问题，如：AIOS 支持哪些能力？"
              required
            />
            <button type="submit" disabled={asking}>
              {asking ? "检索中..." : "提交问题"}
            </button>
          </form>

          {askResult ? (
            <div className="stack">
              <h3>答案</h3>
              <p>{askResult.answer}</p>
              <h3>引用</h3>
              <ul>
                {askResult.citations.map((citation) => (
                  <li key={citation.assetId}>{citation.title}</li>
                ))}
              </ul>
              <h3>Top3 检索结果</h3>
              <ul className="stack">
                {askResult.results.map((result) => (
                  <li key={result.assetId} className="card">
                    <strong>{result.title}</strong>
                    <p>{result.snippet}</p>
                    <small>score: {result.score}</small>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p>提交问题后将在这里展示答案与引用。</p>
          )}
        </section>

        <aside className="panel">
          <h2>Agent Trace</h2>
          {askResult ? (
            <div className="stack">
              <p>
                <strong>Query:</strong> {askResult.query}
              </p>
              <p>
                <strong>Retrieved Assets:</strong>{" "}
                {askResult.results.map((item) => item.title).join("、") || "无"}
              </p>
              <p>
                <strong>Scores:</strong>{" "}
                {askResult.results.map((item) => `${item.title}:${item.score}`).join(" | ") || "无"}
              </p>
              <p>
                <strong>Final Answer:</strong> {askResult.answer}
              </p>
            </div>
          ) : (
            <p>暂无 Trace 数据。</p>
          )}
        </aside>
      </section>
    </main>
  );
}
