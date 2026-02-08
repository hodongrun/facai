'use client';

import { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { config } from '@/config';
import { Copy, Check } from 'lucide-react';

interface QRCodeDisplayProps {
  roomId: string;
  roomCode: string;
  size?: number;
}

export default function QRCodeDisplay({ roomId, roomCode, size = 180 }: QRCodeDisplayProps) {
  const joinUrl = `${config.baseUrl}/room/${roomId}`;
  const [copied, setCopied] = useState(false);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(joinUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback for older browsers
      const textArea = document.createElement('textarea');
      textArea.value = joinUrl;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="flex flex-col items-center p-6 bg-white rounded-2xl shadow-lg">
      <QRCodeSVG
        value={joinUrl}
        size={size}
        level="H"
        includeMargin
        className="rounded-lg"
      />
      <div className="mt-4 text-center">
        <p className="text-sm text-gray-500">房间码</p>
        <p className="text-2xl font-bold tracking-widest text-gray-800">{roomCode}</p>
      </div>
      <p className="mt-2 text-xs text-gray-400">扫描二维码加入房间</p>

      {/* 分割线 */}
      <div className="w-full border-t border-gray-200 my-4" />

      {/* 复制链接按钮 */}
      <button
        onClick={handleCopyLink}
        className="flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
      >
        {copied ? (
          <>
            <Check className="w-4 h-4 text-green-500" />
            <span className="text-sm text-green-500">链接已复制</span>
          </>
        ) : (
          <>
            <Copy className="w-4 h-4 text-gray-600" />
            <span className="text-sm text-gray-600">复制链接分享</span>
          </>
        )}
      </button>
      <p className="mt-2 text-xs text-gray-400">点击复制房间链接，发送给好友</p>
    </div>
  );
}
