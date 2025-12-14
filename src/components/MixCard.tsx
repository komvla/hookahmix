import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { LikeButton } from './LikeButton';
import type { Mix } from '@/lib/types';

interface MixCardProps {
  mix: Mix;
  onLikeChange?: (mixId: string, newCount: number, isLiked: boolean) => void;
  isLiked?: boolean;
}

export function MixCard({ mix, onLikeChange, isLiked = false }: MixCardProps) {
  const handleLikeChange = (newCount: number, newIsLiked: boolean) => {
    onLikeChange?.(mix.id, newCount, newIsLiked);
  };

  return (
    <Card className="bg-[#1A1A1A] border-[#2A2A2A] hover:border-[#D4AF37] transition-all duration-300 hover:shadow-lg hover:shadow-[#D4AF37]/20">
      <CardHeader>
        <div className="flex items-center gap-3 mb-3">
          <Avatar className="w-10 h-10 border-2 border-[#D4AF37]">
            <AvatarImage src={mix.profile?.avatar_url || undefined} />
            <AvatarFallback className="bg-[#D4AF37] text-[#0F0F0F] font-semibold">
              {mix.profile?.username?.[0]?.toUpperCase() || 'U'}
            </AvatarFallback>
          </Avatar>
          <div>
            <p className="font-semibold text-white">{mix.profile?.username || 'Anonymous'}</p>
            <p className="text-xs text-gray-400">
              {new Date(mix.created_at).toLocaleDateString('ru-RU')}
            </p>
          </div>
        </div>
        <h3 className="text-xl font-bold text-white mb-2">{mix.name}</h3>
        {mix.description && (
          <p className="text-gray-400 text-sm line-clamp-2">{mix.description}</p>
        )}
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Category */}
        {mix.category && (
          <div>
            <p className="text-xs text-gray-500 mb-1">Категория</p>
            <Badge variant="outline" className="bg-[#2A2A2A] text-[#D4AF37] border-[#D4AF37]">
              {mix.category.name}
            </Badge>
          </div>
        )}

        {/* Tobaccos */}
        {mix.tobaccos && mix.tobaccos.length > 0 && (
          <div>
            <p className="text-xs text-gray-500 mb-2">Табаки</p>
            <div className="space-y-2">
              {mix.tobaccos.map((tobacco) => (
                <div
                  key={tobacco.id}
                  className="bg-[#0F0F0F] p-2 rounded-lg border border-[#2A2A2A]"
                >
                  <p className="text-sm font-semibold text-white">{tobacco.name}</p>
                  <p className="text-xs text-gray-400">
                    {tobacco.brand} • {tobacco.flavor_profile}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tags */}
        {mix.tags && mix.tags.length > 0 && (
          <div>
            <p className="text-xs text-gray-500 mb-2">Теги</p>
            <div className="flex flex-wrap gap-2">
              {mix.tags.map((tag) => (
                <Badge
                  key={tag.id}
                  variant="secondary"
                  className="bg-[#0F0F0F] text-gray-300 border border-[#2A2A2A]"
                >
                  {tag.name}
                </Badge>
              ))}
            </div>
          </div>
        )}
      </CardContent>

      <CardFooter>
        <LikeButton
          mixId={mix.id}
          initialLikeCount={mix.like_count}
          initialIsLiked={isLiked}
          onLikeChange={handleLikeChange}
        />
      </CardFooter>
    </Card>
  );
}