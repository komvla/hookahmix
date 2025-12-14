import { Badge } from '@/components/ui/badge';
import { Crown, User } from 'lucide-react';

interface CreatorBadgeProps {
  role: 'staff' | 'guest';
  name: string;
}

export function CreatorBadge({ role, name }: CreatorBadgeProps) {
  const isStaff = role === 'staff';
  
  return (
    <Badge 
      variant={isStaff ? 'default' : 'secondary'}
      className={`flex items-center gap-1.5 ${
        isStaff 
          ? 'bg-[#D4AF37] text-[#0F0F0F] hover:bg-[#D4AF37]/90' 
          : 'bg-[#2A2A2A] text-white hover:bg-[#2A2A2A]/90'
      }`}
    >
      {isStaff ? <Crown className="w-3 h-3" /> : <User className="w-3 h-3" />}
      <span className="font-semibold">{name}</span>
    </Badge>
  );
}