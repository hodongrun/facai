'use client';

import { useEffect, useState, useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useUserStore } from '@/stores/userStore';
import { useRoomStore } from '@/stores/roomStore';
import Button from '@/components/ui/Button';
import Modal from '@/components/ui/Modal';
import MemberList from '@/components/room/MemberList';
import TransferList from '@/components/room/TransferList';
import QRCodeDisplay from '@/components/room/QRCodeDisplay';
import ScoreTransferModal from '@/components/room/ScoreTransferModal';
import NicknameEditModal from '@/components/room/NicknameEditModal';
import NicknameSetupModal from '@/components/onboarding/NicknameSetupModal';
import type { RoomMember, SettlementResult } from '@/types';
import { Share2, LogOut, CheckCircle } from 'lucide-react';

const FORTUNE_SLOGANS = [
  '大吉大利',
  '财源广进',
  '好运连连',
  '逢赌必赢',
  '日进斗金',
  '心想事成',
  '旗开得胜',
  '鸿运当头',
  '吉星高照',
  '财运亨通',
];

export default function RoomPage() {
  const params = useParams();
  const router = useRouter();
  const roomId = params.id as string;

  const { user, initialize, needsNickname } = useUserStore();
  const {
    currentRoom,
    transfers,
    isLoading,
    error,
    fetchRoomById,
    joinRoomById,
    fetchTransfers,
    transferScore,
    revokeTransfer,
    leaveRoom,
    settleRoom,
  } = useRoomStore();

  const [selectedWinner, setSelectedWinner] = useState<RoomMember | null>(null);
  const [showQRCode, setShowQRCode] = useState(false);
  const fortuneSlogan = useMemo(() => FORTUNE_SLOGANS[Math.floor(Math.random() * FORTUNE_SLOGANS.length)], []);
  const [showLeaveConfirm, setShowLeaveConfirm] = useState(false);
  const [showSettleConfirm, setShowSettleConfirm] = useState(false);
  const [showNicknameEdit, setShowNicknameEdit] = useState(false);
  const [settlementResult, setSettlementResult] = useState<SettlementResult | null>(null);
  const [hasJoined, setHasJoined] = useState(false);

  useEffect(() => {
    initialize();
  }, [initialize]);

  // 获取房间信息并自动加入
  useEffect(() => {
    if (roomId && !hasJoined) {
      fetchRoomById(roomId).then(() => {
        // 房间存在，尝试加入
        joinRoomById(roomId).then(() => {
          setHasJoined(true);
          fetchTransfers();
        }).catch(() => {
          // 加入失败（可能房间已关闭）
        });
      });
    }
  }, [roomId, hasJoined, fetchRoomById, joinRoomById, fetchTransfers]);

  // 定时刷新
  useEffect(() => {
    if (!currentRoom || currentRoom.status !== 'active') return;

    const interval = setInterval(() => {
      fetchRoomById(roomId);
      fetchTransfers();
    }, 5000);

    return () => clearInterval(interval);
  }, [roomId, currentRoom, fetchRoomById, fetchTransfers]);

  const handleMemberClick = (member: RoomMember) => {
    if (!currentRoom) return;
    // 点击自己时打开昵称编辑弹窗
    if (member.user_id === user?.id) {
      setShowNicknameEdit(true);
      return;
    }
    // 点击别人记分需要至少2人
    if (currentRoom.members.length < 2) return;
    setSelectedWinner(member);
  };

  const handleTransferScore = async (amount: number) => {
    if (!selectedWinner || !user) return;
    // 当前用户作为输家（失分方），被点击者作为赢家（得分方）
    await transferScore(user.id, selectedWinner.user_id, amount);
  };

  const handleLeave = async () => {
    try {
      await leaveRoom();
      router.replace('/home');
    } catch {
      // Error shown in store
    }
  };

  const handleSettle = async () => {
    try {
      const result = await settleRoom();
      setSettlementResult(result);
      setShowSettleConfirm(false);
    } catch {
      // Error shown in store
    }
  };

  const isOwner = currentRoom?.owner_id === user?.id;
  const isSettled = currentRoom?.status === 'settled';

  if (isLoading && !currentRoom) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500" />
      </div>
    );
  }

  // 房间已结算
  if (isSettled) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4">
        <div className="text-center">
          <p className="text-xl font-semibold text-gray-700 mb-2">房间已结算</p>
          <p className="text-gray-500 mb-6">该房间已结束，无法加入</p>
          <Button onClick={() => router.replace('/home')}>返回首页</Button>
        </div>
      </div>
    );
  }

  if (!currentRoom) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4">
        <p className="text-gray-500 mb-4">房间不存在</p>
        <Button onClick={() => router.replace('/home')}>返回首页</Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      <NicknameSetupModal isOpen={needsNickname} />

      {/* Header */}
      <div className="bg-white border-b px-4 py-3 flex items-center justify-between sticky top-0 z-10">
        <div>
          <h1 className="text-lg font-semibold">
            {currentRoom.name || `房间 ${currentRoom.code}`}
          </h1>
          <p className="text-xs text-gray-400">{fortuneSlogan}</p>
        </div>
        <button
          onClick={() => setShowQRCode(true)}
          className="p-2 hover:bg-gray-100 rounded-lg"
        >
          <Share2 className="w-5 h-5" />
        </button>
      </div>

      {/* Members */}
      <div className="bg-white mb-2">
        <div className="px-4 py-2 border-b">
          <h2 className="text-sm font-medium text-gray-500">
            玩家 ({currentRoom.members.length}人) - 点击头像给对方加分
          </h2>
        </div>
        <MemberList
          members={currentRoom.members}
          currentUserId={user?.id || ''}
          onMemberClick={handleMemberClick}
        />
      </div>

      {/* Transfers */}
      <div className="bg-white">
        <div className="px-4 py-2 border-b">
          <h2 className="text-sm font-medium text-gray-500">记录</h2>
        </div>
        <div className="p-4">
          <TransferList transfers={transfers} />
        </div>
      </div>

      {/* Bottom Actions */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t p-4 flex gap-3">
        {isOwner ? (
          <Button
            variant="danger"
            className="flex-1"
            onClick={() => setShowSettleConfirm(true)}
          >
            <CheckCircle className="w-4 h-4 mr-2" />
            结算
          </Button>
        ) : (
          <Button
            variant="secondary"
            className="flex-1"
            onClick={() => setShowLeaveConfirm(true)}
          >
            <LogOut className="w-4 h-4 mr-2" />
            退出房间
          </Button>
        )}
      </div>

      {/* Score Transfer Modal */}
      {selectedWinner && (
        <ScoreTransferModal
          isOpen={!!selectedWinner}
          onClose={() => setSelectedWinner(null)}
          winner={selectedWinner}
          onConfirm={handleTransferScore}
        />
      )}

      {/* Nickname Edit Modal */}
      <NicknameEditModal
        isOpen={showNicknameEdit}
        onClose={() => setShowNicknameEdit(false)}
        currentNickname={user?.nickname || ''}
      />

      {/* QR Code Modal */}
      <Modal isOpen={showQRCode} onClose={() => setShowQRCode(false)} title="邀请牌友">
        <div className="flex justify-center">
          <QRCodeDisplay roomId={currentRoom.id} roomCode={currentRoom.code} />
        </div>
      </Modal>

      {/* Leave Confirm Modal */}
      <Modal isOpen={showLeaveConfirm} onClose={() => setShowLeaveConfirm(false)} title="退出房间">
        <div className="space-y-4">
          <p className="text-gray-600">确定要退出房间吗？退出后可以重新扫码加入。</p>
          <div className="flex gap-3">
            <Button
              variant="secondary"
              className="flex-1"
              onClick={() => setShowLeaveConfirm(false)}
            >
              取消
            </Button>
            <Button
              variant="danger"
              className="flex-1"
              onClick={handleLeave}
              loading={isLoading}
            >
              确定退出
            </Button>
          </div>
        </div>
      </Modal>

      {/* Settle Confirm Modal */}
      <Modal isOpen={showSettleConfirm} onClose={() => setShowSettleConfirm(false)} title="结算房间">
        <div className="space-y-4">
          <p className="text-gray-600">
            结算后房间将关闭，所有玩家的战绩将被记录。确定要结算吗？
          </p>
          <div className="flex gap-3">
            <Button
              variant="secondary"
              className="flex-1"
              onClick={() => setShowSettleConfirm(false)}
            >
              取消
            </Button>
            <Button
              variant="danger"
              className="flex-1"
              onClick={handleSettle}
              loading={isLoading}
            >
              确定结算
            </Button>
          </div>
        </div>
      </Modal>

      {/* Settlement Result Modal */}
      <Modal
        isOpen={!!settlementResult}
        onClose={() => {
          setSettlementResult(null);
          router.replace('/home');
        }}
        title="结算结果"
      >
        {settlementResult && (
          <div className="space-y-4">
            {settlementResult.rankings.map((ranking, index) => (
              <div
                key={ranking.user_id}
                className="flex items-center justify-between p-3 bg-gray-50 rounded-xl"
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`
                      w-8 h-8 rounded-full flex items-center justify-center font-bold text-white
                      ${index === 0 ? 'bg-yellow-500' : index === 1 ? 'bg-gray-400' : index === 2 ? 'bg-orange-400' : 'bg-gray-300'}
                    `}
                  >
                    {ranking.rank}
                  </span>
                  <span className="font-medium">{ranking.nickname}</span>
                </div>
                <span
                  className={`text-lg font-bold ${
                    ranking.final_score > 0
                      ? 'text-green-500'
                      : ranking.final_score < 0
                      ? 'text-red-500'
                      : 'text-gray-500'
                  }`}
                >
                  {ranking.final_score > 0 ? '+' : ''}
                  {ranking.final_score}
                </span>
              </div>
            ))}
            <Button
              className="w-full"
              onClick={() => {
                setSettlementResult(null);
                router.replace('/home');
              }}
            >
              返回首页
            </Button>
          </div>
        )}
      </Modal>

      {/* Error Toast */}
      {error && (
        <div className="fixed top-16 left-4 right-4 bg-red-500 text-white p-3 rounded-xl shadow-lg z-50">
          {error}
        </div>
      )}
    </div>
  );
}
