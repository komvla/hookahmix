import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { SortMode } from '@/lib/types';

interface SortDropdownProps {
  value: SortMode;
  onChange: (value: SortMode) => void;
}

const sortOptions: { value: SortMode; label: string }[] = [
  { value: 'new', label: 'Новые' },
  { value: 'most_liked', label: 'Самые популярные' },
  { value: 'top_week', label: 'Топ недели' },
  { value: 'top_month', label: 'Топ месяца' },
  { value: 'top_all_time', label: 'Топ за все время' },
];

export function SortDropdown({ value, onChange }: SortDropdownProps) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="w-[220px] bg-[#1A1A1A] border-[#2A2A2A] text-white focus:ring-[#D4AF37] focus:border-[#D4AF37]">
        <SelectValue placeholder="Сортировка" />
      </SelectTrigger>
      <SelectContent className="bg-[#1A1A1A] border-[#2A2A2A]">
        {sortOptions.map((option) => (
          <SelectItem 
            key={option.value} 
            value={option.value}
            className="text-white focus:bg-[#2A2A2A] focus:text-[#D4AF37]"
          >
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}