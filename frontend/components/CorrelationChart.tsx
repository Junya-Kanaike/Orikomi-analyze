"use client";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
  ReferenceArea,
  ResponsiveContainer,
} from "recharts";
import type { AnalysisPoint, AnalysisSummary } from "@/lib/types";

interface Props {
  points: AnalysisPoint[];
  summary: AnalysisSummary | null;
}

export default function CorrelationChart({ points, summary }: Props) {
  // Separate by type
  const cumulative = points
    .filter((p) => p.correlation_type === "cumulative" && p.correlation_coefficient !== null)
    .map((p) => ({
      day: p.day_offset,
      corr: p.correlation_coefficient!,
      pValue: p.p_value,
      n: p.n_stocks,
      meanReturn: p.mean_return,
    }));

  const daily = points
    .filter((p) => p.correlation_type === "daily" && p.correlation_coefficient !== null)
    .map((p) => ({
      day: p.day_offset,
      corr: p.correlation_coefficient!,
      pValue: p.p_value,
      n: p.n_stocks,
    }));

  // Merge into one dataset
  const merged = cumulative.map((c) => {
    const d = daily.find((dd) => dd.day === c.day);
    return {
      day: c.day,
      cumulative: c.corr,
      daily: d?.corr ?? null,
      pValue: c.pValue,
      n: c.n,
      meanReturn: c.meanReturn,
      significant: c.pValue !== null && c.pValue < 0.05,
    };
  });

  if (merged.length === 0) {
    return <p className="text-gray-500">表示するデータがありません</p>;
  }

  return (
    <div>
      <ResponsiveContainer width="100%" height={420}>
        <LineChart data={merged} margin={{ top: 10, right: 30, left: 10, bottom: 10 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis
            dataKey="day"
            label={{ value: "営業日オフセット", position: "insideBottomRight", offset: -5, style: { fontSize: 12 } }}
            tick={{ fontSize: 11 }}
          />
          <YAxis
            domain={[-1, 1]}
            ticks={[-1, -0.5, 0, 0.5, 1]}
            label={{ value: "Spearman相関", angle: -90, position: "insideLeft", style: { fontSize: 12 } }}
            tick={{ fontSize: 11 }}
          />
          <Tooltip
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const d = payload[0].payload;
              return (
                <div className="bg-white border border-gray-200 rounded-lg shadow-lg p-3 text-sm">
                  <p className="font-semibold">Day {d.day}</p>
                  {d.cumulative !== null && (
                    <p>累積相関: <span className="font-mono">{d.cumulative.toFixed(4)}</span></p>
                  )}
                  {d.daily !== null && (
                    <p>日次相関: <span className="font-mono">{d.daily.toFixed(4)}</span></p>
                  )}
                  {d.pValue !== null && (
                    <p>p値: <span className="font-mono">{d.pValue.toFixed(4)}</span>
                      {d.pValue < 0.05 && <span className="text-green-600 ml-1">★有意</span>}
                    </p>
                  )}
                  <p>銘柄数: {d.n}</p>
                  {d.meanReturn !== null && (
                    <p>平均リターン: <span className="font-mono">{(d.meanReturn * 100).toFixed(2)}%</span></p>
                  )}
                </div>
              );
            }}
          />
          <Legend />

          {/* Significance band (p < 0.05 approximate threshold) */}
          <ReferenceArea y1={-0.2} y2={0.2} fill="#f3f4f6" fillOpacity={0.5} label="" />

          {/* Zero line */}
          <ReferenceLine y={0} stroke="#6b7280" strokeDasharray="3 3" />

          {/* Event day */}
          <ReferenceLine
            x={0}
            stroke="#ef4444"
            strokeDasharray="5 5"
            label={{ value: "イベント日", position: "top", fill: "#ef4444", fontSize: 11 }}
          />

          {/* Peak annotation */}
          {summary?.peak_day !== null && (
            <ReferenceLine
              x={summary!.peak_day!}
              stroke="#8b5cf6"
              strokeDasharray="3 3"
              label={{ value: `ピーク(${summary!.peak_correlation!.toFixed(2)})`, position: "top", fill: "#8b5cf6", fontSize: 10 }}
            />
          )}

          <Line
            type="monotone"
            dataKey="cumulative"
            stroke="#2563eb"
            strokeWidth={2}
            name="累積相関"
            dot={false}
            activeDot={{ r: 5 }}
          />
          <Line
            type="monotone"
            dataKey="daily"
            stroke="#f59e0b"
            strokeWidth={1.5}
            name="日次相関"
            dot={false}
            strokeDasharray="4 4"
            activeDot={{ r: 4 }}
          />
        </LineChart>
      </ResponsiveContainer>

      {summary && (
        <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-3">
          <SummaryCard
            label="ピーク日"
            value={summary.peak_day !== null ? `Day ${summary.peak_day}` : "—"}
          />
          <SummaryCard
            label="ピーク相関"
            value={summary.peak_correlation !== null ? summary.peak_correlation.toFixed(4) : "—"}
          />
          <SummaryCard
            label="織り込み開始"
            value={summary.priced_in_start !== null ? `Day ${summary.priced_in_start}` : "—"}
          />
          <SummaryCard
            label="織り込み完了"
            value={summary.priced_in_complete !== null ? `Day ${summary.priced_in_complete}` : "—"}
          />
        </div>
      )}
    </div>
  );
}

function SummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-gray-50 rounded-lg p-3 text-center">
      <p className="text-xs text-gray-500">{label}</p>
      <p className="text-lg font-semibold text-gray-900">{value}</p>
    </div>
  );
}
