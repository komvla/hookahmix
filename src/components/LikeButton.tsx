import { useState, useEffect, useMemo } from 'react';
import { Heart } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type { LikeResponse, UnlikeResponse } from '@/lib/types';

function getOrCreateDeviceId() {
  const key = 'device_id';
  const existing = localStorage.getItem(key);
  if (existing) return existing;
  const id = crypto.randomUUID();
  localStorage.setItem(key, id);
  return id;
}

export function LikeButton({
  mixId,
  initialLikeCount,
  initialIsLiked = false,
  onLikeChange,
}: {
  mixId: string;
  initialLikeCount: number;
  initialIsLiked?: boolean;
  onLikeChange?: (newCount: number, isLiked: boolean) => void;
}) {
  const [likeCount, setLikeCount] = useState(initialLikeCount);
  const [isLiked, setIsLiked] = useState(initialIsLiked);
  const [isLoading, setIsLoading] = useState(false);

  const deviceId = useMemo(() => getOrCreateDeviceId(), []);

  useEffect(() => setIsLiked(initialIsLiked), [initialIsLiked]);

  const handleLike = async () => {
    if (isLoading) return;

    const wasLiked = isLiked;
    const prev = likeCount;

    const nextLiked = !wasLiked;
    const nextCount = wasLiked ? Math.max(0, likeCount - 1) : likeCount + 1;

    setIsLiked(nextLiked);
    setLikeCount(nextCount);
    setIsLoading(true);

    if (!isSupabaseConfigured) {
      toast.success(nextLiked ? 'Лайк добавлен! (Демо режим)' : 'Лайк удален! (Демо режим)');
      onLikeChange?.(nextCount, nextLiked);
      setIsLoading(false);
      return;
    }

    try {
    const fn = wasLiked ? 'app_8506c_unlike_mix' : 'app_8506c_like_mix';
    const { data, error } = await supabase.functions.invoke(fn, {
      body: { mix_id: mixId },
      headers: { 'x-device-id': deviceId },
    });

      if (error) throw error;

      const response = data as LikeResponse | UnlikeResponse | undefined;
      const serverCount =
        typeof response?.like_count === 'number' ? response.like_count : nextCount;

      // Handle already liked case
      if (response && 'already_liked' in response && response.already_liked) {
        toast.info('Вы уже лайкали этот микс');
        setIsLiked(true);
        setLikeCount(serverCount);
        onLikeChange?.(serverCount, true);
        return;
      }

      // Unlike может вернуть not_liked
      if (response && 'not_liked' in response && response.not_liked) {
        toast.info('Вы еще не лайкали этот микс');
        setIsLiked(wasLiked);
        setLikeCount(prev);
        return;
      }

      toast.success(wasLiked ? 'Лайк удален!' : 'Лайк добавлен!');
      setLikeCount(serverCount);
      onLikeChange?.(serverCount, !wasLiked);
    } catch (e) {
      setIsLiked(wasLiked);
      setLikeCount(prev);
      toast.error('Не удалось обновить лайк. Попробуйте позже.');
      console.error('Like error:', e);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={handleLike}
      disabled={isLoading}
      className={`flex items-center gap-2 transition-all duration-200 ${
        isLiked
          ? 'bg-[#D4AF37] text-[#0F0F0F] border-[#D4AF37] hover:bg-[#D4AF37]/90'
          : 'bg-[#1A1A1A] text-white border-[#2A2A2A] hover:bg-[#2A2A2A]'
      }`}
    >
      <Heart className={`w-4 h-4 transition-all ${isLiked ? 'fill-current scale-110' : ''}`} />
      <span className="font-semibold">{likeCount}</span>
    </Button>
  );
}
