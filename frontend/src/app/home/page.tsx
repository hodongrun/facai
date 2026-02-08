'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useUserStore } from '@/stores/userStore';
import NicknameSetupModal from '@/components/onboarding/NicknameSetupModal';
import Button from '@/components/ui/Button';
import Avatar from '@/components/ui/Avatar';
import Card from '@/components/ui/Card';
import Input from '@/components/ui/Input';
import Modal from '@/components/ui/Modal';
import { Plus, History, Edit2, Check, X } from 'lucide-react';
import { api } from '@/lib/api';
import type { GameHistory } from '@/types';

export default function HomePage() {
  const router = useRouter();
  const { user, isLoading, isInitialized, needsNickname, initialize, updateNickname } = useUserStore();
  const [isEditingNickname, setIsEditingNickname] = useState(false);
  const [newNickname, setNewNickname] = useState('');
  const [history, setHistory] = useState<GameHistory[]>([]);
  const [showHistory, setShowHistory] = useState(false);

  useEffect(() => {
    initialize();
  }, [initialize]);

  useEffect(() => {
    if (user) {
      setNewNickname(user.nickname);
      loadHistory();
      checkCurrentRoom();
    }
  }, [user]);

  const checkCurrentRoom = async () => {
    try {
      const room = await api.getCurrentRoom();
      if (room) {
        router.replace(`/room/${room.id}`);
      }
    } catch (err) {
      console.error('Failed to check current room:', err);
    }
  };

  const loadHistory = async () => {
    try {
      const data = await api.getHistory();
      setHistory(data);
    } catch (err) {
      console.error('Failed to load history:', err);
    }
  };

  const handleSaveNickname = async () => {
    if (!newNickname.trim()) return;
    try {
      await updateNickname(newNickname.trim());
      setIsEditingNickname(false);
    } catch (err) {
      console.error('Failed to save nickname:', err);
    }
  };

  if (isLoading || !isInitialized) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500" />
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-safe">
      <NicknameSetupModal isOpen={needsNickname} />

      {/* Header */}
      <div className="bg-gradient-to-br from-blue-500 to-blue-600 pt-12 pb-20 px-4">
        <div className="max-w-md mx-auto">
          <h1 className="text-white text-xl font-semibold mb-6">记分工具</h1>

          {/* User Card */}
          <Card className="p-4">
            <div className="flex items-center gap-4">
              <Avatar name={user?.nickname || '用户'} size="xl" />
              <div className="flex-1 min-w-0">
                {isEditingNickname ? (
                  <div className="flex items-center gap-2">
                    <Input
                      value={newNickname}
                      onChange={(e) => setNewNickname(e.target.value)}
                      className="py-1"
                      maxLength={20}
                      autoFocus
                    />
                    <button
                      onClick={handleSaveNickname}
                      className="p-2 text-green-500 hover:bg-green-50 rounded-lg"
                    >
                      <Check className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => {
                        setIsEditingNickname(false);
                        setNewNickname(user?.nickname || '');
                      }}
                      className="p-2 text-gray-400 hover:bg-gray-100 rounded-lg"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <span className="text-lg font-semibold text-gray-900 truncate">
                      {user?.nickname}
                    </span>
                    <button
                      onClick={() => setIsEditingNickname(true)}
                      className="p-1 text-gray-400 hover:text-gray-600"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                  </div>
                )}
                <p className="text-sm text-gray-500 mt-1">
                  历史战绩: {history.length} 场
                </p>
              </div>
            </div>
          </Card>
        </div>
      </div>

      {/* Actions */}
      <div className="max-w-md mx-auto px-4 -mt-10">
        <Card
          className="p-6 flex items-center justify-center gap-4"
          onClick={() => router.push('/room/create')}
        >
          <div className="w-14 h-14 bg-blue-100 rounded-full flex items-center justify-center">
            <Plus className="w-7 h-7 text-blue-500" />
          </div>
          <span className="text-lg font-medium text-gray-900">开房</span>
        </Card>

        {/* History Preview */}
        <Card className="mt-4 p-4">
          <div
            className="flex items-center justify-between cursor-pointer"
            onClick={() => setShowHistory(true)}
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center">
                <History className="w-5 h-5 text-orange-500" />
              </div>
              <span className="font-medium text-gray-900">历史战绩</span>
            </div>
            <span className="text-gray-400 text-sm">{history.length} 场</span>
          </div>
        </Card>
      </div>

      {/* History Modal */}
      <Modal isOpen={showHistory} onClose={() => setShowHistory(false)} title="历史战绩">
        <div className="space-y-3 max-h-96 overflow-auto">
          {history.length === 0 ? (
            <p className="text-center text-gray-400 py-8">暂无战绩</p>
          ) : (
            history.map((item) => (
              <div key={item.id} className="bg-gray-50 rounded-xl p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-gray-500">
                    房间 {item.room_code}
                  </span>
                  <span className="text-xs text-gray-400">{item.settled_at}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">
                    第 {item.rank}/{item.player_count} 名
                  </span>
                  <span
                    className={`text-lg font-bold ${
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
            ))
          )}
        </div>
      </Modal>
    </div>
  );
}
