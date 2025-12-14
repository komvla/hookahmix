import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { mockProfiles, mockTags, mockCategories } from '@/lib/mockData';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { Loader2, Lock, Plus, Trash2, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import type { Profile, Tag, Category } from '@/lib/types';

const MASTER_PASSWORD = 'dostupkjoycasino777';

interface TobaccoInput {
  id: string;
  name: string;
  brand: string;
  amount_percent: number;
}

export default function MasterDashboard() {
  const navigate = useNavigate();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Form state
  const [title, setTitle] = useState('');
  const [profileId, setProfileId] = useState('');
  const [newProfileName, setNewProfileName] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [tobaccos, setTobaccos] = useState<TobaccoInput[]>([
    { id: '1', name: '', brand: '', amount_percent: 0 }
  ]);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);

  // Data
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    if (!isSupabaseConfigured) {
      setProfiles(mockProfiles);
      setTags(mockTags);
      setCategories(mockCategories);
      return;
    }

    try {
      const { data: profilesData } = await supabase
        .from('app_8506c_profiles')
        .select('*')
        .order('username');
      if (profilesData) setProfiles(profilesData);

      const { data: tagsData } = await supabase
        .from('app_8506c_tags')
        .select('*')
        .order('name');
      if (tagsData) setTags(tagsData);

      const { data: categoriesData } = await supabase
        .from('app_8506c_categories')
        .select('*')
        .order('name');
      if (categoriesData) setCategories(categoriesData);
    } catch (error) {
      console.error('Error loading data:', error);
      // Fallback to mock data
      setProfiles(mockProfiles);
      setTags(mockTags);
      setCategories(mockCategories);
    }
  };

  const handleLogin = () => {
    if (password === MASTER_PASSWORD) {
      setIsAuthenticated(true);
      toast.success('Доступ разрешен');
    } else {
      toast.error('Неверный пароль');
    }
  };

  const addTobacco = () => {
    setTobaccos([...tobaccos, { id: Date.now().toString(), name: '', brand: '', amount_percent: 0 }]);
  };

  const removeTobacco = (id: string) => {
    setTobaccos(tobaccos.filter(t => t.id !== id));
  };

  const updateTobacco = (id: string, field: keyof TobaccoInput, value: string | number) => {
    setTobaccos(tobaccos.map(t => t.id === id ? { ...t, [field]: value } : t));
  };

  const handleTagToggle = (tagId: string) => {
    setSelectedTags(prev =>
      prev.includes(tagId) ? prev.filter(id => id !== tagId) : [...prev, tagId]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      // Validation
      if (!title.trim()) {
        toast.error('Введите название микса');
        return;
      }

      if (!profileId && !newProfileName.trim()) {
        toast.error('Выберите автора или создайте нового');
        return;
      }

      const validTobaccos = tobaccos.filter(t => t.name.trim());
      if (validTobaccos.length === 0) {
        toast.error('Добавьте хотя бы один табак');
        return;
      }

      if (!isSupabaseConfigured) {
        // Demo mode - just show success
        toast.success('Микс создан! (Демо режим - данные не сохранены)');
        resetForm();
        return;
      }

      // Create new profile if needed
      let finalProfileId = profileId;
      if (newProfileName.trim()) {
        const { data: newProfile, error: profileError } = await supabase
          .from('app_8506c_profiles')
          .insert({
            username: newProfileName.trim(),
            bio: 'Hookah Master',
          })
          .select()
          .single();

        if (profileError) throw profileError;
        finalProfileId = newProfile.id;
        
        // Reload profiles
        await loadData();
      }

      // Create mix
      const { data: mix, error: mixError } = await supabase
        .from('app_8506c_mixes')
        .insert({
          name: title.trim(),
          profile_id: finalProfileId,
          description: description.trim() || null,
          category_id: categoryId || null,
          like_count: 0,
        })
        .select()
        .single();

      if (mixError) throw mixError;

      // Create tobaccos and link them
      for (const tobacco of validTobaccos) {
        // Check if tobacco exists
        const { data: existingTobacco } = await supabase
          .from('app_8506c_tobaccos')
          .select('id')
          .eq('name', tobacco.name.trim())
          .eq('brand', tobacco.brand.trim() || '')
          .maybeSingle();

        let tobaccoId: string;
        if (!existingTobacco) {
          // Create new tobacco
          const { data: newTobacco, error: tobaccoError } = await supabase
            .from('app_8506c_tobaccos')
            .insert({
              name: tobacco.name.trim(),
              brand: tobacco.brand.trim() || 'Unknown',
              flavor_profile: 'Mixed',
              nicotine_content: 'Medium',
            })
            .select()
            .single();

          if (tobaccoError) throw tobaccoError;
          tobaccoId = newTobacco.id;
        } else {
          tobaccoId = existingTobacco.id;
        }

        // Link tobacco to mix
        const { error: linkError } = await supabase
          .from('app_8506c_mix_tobaccos')
          .insert({
            mix_id: mix.id,
            tobacco_id: tobaccoId,
          });

        if (linkError) throw linkError;
      }

      // Link tags
      if (selectedTags.length > 0) {
        const { error: tagsError } = await supabase
          .from('app_8506c_mix_tags')
          .insert(
            selectedTags.map(tagId => ({
              mix_id: mix.id,
              tag_id: tagId,
            }))
          );

        if (tagsError) throw tagsError;
      }

      toast.success('Микс успешно создан!');
      resetForm();
      
      // Redirect to home after 2 seconds
      setTimeout(() => {
        navigate('/');
      }, 2000);

    } catch (error) {
      console.error('Error creating mix:', error);
      toast.error('Ошибка при создании микса');
    } finally {
      setIsLoading(false);
    }
  };

  const resetForm = () => {
    setTitle('');
    setProfileId('');
    setNewProfileName('');
    setDescription('');
    setCategoryId('');
    setTobaccos([{ id: '1', name: '', brand: '', amount_percent: 0 }]);
    setSelectedTags([]);
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#0F0F0F] flex items-center justify-center p-4">
        <Card className="w-full max-w-md bg-[#1A1A1A] border-[#2A2A2A]">
          <CardHeader>
            <div className="flex items-center justify-center mb-4">
              <Lock className="w-12 h-12 text-[#D4AF37]" />
            </div>
            <CardTitle className="text-2xl text-center text-white">Панель Мастера</CardTitle>
            <CardDescription className="text-center text-[#A0A0A0]">
              Введите пароль для доступа
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="password" className="text-white">Пароль</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleLogin()}
                placeholder="Введите пароль"
                className="bg-[#0F0F0F] border-[#2A2A2A] text-white focus:border-[#D4AF37]"
              />
            </div>
            <Button
              onClick={handleLogin}
              className="w-full bg-[#D4AF37] text-[#0F0F0F] hover:bg-[#D4AF37]/90"
            >
              Войти
            </Button>
            <Button
              variant="outline"
              onClick={() => navigate('/')}
              className="w-full bg-transparent border-[#2A2A2A] text-white hover:bg-[#2A2A2A]"
            >
              Вернуться на главную
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0F0F0F] py-8">
      <div className="container mx-auto px-4 max-w-4xl">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-white mb-2">Панель Мастера</h1>
            <p className="text-[#A0A0A0]">Создание нового микса</p>
          </div>
          <Button
            variant="outline"
            onClick={() => navigate('/')}
            className="bg-transparent border-[#2A2A2A] text-white hover:bg-[#2A2A2A]"
          >
            Вернуться на главную
          </Button>
        </div>

        {!isSupabaseConfigured && (
          <Alert className="mb-8 bg-[#1A1A1A] border-[#D4AF37]">
            <AlertCircle className="h-4 w-4 text-[#D4AF37]" />
            <AlertDescription className="text-[#A0A0A0]">
              Демо режим: Созданные миксы не будут сохранены. Подключите Supabase для полной функциональности.
            </AlertDescription>
          </Alert>
        )}

        <form onSubmit={handleSubmit}>
          <Card className="bg-[#1A1A1A] border-[#2A2A2A]">
            <CardHeader>
              <CardTitle className="text-white">Основная информация</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Title */}
              <div className="space-y-2">
                <Label htmlFor="title" className="text-white">Название микса *</Label>
                <Input
                  id="title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Например: Тропический Рай"
                  className="bg-[#0F0F0F] border-[#2A2A2A] text-white focus:border-[#D4AF37]"
                  required
                />
              </div>

              {/* Profile Selection */}
              <div className="space-y-2">
                <Label htmlFor="profile" className="text-white">Автор</Label>
                <Select value={profileId} onValueChange={setProfileId}>
                  <SelectTrigger className="bg-[#0F0F0F] border-[#2A2A2A] text-white focus:ring-[#D4AF37]">
                    <SelectValue placeholder="Выберите автора" />
                  </SelectTrigger>
                  <SelectContent className="bg-[#1A1A1A] border-[#2A2A2A]">
                    {profiles.map((profile) => (
                      <SelectItem 
                        key={profile.id} 
                        value={profile.id}
                        className="text-white focus:bg-[#2A2A2A] focus:text-[#D4AF37]"
                      >
                        {profile.username}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* New Profile */}
              <div className="space-y-4 p-4 bg-[#0F0F0F] rounded-lg border border-[#2A2A2A]">
                <Label className="text-white">Или создать нового автора</Label>
                <div className="space-y-2">
                  <Input
                    value={newProfileName}
                    onChange={(e) => setNewProfileName(e.target.value)}
                    placeholder="Имя нового автора"
                    className="bg-[#1A1A1A] border-[#2A2A2A] text-white focus:border-[#D4AF37]"
                    disabled={!!profileId}
                  />
                </div>
              </div>

              {/* Category */}
              <div className="space-y-2">
                <Label htmlFor="category" className="text-white">Категория</Label>
                <Select value={categoryId} onValueChange={setCategoryId}>
                  <SelectTrigger className="bg-[#0F0F0F] border-[#2A2A2A] text-white focus:ring-[#D4AF37]">
                    <SelectValue placeholder="Выберите категорию" />
                  </SelectTrigger>
                  <SelectContent className="bg-[#1A1A1A] border-[#2A2A2A]">
                    {categories.map((category) => (
                      <SelectItem 
                        key={category.id} 
                        value={category.id}
                        className="text-white focus:bg-[#2A2A2A] focus:text-[#D4AF37]"
                      >
                        {category.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Description */}
              <div className="space-y-2">
                <Label htmlFor="description" className="text-white">Описание</Label>
                <Textarea
                  id="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Описание вкуса и особенностей микса"
                  className="bg-[#0F0F0F] border-[#2A2A2A] text-white focus:border-[#D4AF37] min-h-[100px]"
                />
              </div>

              <Separator className="bg-[#2A2A2A]" />

              {/* Tobaccos */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label className="text-white text-lg">Табаки *</Label>
                  <Button
                    type="button"
                    onClick={addTobacco}
                    size="sm"
                    className="bg-[#D4AF37] text-[#0F0F0F] hover:bg-[#D4AF37]/90"
                  >
                    <Plus className="w-4 h-4 mr-1" />
                    Добавить табак
                  </Button>
                </div>

                {tobaccos.map((tobacco, index) => (
                  <div key={tobacco.id} className="p-4 bg-[#0F0F0F] rounded-lg border border-[#2A2A2A] space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[#A0A0A0] text-sm">Табак #{index + 1}</span>
                      {tobaccos.length > 1 && (
                        <Button
                          type="button"
                          onClick={() => removeTobacco(tobacco.id)}
                          size="sm"
                          variant="ghost"
                          className="text-[#EF4444] hover:text-[#EF4444] hover:bg-[#EF4444]/10"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label className="text-white text-sm">Название *</Label>
                        <Input
                          value={tobacco.name}
                          onChange={(e) => updateTobacco(tobacco.id, 'name', e.target.value)}
                          placeholder="Mango"
                          className="bg-[#1A1A1A] border-[#2A2A2A] text-white focus:border-[#D4AF37]"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-white text-sm">Бренд</Label>
                        <Input
                          value={tobacco.brand}
                          onChange={(e) => updateTobacco(tobacco.id, 'brand', e.target.value)}
                          placeholder="Al Fakher"
                          className="bg-[#1A1A1A] border-[#2A2A2A] text-white focus:border-[#D4AF37]"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <Separator className="bg-[#2A2A2A]" />

              {/* Tags */}
              {tags.length > 0 && (
                <div className="space-y-3">
                  <Label className="text-white text-lg">Теги</Label>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                    {tags.map((tag) => (
                      <div key={tag.id} className="flex items-center space-x-2">
                        <Checkbox
                          id={`tag-${tag.id}`}
                          checked={selectedTags.includes(tag.id)}
                          onCheckedChange={() => handleTagToggle(tag.id)}
                          className="border-[#D4AF37] data-[state=checked]:bg-[#D4AF37] data-[state=checked]:text-[#0F0F0F]"
                        />
                        <Label htmlFor={`tag-${tag.id}`} className="text-[#A0A0A0] cursor-pointer text-sm">
                          {tag.name}
                        </Label>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <Separator className="bg-[#2A2A2A]" />

              {/* Submit */}
              <div className="flex gap-4">
                <Button
                  type="submit"
                  disabled={isLoading}
                  className="flex-1 bg-[#D4AF37] text-[#0F0F0F] hover:bg-[#D4AF37]/90 font-semibold"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Создание...
                    </>
                  ) : (
                    'Создать микс'
                  )}
                </Button>
                <Button
                  type="button"
                  onClick={resetForm}
                  variant="outline"
                  className="bg-transparent border-[#2A2A2A] text-white hover:bg-[#2A2A2A]"
                >
                  Очистить
                </Button>
              </div>
            </CardContent>
          </Card>
        </form>
      </div>
    </div>
  );
}