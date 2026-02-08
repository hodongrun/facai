'use client';

import type { ScoreTransfer } from '@/types';
import { ArrowRight, Undo2 } from 'lucide-react';

interface TransferItemProps {
  transfer: ScoreTransfer;
  onRevoke?: () => void;
  canRevoke?: boolean;
}

export default function TransferItem({ transfer, onRevoke, canRevoke }: TransferItemProps) {
  return (
    <div className="flex items-center justify-between py-3 px-4 bg-white rounded-xl">
      <div className="flex items-center gap-2 flex-1 min-w-0">
        <span className="text-red-500 font-medium truncate">{transfer.loser_name}</span>
        <ArrowRight className="w-4 h-4 text-gray-400 flex-shrink-0" />
        <span className="text-green-500 font-medium truncate">{transfer.winner_name}</span>
      </div>

      <div className="flex items-center gap-3 flex-shrink-0">
        <span className="font-bold text-gray-900">{transfer.amount}</span>
        {canRevoke && onRevoke && (
          <button
            onClick={onRevoke}
            className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
            title="撤销"
          >
            <Undo2 className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
}
