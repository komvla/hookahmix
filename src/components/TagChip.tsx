import { Badge } from '@/components/ui/badge';
import type { TagInfo } from '@/lib/types';

interface TagChipProps {
  tag: TagInfo;
  onClick?: () => void;
  selected?: boolean;
}

export function TagChip({ tag, onClick, selected = false }: TagChipProps) {
  return (
    <Badge 
      variant="outline"
      className={`cursor-pointer transition-all duration-200 ${
        selected
          ? 'bg-[#D4AF37] text-[#0F0F0F] border-[#D4AF37]'
          : 'bg-[#1A1A1A] text-[#A0A0A0] border-[#2A2A2A] hover:bg-[#2A2A2A] hover:text-white'
      }`}
      onClick={onClick}
    >
      {tag.label}
    </Badge>
  );
}