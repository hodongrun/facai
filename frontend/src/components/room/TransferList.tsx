'use client';

import type { ReactNode } from 'react';
import type { ScoreTransfer } from '@/types';
import TransferItem from './TransferItem';

interface TransferListProps {
  transfers: ScoreTransfer[];
  onRevoke?: (transferId: string) => void;
  canRevoke?: boolean;
}

// 时间间隔阈值（毫秒）：5分钟
const TIME_GAP_THRESHOLD = 5 * 60 * 1000;

// 格式化时间显示
function formatTimeLabel(date: Date): string {
  const now = new Date();
  const isToday = date.toDateString() === now.toDateString();
  const isThisYear = date.getFullYear() === now.getFullYear();

  const hours = date.getHours().toString().padStart(2, '0');
  const minutes = date.getMinutes().toString().padStart(2, '0');
  const timeStr = `${hours}:${minutes}`;

  if (isToday) {
    return timeStr;
  }

  const month = date.getMonth() + 1;
  const day = date.getDate();

  if (isThisYear) {
    return `${month}月${day}日 ${timeStr}`;
  }

  return `${date.getFullYear()}年${month}月${day}日 ${timeStr}`;
}

// 时间分隔组件
function TimeSeparator({ time }: { time: string }) {
  return (
    <div className="flex justify-center py-2">
      <span className="text-xs text-gray-400 bg-gray-100 px-3 py-1 rounded-full">
        {time}
      </span>
    </div>
  );
}

export default function TransferList({ transfers, onRevoke, canRevoke }: TransferListProps) {
  if (transfers.length === 0) {
    return (
      <div className="text-center py-8 text-gray-400">
        暂无记录
      </div>
    );
  }

  // 按时间倒序排序
  const sortedTransfers = [...transfers].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );

  // 构建带时间分隔的列表
  const items: ReactNode[] = [];
  let lastTime: Date | null = null;

  sortedTransfers.forEach((transfer, index) => {
    const currentTime = new Date(transfer.created_at);

    // 判断是否需要插入时间分隔
    const shouldShowTime =
      lastTime === null || // 第一条记录
      lastTime.getTime() - currentTime.getTime() > TIME_GAP_THRESHOLD; // 时间间隔超过阈值

    if (shouldShowTime) {
      items.push(
        <TimeSeparator key={`time-${index}`} time={formatTimeLabel(currentTime)} />
      );
    }

    items.push(
      <TransferItem
        key={transfer.id}
        transfer={transfer}
        onRevoke={onRevoke ? () => onRevoke(transfer.id) : undefined}
        canRevoke={canRevoke}
      />
    );

    lastTime = currentTime;
  });

  return (
    <div className="space-y-2">
      {items}
    </div>
  );
}
