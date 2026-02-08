'use client';

import { useState } from 'react';
import Modal from '@/components/ui/Modal';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import { useUserStore } from '@/stores/userStore';

interface NicknameSetupModalProps {
  isOpen: boolean;
}

export default function NicknameSetupModal({ isOpen }: NicknameSetupModalProps) {
  const [nickname, setNickname] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const updateNickname = useUserStore((state) => state.updateNickname);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!nickname.trim()) {
      setError('请输入昵称');
      return;
    }

    if (nickname.trim().length > 20) {
      setError('昵称不能超过20个字符');
      return;
    }

    setLoading(true);
    setError('');

    try {
      await updateNickname(nickname.trim());
    } catch (err) {
      setError('设置失败，请重试');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={() => {}} title="设置昵称" showClose={false}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="text-gray-600 text-sm">
          欢迎使用记分工具！请先设置你的昵称，方便牌友识别你。
        </p>

        <Input
          value={nickname}
          onChange={(e) => setNickname(e.target.value)}
          placeholder="输入你的昵称"
          maxLength={20}
          error={error}
          autoFocus
        />

        <Button
          type="submit"
          className="w-full"
          loading={loading}
          disabled={!nickname.trim()}
        >
          开始使用
        </Button>
      </form>
    </Modal>
  );
}
