export interface Tobacco {
  id: string;
  name: string;
  brand: string;
  flavor_profile: string;
  nicotine_content: string;
  created_at: string;
}

export interface Tag {
  id: string;
  name: string;
  created_at: string;
}

export interface Category {
  id: string;
  name: string;
  description: string | null;
  created_at: string;
}

export interface Profile {
  id: string;
  username: string;
  avatar_url: string | null;
  bio: string | null;
  created_at: string;
}

export interface Mix {
  id: string;
  profile_id: string;
  name: string;
  description: string | null;
  category_id: string | null;
  like_count: number;
  created_at: string;
  profile?: Profile;
  category?: Category;
  tobaccos?: Tobacco[];
  tags?: Tag[];
}

export interface LikeResponse {
  success: boolean;
  like_count?: number;
  already_liked?: boolean;
  message?: string;
}

export interface UnlikeResponse {
  success: boolean;
  like_count?: number;
  not_liked?: boolean;
  message?: string;
}

export interface UserLikesResponse {
  success: boolean;
  liked_mix_ids?: string[];
  message?: string;
}