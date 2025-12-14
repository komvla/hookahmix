import { Badge } from '@/components/ui/badge';
import { Check, X } from 'lucide-react';

interface AvailabilityBadgeProps {
  isAvailable: boolean;
}

export function AvailabilityBadge({ isAvailable }: AvailabilityBadgeProps) {
  return (
    <Badge 
      variant={isAvailable ? 'default' : 'destructive'}
      className={`flex items-center gap-1 ${
        isAvailable 
          ? 'bg-[#10B981] hover:bg-[#10B981]/90' 
          : 'bg-[#EF4444] hover:bg-[#EF4444]/90'
      }`}
    >
      {isAvailable ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />}
      <span>{isAvailable ? 'Доступен' : 'Недоступен'}</span>
    </Badge>
  );
}