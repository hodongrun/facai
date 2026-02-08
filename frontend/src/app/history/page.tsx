'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import type { GameHistory } from '@/types';
import { ArrowLeft } from 'lucide-react';

export default function HistoryPage() {
  const router = useRouter();
  const [history, setHistory] = useState<GameHistory[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = async () => {
    try {
      const data = await api.getHistory();
      setHistory(data);
    } catch (err) {
      console.error('Failed to load history:', err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b px-4 py-3 flex items-center gap-3">
        <button
          onClick={() => router.back()}
          className="p-2 -ml-2 hover:bg-gray-100 rounded-lg"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-lg font-semibold">历史战绩</h1>
      </div>

      {/* Content */}
      <div className="max-w-md mx-auto px-4 py-6">
        {isLoading ? (
          <div className="flex justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500" />
          </div>
        ) : history.length === 0 ? (
          <p className="text-center text-gray-400 py-8">暂无战绩</p>
        ) : (
          <div className="space-y-3">
            {history.map((item) => (
              <div key={item.id} className="bg-white rounded-2xl p-4 shadow-sm">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-gray-500">
                    房间 {item.room_code}
                    {item.room_name && ` - ${item.room_name}`}
                  </span>
                  <span className="text-xs text-gray-400">{item.settled_at}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">
                    第 <span className="font-semibold">{item.rank}</span>/{item.player_count} 名
                  </span>
                  <span
                    className={`text-xl font-bold ${
                      item.final_score > 0
                        ? 'text-green-500'
                        : item.final_score < 0
                        ? 'text-red-500'
                        : 'text-gray-500'
                    }`}
                  >
                    {item.final_score > 0 ? '+' : ''}
                    {item.final_score}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
