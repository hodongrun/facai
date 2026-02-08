'use client';

import { useState, useEffect } from 'react';
import Modal from '@/components/ui/Modal';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import { useUserStore } from '@/stores/userStore';

interface NicknameEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentNickname: string;
}

export default function NicknameEditModal({ isOpen, onClose, currentNickname }: NicknameEditModalProps) {
  const [nickname, setNickname] = useState(currentNickname);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const updateNickname = useUserStore((state) => state.updateNickname);

  useEffect(() => {
    if (isOpen) {
      setNickname(currentNickname);
      setError('');
    }
  }, [isOpen, currentNickname]);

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

    if (nickname.trim() === currentNickname) {
      onClose();
      return;
    }

    setLoading(true);
    setError('');

    try {
      await updateNickname(nickname.trim());
      onClose();
    } catch (err) {
      setError('修改失败，请重试');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="修改昵称">
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          value={nickname}
          onChange={(e) => setNickname(e.target.value)}
          placeholder="输入新昵称"
          maxLength={20}
          error={error}
          autoFocus
        />

        <div className="flex gap-3">
          <Button
            type="button"
            variant="secondary"
            className="flex-1"
            onClick={onClose}
          >
            取消
          </Button>
          <Button
            type="submit"
            className="flex-1"
            loading={loading}
            disabled={!nickname.trim()}
          >
            保存
          </Button>
        </div>
      </form>
    </Modal>
  );
}
