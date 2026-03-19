"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  fetchEvent,
  fetchRankings,
  fetchAnalysis,
  fetchAnalysisStatus,
  startAnalysis,
} from "@/lib/api";
import type { Event, Ranking, AnalysisResponse, AnalysisStatus } from "@/lib/types";
import CsvUploader from "@/components/CsvUploader";
import StockTable from "@/components/StockTable";
import CorrelationChart from "@/components/CorrelationChart";

export default function EventDetailPage() {
  const params = useParams();
  const router = useRouter();
  const eventId = Number(params.id);

  const [event, setEvent] = useState<Event | null>(null);
  const [rankings, setRankings] = useState<Ranking[]>([]);
  const [analysis, setAnalysis] = useState<AnalysisResponse | null>(null);
  const [status, setStatus] = useState<AnalysisStatus | null>(null);
  const [error, setError] = useState("");
  const [showUploader, setShowUploader] = useState(false);

  const load = useCallback(async () => {
    try {
      const [ev, ranks] = await Promise.all([
        fetchEvent(eventId),
        fetchRankings(eventId),
      ]);
      setEvent(ev);
      setRankings(ranks);

      if (ev.status === "analyzed") {
        const res = await fetchAnalysis(eventId);
        setAnalysis(res);
      }
    } catch {
      setError("データの読み込みに失敗しました");
    }
  }, [eventId]);

  useEffect(() => { load(); }, [load]);

  // Poll analysis status
  useEffect(() => {
    if (!status || status.status !== "running") return;
    const interval = setInterval(async () => {
      const s = await fetchAnalysisStatus(eventId);
      setStatus(s);
      if (s.status === "completed") {
        clearInterval(interval);
        load();
      } else if (s.status === "error") {
        clearInterval(interval);
        setError(s.message || "分析中にエラーが発生しました");
      }
    }, 2000);
    return () => clearInterval(interval);
  }, [status, eventId, load]);

  const handleStartAnalysis = async () => {
    setError("");
    try {
      await startAnalysis(eventId);
      setStatus({ event_id: eventId, status: "running", progress: 0, message: "開始中..." });
    } catch (err) {
      setError(err instanceof Error ? err.message : "分析の開始に失敗しました");
    }
  };

  const handleUploaded = (newRankings: Ranking[]) => {
    setRankings(newRankings);
    setShowUploader(false);
    setAnalysis(null);
    load();
  };

  if (!event) return <div className="text-gray-500">読み込み中...</div>;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <button onClick={() => router.push("/")} className="text-sm text-blue-600 hover:underline mb-2 block">
            ← 一覧に戻る
          </button>
          <h1 className="text-2xl font-bold text-gray-900">{event.name}</h1>
          <p className="text-gray-500 mt-1">
            イベント日: {event.event_date}
            {event.description && ` — ${event.description}`}
          </p>
        </div>
      </div>

      {error && <div className="text-red-600 text-sm bg-red-50 p-3 rounded-lg">{error}</div>}

      {/* CSV Upload Section */}
      <section className="bg-white rounded-lg border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">
            影響度ランキング
            {rankings.length > 0 && <span className="text-sm font-normal text-gray-500 ml-2">({rankings.length}銘柄)</span>}
          </h2>
          <button
            onClick={() => setShowUploader(!showUploader)}
            className="text-sm text-blue-600 hover:underline"
          >
            {showUploader ? "閉じる" : rankings.length > 0 ? "再アップロード" : "CSVアップロード"}
          </button>
        </div>

        {showUploader && (
          <div className="mb-4">
            <CsvUploader eventId={eventId} onUploaded={handleUploaded} />
          </div>
        )}

        {rankings.length === 0 && !showUploader && (
          <div className="text-center py-8">
            <p className="text-gray-500 mb-3">ランキングデータがまだアップロードされていません</p>
            <button
              onClick={() => setShowUploader(true)}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700"
            >
              CSVをアップロード
            </button>
          </div>
        )}

        {rankings.length > 0 && <StockTable rankings={rankings} />}
      </section>

      {/* Analysis Section */}
      {rankings.length > 0 && (
        <section className="bg-white rounded-lg border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">相関分析</h2>
            {(!status || status.status !== "running") && (
              <button
                onClick={handleStartAnalysis}
                className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-green-700"
              >
                {analysis ? "再分析" : "分析実行"}
              </button>
            )}
          </div>

          {/* Progress */}
          {status?.status === "running" && (
            <div className="mb-4">
              <div className="flex items-center justify-between text-sm text-gray-600 mb-1">
                <span>{status.message || "分析中..."}</span>
                <span>{Math.round((status.progress || 0) * 100)}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-blue-600 h-2 rounded-full transition-all"
                  style={{ width: `${(status.progress || 0) * 100}%` }}
                />
              </div>
            </div>
          )}

          {/* Chart */}
          {analysis && analysis.points.length > 0 ? (
            <CorrelationChart points={analysis.points} summary={analysis.summary} />
          ) : (
            !status?.status || status.status !== "running" ? (
              <p className="text-gray-500 text-center py-8">「分析実行」ボタンを押して分析を開始してください</p>
            ) : null
          )}
        </section>
      )}
    </div>
  );
}
