'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useRoomStore } from '@/stores/roomStore';

export default function CreateRoomPage() {
  const router = useRouter();
  const { createRoom, isLoading, error } = useRoomStore();

  useEffect(() => {
    // 自动创建房间
    const doCreate = async () => {
      try {
        const room = await createRoom();
        // 跳转到房间页面（使用房间ID）
        router.replace(`/room/${room.id}`);
      } catch (err) {
        // 创建失败，返回首页
        router.replace('/home');
      }
    };
    doCreate();
  }, []);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mb-4" />
      <p className="text-gray-500">正在创建房间...</p>
      {error && (
        <p className="text-red-500 mt-2">{error}</p>
      )}
    </div>
  );
}
