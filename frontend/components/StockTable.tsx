"use client";

import type { Ranking } from "@/lib/types";

interface Props {
  rankings: Ranking[];
}

export default function StockTable({ rankings }: Props) {
  if (rankings.length === 0) return null;

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-gray-200 text-left">
            <th className="py-2 pr-4 font-medium text-gray-500">#</th>
            <th className="py-2 pr-4 font-medium text-gray-500">ティッカー</th>
            <th className="py-2 pr-4 font-medium text-gray-500">企業名</th>
            <th className="py-2 pr-4 font-medium text-gray-500 text-right">影響度スコア</th>
          </tr>
        </thead>
        <tbody>
          {rankings.map((r, i) => (
            <tr key={r.id} className="border-b border-gray-100">
              <td className="py-2 pr-4 text-gray-400">{i + 1}</td>
              <td className="py-2 pr-4 font-mono text-gray-900">{r.ticker}</td>
              <td className="py-2 pr-4 text-gray-700">{r.company_name || "—"}</td>
              <td className="py-2 pr-4 text-right font-semibold text-gray-900">{r.impact_score}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
