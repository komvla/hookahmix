import { useState, useEffect } from 'react';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Checkbox } from '@/components/ui/checkbox';
import { Separator } from '@/components/ui/separator';
import { Filter, X } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { mockTags, mockCategories, mockProfiles } from '@/lib/mockData';
import type { MixFilters, Tag, Profile } from '@/lib/types';

interface FilterDrawerProps {
  filters: MixFilters;
  onFiltersChange: (filters: MixFilters) => void;
}

export function FilterDrawer({ filters, onFiltersChange }: FilterDrawerProps) {
  const [categories, setCategories] = useState<Tag[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [creators, setCreators] = useState<Profile[]>([]);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    loadFilterOptions();
  }, []);

  const loadFilterOptions = async () => {
    if (!isSupabaseConfigured) {
      // Use mock data
      setCategories(mockCategories);
      setTags(mockTags);
      setCreators(mockProfiles);
      return;
    }

    // Load from Supabase
    const { data: categoriesData } = await supabase
      .from('tags')
      .select('*')
      .eq('type', 'category')
      .order('label');
    
    if (categoriesData) setCategories(categoriesData);

    const { data: tagsData } = await supabase
      .from('tags')
      .select('*')
      .eq('type', 'tag')
      .order('label');
    
    if (tagsData) setTags(tagsData);

    const { data: creatorsData } = await supabase
      .from('profiles')
      .select('*')
      .order('display_name');
    
    if (creatorsData) setCreators(creatorsData);
  };

  const handleCreatorRoleChange = (value: string) => {
    onFiltersChange({
      ...filters,
      creatorRole: value === 'all' ? null : (value as 'staff' | 'guest'),
      creatorId: null,
    });
  };

  const handleCreatorChange = (creatorId: string) => {
    onFiltersChange({
      ...filters,
      creatorId: creatorId === 'all' ? null : creatorId,
    });
  };

  const handleAvailabilityChange = (value: string) => {
    onFiltersChange({
      ...filters,
      isAvailable: value === 'all' ? null : value === 'available',
    });
  };

  const handleCategoryToggle = (slug: string) => {
    const newCategories = filters.categorySlugs.includes(slug)
      ? filters.categorySlugs.filter(s => s !== slug)
      : [...filters.categorySlugs, slug];
    
    onFiltersChange({
      ...filters,
      categorySlugs: newCategories,
    });
  };

  const handleTagToggle = (slug: string) => {
    const newTags = filters.tagSlugs.includes(slug)
      ? filters.tagSlugs.filter(s => s !== slug)
      : [...filters.tagSlugs, slug];
    
    onFiltersChange({
      ...filters,
      tagSlugs: newTags,
    });
  };

  const clearFilters = () => {
    onFiltersChange({
      sortMode: filters.sortMode,
      creatorRole: null,
      creatorId: null,
      isAvailable: null,
      categorySlugs: [],
      tagSlugs: [],
    });
  };

  const hasActiveFilters = 
    filters.creatorRole !== null ||
    filters.creatorId !== null ||
    filters.isAvailable !== null ||
    filters.categorySlugs.length > 0 ||
    filters.tagSlugs.length > 0;

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger asChild>
        <Button 
          variant="outline" 
          className="bg-[#1A1A1A] border-[#2A2A2A] text-white hover:bg-[#2A2A2A] hover:text-[#D4AF37] relative"
        >
          <Filter className="w-4 h-4 mr-2" />
          Фильтры
          {hasActiveFilters && (
            <span className="absolute -top-1 -right-1 w-3 h-3 bg-[#D4AF37] rounded-full" />
          )}
        </Button>
      </SheetTrigger>
      <SheetContent className="bg-[#0F0F0F] border-l border-[#2A2A2A] overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="text-white flex items-center justify-between">
            Фильтры
            {hasActiveFilters && (
              <Button
                variant="ghost"
                size="sm"
                onClick={clearFilters}
                className="text-[#A0A0A0] hover:text-[#D4AF37]"
              >
                <X className="w-4 h-4 mr-1" />
                Очистить
              </Button>
            )}
          </SheetTitle>
          <SheetDescription className="text-[#A0A0A0]">
            Настройте параметры для поиска миксов
          </SheetDescription>
        </SheetHeader>

        <div className="space-y-6 mt-6">
          {/* Creator Role */}
          <div className="space-y-3">
            <Label className="text-white font-semibold">Тип создателя</Label>
            <RadioGroup 
              value={filters.creatorRole || 'all'} 
              onValueChange={handleCreatorRoleChange}
            >
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="all" id="role-all" className="border-[#D4AF37] text-[#D4AF37]" />
                <Label htmlFor="role-all" className="text-[#A0A0A0] cursor-pointer">Все</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="staff" id="role-staff" className="border-[#D4AF37] text-[#D4AF37]" />
                <Label htmlFor="role-staff" className="text-[#A0A0A0] cursor-pointer">Мастера (Staff)</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="guest" id="role-guest" className="border-[#D4AF37] text-[#D4AF37]" />
                <Label htmlFor="role-guest" className="text-[#A0A0A0] cursor-pointer">Гости</Label>
              </div>
            </RadioGroup>
          </div>

          <Separator className="bg-[#2A2A2A]" />

          {/* Specific Creator */}
          {creators.length > 0 && (
            <>
              <div className="space-y-3">
                <Label className="text-white font-semibold">Автор</Label>
                <RadioGroup 
                  value={filters.creatorId || 'all'} 
                  onValueChange={handleCreatorChange}
                >
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="all" id="creator-all" className="border-[#D4AF37] text-[#D4AF37]" />
                    <Label htmlFor="creator-all" className="text-[#A0A0A0] cursor-pointer">Все авторы</Label>
                  </div>
                  {creators.map((creator) => (
                    <div key={creator.id} className="flex items-center space-x-2">
                      <RadioGroupItem 
                        value={creator.id} 
                        id={`creator-${creator.id}`}
                        className="border-[#D4AF37] text-[#D4AF37]"
                      />
                      <Label 
                        htmlFor={`creator-${creator.id}`} 
                        className="text-[#A0A0A0] cursor-pointer"
                      >
                        {creator.display_name} ({creator.role === 'staff' ? 'Staff' : 'Guest'})
                      </Label>
                    </div>
                  ))}
                </RadioGroup>
              </div>

              <Separator className="bg-[#2A2A2A]" />
            </>
          )}

          {/* Availability */}
          <div className="space-y-3">
            <Label className="text-white font-semibold">Доступность</Label>
            <RadioGroup 
              value={filters.isAvailable === null ? 'all' : filters.isAvailable ? 'available' : 'unavailable'} 
              onValueChange={handleAvailabilityChange}
            >
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="all" id="avail-all" className="border-[#D4AF37] text-[#D4AF37]" />
                <Label htmlFor="avail-all" className="text-[#A0A0A0] cursor-pointer">Все</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="available" id="avail-yes" className="border-[#D4AF37] text-[#D4AF37]" />
                <Label htmlFor="avail-yes" className="text-[#A0A0A0] cursor-pointer">Доступен</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="unavailable" id="avail-no" className="border-[#D4AF37] text-[#D4AF37]" />
                <Label htmlFor="avail-no" className="text-[#A0A0A0] cursor-pointer">Недоступен</Label>
              </div>
            </RadioGroup>
          </div>

          <Separator className="bg-[#2A2A2A]" />

          {/* Categories */}
          {categories.length > 0 && (
            <>
              <div className="space-y-3">
                <Label className="text-white font-semibold">Категории</Label>
                <div className="space-y-2">
                  {categories.map((category) => (
                    <div key={category.id} className="flex items-center space-x-2">
                      <Checkbox
                        id={`cat-${category.slug}`}
                        checked={filters.categorySlugs.includes(category.slug)}
                        onCheckedChange={() => handleCategoryToggle(category.slug)}
                        className="border-[#D4AF37] data-[state=checked]:bg-[#D4AF37] data-[state=checked]:text-[#0F0F0F]"
                      />
                      <Label 
                        htmlFor={`cat-${category.slug}`} 
                        className="text-[#A0A0A0] cursor-pointer"
                      >
                        {category.label}
                      </Label>
                    </div>
                  ))}
                </div>
              </div>

              <Separator className="bg-[#2A2A2A]" />
            </>
          )}

          {/* Tags */}
          {tags.length > 0 && (
            <div className="space-y-3">
              <Label className="text-white font-semibold">Теги</Label>
              <div className="space-y-2">
                {tags.map((tag) => (
                  <div key={tag.id} className="flex items-center space-x-2">
                    <Checkbox
                      id={`tag-${tag.slug}`}
                      checked={filters.tagSlugs.includes(tag.slug)}
                      onCheckedChange={() => handleTagToggle(tag.slug)}
                      className="border-[#D4AF37] data-[state=checked]:bg-[#D4AF37] data-[state=checked]:text-[#0F0F0F]"
                    />
                    <Label 
                      htmlFor={`tag-${tag.slug}`} 
                      className="text-[#A0A0A0] cursor-pointer"
                    >
                      {tag.label}
                    </Label>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}