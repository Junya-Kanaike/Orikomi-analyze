"use client";

import { useEffect, useState } from "react";
import { fetchEvents, deleteEvent } from "@/lib/api";
import type { Event } from "@/lib/types";

const statusLabel: Record<string, string> = {
  created: "作成済み",
  rankings_uploaded: "ランキング済",
  analyzing: "分析中",
  analyzed: "分析完了",
};

const statusColor: Record<string, string> = {
  created: "bg-gray-100 text-gray-700",
  rankings_uploaded: "bg-yellow-100 text-yellow-700",
  analyzing: "bg-blue-100 text-blue-700",
  analyzed: "bg-green-100 text-green-700",
};

export default function EventList() {
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const data = await fetchEvents();
      setEvents(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleDelete = async (id: number, name: string) => {
    if (!confirm(`「${name}」を削除しますか？`)) return;
    await deleteEvent(id);
    load();
  };

  if (loading) return <div className="text-gray-500">読み込み中...</div>;
  if (events.length === 0) {
    return (
      <div className="text-center py-16 text-gray-500">
        <p className="text-lg mb-2">イベントがありません</p>
        <p className="text-sm">「+ 新規イベント」からイベントを登録してください</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {events.map((ev) => (
        <div
          key={ev.id}
          className="bg-white rounded-lg border border-gray-200 p-4 flex items-center justify-between hover:border-gray-300"
        >
          <a href={`/events/${ev.id}`} className="flex-1 min-w-0">
            <div className="flex items-center gap-3 mb-1">
              <h3 className="font-semibold text-gray-900 truncate">{ev.name}</h3>
              <span className={`text-xs px-2 py-0.5 rounded-full ${statusColor[ev.status] || "bg-gray-100 text-gray-700"}`}>
                {statusLabel[ev.status] || ev.status}
              </span>
            </div>
            <p className="text-sm text-gray-500">
              イベント日: {ev.event_date}
              {ev.description && ` — ${ev.description}`}
            </p>
          </a>
          <button
            onClick={() => handleDelete(ev.id, ev.name)}
            className="ml-4 text-gray-400 hover:text-red-500 text-sm"
          >
            削除
          </button>
        </div>
      ))}
    </div>
  );
}
