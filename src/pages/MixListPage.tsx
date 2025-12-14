import { useState, useEffect } from 'react';
import { Search, Filter } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { MixCard } from '@/components/MixCard';
import { supabase, isSupabaseConfigured, getUserLikes } from '@/lib/supabase';
import { mockMixes } from '@/lib/mockData';
import type { Mix, UserLikesResponse } from '@/lib/types';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface MixTobacco {
  tobacco: {
    id: string;
    name: string;
    brand: string;
    flavor_profile: string;
    nicotine_content: string;
    created_at: string;
  };
}

interface MixTag {
  tag: {
    id: string;
    name: string;
    created_at: string;
  };
}

interface SupabaseMix {
  id: string;
  profile_id: string;
  name: string;
  description: string | null;
  category_id: string | null;
  like_count: number;
  created_at: string;
  profile?: {
    id: string;
    username: string;
    avatar_url: string | null;
    bio: string | null;
    created_at: string;
  };
  category?: {
    id: string;
    name: string;
    description: string | null;
    created_at: string;
  };
  mix_tobaccos?: MixTobacco[];
  mix_tags?: MixTag[];
}

export function MixListPage() {
  const [mixes, setMixes] = useState<Mix[]>([]);
  const [filteredMixes, setFilteredMixes] = useState<Mix[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'newest' | 'popular'>('newest');
  const [likedMixIds, setLikedMixIds] = useState<Set<string>>(new Set());

  // Fetch user's liked mixes (via supabase.functions.invoke in lib/supabase)
  const fetchUserLikes = async () => {
    if (!isSupabaseConfigured) {
      console.log('⚠️ Supabase not configured, skipping fetchUserLikes');
      return;
    }

    try {
      const { data, error } = await getUserLikes();

      if (error) {
        console.error('❌ Failed to fetch user likes:', error);
        return;
      }

      const res = data as UserLikesResponse;
      console.log('✅ User likes response:', res);

      if (res?.success && res.liked_mix_ids) {
        setLikedMixIds(new Set(res.liked_mix_ids));
      }
    } catch (err) {
      console.error('❌ Error fetching user likes:', err);
    }
  };

  // Fetch mixes from Supabase
  const fetchMixes = async () => {
    if (!isSupabaseConfigured) {
      console.log('⚠️ Supabase not configured, using mock data');
      setMixes(mockMixes);
      setFilteredMixes(mockMixes);
      setLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('app_8506c_mixes')
        .select(`
          *,
          profile:app_8506c_profiles(*),
          category:app_8506c_categories(*),
          mix_tobaccos:app_8506c_mix_tobaccos(
            tobacco:app_8506c_tobaccos(*)
          ),
          mix_tags:app_8506c_mix_tags(
            tag:app_8506c_tags(*)
          )
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;

      const transformedMixes: Mix[] = (data as SupabaseMix[] | null || []).map((mix) => ({
        ...mix,
        tobaccos: mix.mix_tobaccos?.map((mt) => mt.tobacco).filter(Boolean) || [],
        tags: mix.mix_tags?.map((mt) => mt.tag).filter(Boolean) || [],
      }));

      console.log('📦 Fetched', transformedMixes.length, 'mixes from Supabase');
      setMixes(transformedMixes);
      setFilteredMixes(transformedMixes);
    } catch (error) {
      console.error('Error fetching mixes:', error);
      setMixes(mockMixes);
      setFilteredMixes(mockMixes);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMixes();
    fetchUserLikes();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Subscribe to real-time updates
  useEffect(() => {
    if (!isSupabaseConfigured) return;

    const channel = supabase
      .channel('mixes_changes')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'app_8506c_mixes',
        },
        async (payload) => {
          console.log('New mix created:', payload);
          await new Promise((resolve) => setTimeout(resolve, 1000));
          await fetchMixes();
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'app_8506c_mixes',
        },
        (payload) => {
          console.log('Mix updated:', payload);
          setMixes((current) =>
            current.map((mix) =>
              mix.id === (payload.new as any).id ? { ...mix, ...(payload.new as any) } : mix
            )
          );
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'DELETE',
          schema: 'public',
          table: 'app_8506c_mixes',
        },
        (payload) => {
          console.log('Mix deleted:', payload);
          setMixes((current) => current.filter((mix) => mix.id !== (payload.old as any).id));
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Filter and sort mixes
  useEffect(() => {
    let result = [...mixes];

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter((mix) => {
        const nameMatch = mix.name?.toLowerCase().includes(query);
        const descriptionMatch = mix.description?.toLowerCase().includes(query);
        const tobaccoMatch = mix.tobaccos?.some((t) => t?.name?.toLowerCase().includes(query));
        const tagMatch = mix.tags?.some((t) => t?.name?.toLowerCase().includes(query));
        return nameMatch || descriptionMatch || tobaccoMatch || tagMatch;
      });
    }

    if (sortBy === 'popular') {
      result.sort((a, b) => (b.like_count || 0) - (a.like_count || 0));
    } else {
      result.sort(
        (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
    }

    setFilteredMixes(result);
  }, [mixes, searchQuery, sortBy]);

  const handleLikeChange = (mixId: string, newCount: number, isLiked: boolean) => {
    console.log('💛 Like changed for mix:', mixId, 'isLiked:', isLiked, 'newCount:', newCount);

    setMixes((current) =>
      current.map((mix) => (mix.id === mixId ? { ...mix, like_count: newCount } : mix))
    );

    setLikedMixIds((current) => {
      const newSet = new Set(current);
      if (isLiked) newSet.add(mixId);
      else newSet.delete(mixId);
      return newSet;
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0A0A0A] flex items-center justify-center">
        <div className="text-white text-xl">Загрузка...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-white">
      <header className="border-b border-[#1A1A1A] bg-[#0F0F0F]/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-center">
            <h1 className="text-3xl font-bold bg-gradient-to-r from-[#D4AF37] to-[#F4E4B7] bg-clip-text text-transparent">
              HookahMix
            </h1>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="mb-8 flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <Input
              type="text"
              placeholder="Поиск по названию, табакам, тегам..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 bg-[#1A1A1A] border-[#2A2A2A] text-white placeholder:text-gray-500 focus:border-[#D4AF37]"
            />
          </div>

          <Select value={sortBy} onValueChange={(value: 'newest' | 'popular') => setSortBy(value)}>
            <SelectTrigger className="w-full sm:w-[180px] bg-[#1A1A1A] border-[#2A2A2A] text-white">
              <Filter className="w-4 h-4 mr-2" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-[#1A1A1A] border-[#2A2A2A]">
              <SelectItem value="newest" className="text-white hover:bg-[#2A2A2A]">
                Новые
              </SelectItem>
              <SelectItem value="popular" className="text-white hover:bg-[#2A2A2A]">
                Популярные
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        {filteredMixes.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-gray-400 text-lg">
              {searchQuery ? 'Миксы не найдены' : 'Пока нет миксов'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredMixes.map((mix) => (
              <MixCard
                key={mix.id}
                mix={mix}
                onLikeChange={handleLikeChange}
                isLiked={likedMixIds.has(mix.id)}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
