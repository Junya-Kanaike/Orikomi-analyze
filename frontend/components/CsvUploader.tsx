"use client";

import { useState, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { uploadRankings } from "@/lib/api";
import type { Ranking } from "@/lib/types";

interface Props {
  eventId: number;
  onUploaded: (rankings: Ranking[]) => void;
}

export default function CsvUploader({ eventId, onUploaded }: Props) {
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);

  const onDrop = useCallback(
    async (files: File[]) => {
      const file = files[0];
      if (!file) return;
      setError("");
      setUploading(true);
      try {
        const rankings = await uploadRankings(eventId, file);
        onUploaded(rankings);
      } catch (err) {
        setError(err instanceof Error ? err.message : "アップロードに失敗しました");
      } finally {
        setUploading(false);
      }
    },
    [eventId, onUploaded]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "text/csv": [".csv"] },
    maxFiles: 1,
  });

  return (
    <div>
      <div
        {...getRootProps()}
        className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
          isDragActive ? "border-blue-500 bg-blue-50" : "border-gray-300 hover:border-gray-400"
        }`}
      >
        <input {...getInputProps()} />
        {uploading ? (
          <p className="text-gray-500">アップロード中...</p>
        ) : isDragActive ? (
          <p className="text-blue-600">ここにドロップ</p>
        ) : (
          <div>
            <p className="text-gray-600 mb-1">CSVファイルをドラッグ＆ドロップ</p>
            <p className="text-gray-400 text-sm">またはクリックしてファイルを選択</p>
            <p className="text-gray-400 text-xs mt-2">形式: ticker, impact_score, company_name(任意)</p>
          </div>
        )}
      </div>
      {error && <p className="text-red-600 text-sm mt-2">{error}</p>}
    </div>
  );
}
