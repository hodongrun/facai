'use client';

import { useState } from 'react';
import type { RoomMember } from '@/types';
import Modal from '@/components/ui/Modal';
import Avatar from '@/components/ui/Avatar';
import Button from '@/components/ui/Button';

interface ScoreTransferModalProps {
  isOpen: boolean;
  onClose: () => void;
  winner: RoomMember;
  onConfirm: (amount: number) => Promise<void>;
}

export default function ScoreTransferModal({
  isOpen,
  onClose,
  winner,
  onConfirm,
}: ScoreTransferModalProps) {
  const [amount, setAmount] = useState<string>('');
  const [loading, setLoading] = useState(false);

  const quickAmounts = [1, 2, 3, 5, 10];

  const handleConfirm = async () => {
    if (!amount || parseInt(amount) <= 0) return;

    setLoading(true);
    try {
      await onConfirm(parseInt(amount, 10));
      handleClose();
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setAmount('');
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="记分">
      <div className="space-y-6">
        {/* Winner info */}
        <div className="text-center">
          <p className="text-sm text-gray-500 mb-2">给 TA 加分</p>
          <div className="flex flex-col items-center">
            <Avatar src={winner.avatar_url} name={winner.nickname} size="lg" />
            <span className="mt-2 font-medium">{winner.nickname}</span>
          </div>
        </div>

        {/* Input score */}
        <div>
          <p className="text-sm text-gray-500 mb-2">输入分数</p>
          <input
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="输入分数"
            className="w-full px-4 py-3 text-lg text-center border rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            min="1"
          />
          <div className="flex gap-2 mt-3">
            {quickAmounts.map((num) => (
              <button
                key={num}
                className="flex-1 py-2 text-sm bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
                onClick={() => setAmount(num.toString())}
              >
                {num}
              </button>
            ))}
          </div>
        </div>

        {/* Confirm button */}
        <Button
          onClick={handleConfirm}
          disabled={!amount || parseInt(amount) <= 0}
          loading={loading}
          className="w-full"
        >
          确认记分
        </Button>
      </div>
    </Modal>
  );
}
