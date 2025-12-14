# Legend Mixology

A premium platform for curated hookah mixes created by staff hookah masters and guests. Users can browse mixes as cards, filter/sort them, and like mixes (1 like per device IP).

## Features

- **Mix Library**: Browse curated hookah mixes with detailed information
- **Advanced Filtering**: Filter by creator type, author, availability, categories, and tags
- **Multiple Sort Options**: New, Most Liked, Top Week, Top Month, Top All Time
- **IP-based Likes**: Each device can like a mix once (based on IP hash)
- **Responsive Design**: Mobile-first, premium dark theme UI
- **Real-time Updates**: Optimistic UI with rollback on errors

## Tech Stack

### Frontend
- **React 18** with TypeScript
- **Vite** for fast development
- **Tailwind CSS** for styling
- **shadcn/ui** for UI components
- **Tanstack Query** for data fetching

### Backend
- **Supabase** (PostgreSQL + Auth + Storage + Edge Functions)
- **Row Level Security (RLS)** for data protection
- **Edge Functions** for IP-based like handling

## Database Schema

### Tables
1. **profiles** - User/creator profiles (staff/guest hookah masters)
2. **mixes** - Mix cards with title, description, strength, availability
3. **tobaccos** - Normalized tobacco catalog
4. **mix_tobaccos** - Many-to-many: mixes ↔ tobaccos
5. **tags** - Tags and categories
6. **mix_tags** - Many-to-many: mixes ↔ tags
7. **likes** - IP-based likes (hashed IP for privacy)

### Views & Functions
- **mix_cards_view** - Aggregated view with all mix data
- **get_mixes()** - RPC function for filtering/sorting
- **get_top_week()** - Top mixes in last 7 days
- **get_top_month()** - Top mixes in last 30 days

### Edge Functions
- **app_8506c_like_mix** - Handles like creation with IP hashing

## Setup Instructions

### Prerequisites
- Node.js 18+ and pnpm
- Supabase account and project

### 1. Clone and Install Dependencies

```bash
cd /workspace/shadcn-ui
pnpm install
```

### 2. Supabase Setup

#### a. Create Supabase Project
1. Go to [supabase.com](https://supabase.com)
2. Create a new project
3. Note your project URL and anon key

#### b. Run Database Migrations

Execute the SQL in `supabase/migrations/001_initial_schema.sql` in your Supabase SQL Editor:
1. Go to Supabase Dashboard → SQL Editor
2. Copy the entire content of `001_initial_schema.sql`
3. Run the SQL

#### c. Seed Database

Execute the SQL in `supabase/seed.sql` in your Supabase SQL Editor:
1. Copy the entire content of `seed.sql`
2. Run the SQL

This will populate:
- 10 tags and 8 categories
- 5 hookah masters (profiles)
- 15 tobaccos
- 10 sample mixes with relationships
- Sample likes for testing

#### d. Deploy Edge Function

```bash
# Install Supabase CLI if not already installed
npm install -g supabase

# Login to Supabase
supabase login

# Link to your project
supabase link --project-ref YOUR_PROJECT_REF

# Deploy the edge function
supabase functions deploy app_8506c_like_mix

# Set environment variable for IP hashing salt (optional but recommended)
supabase secrets set IP_HASH_SALT=your_random_salt_string_here
```

### 3. Environment Variables

Create a `.env` file in the project root:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

Replace with your actual Supabase project URL and anon key.

### 4. Run Development Server

```bash
pnpm run dev
```

The app will be available at `http://localhost:5173`

### 5. Build for Production

```bash
pnpm run build
```

## Project Structure

```
/workspace/shadcn-ui/
├── src/
│   ├── components/
│   │   ├── ui/              # shadcn/ui components
│   │   ├── MixCard.tsx      # Mix card component
│   │   ├── FilterDrawer.tsx # Filter sidebar
│   │   ├── SortDropdown.tsx # Sort dropdown
│   │   ├── LikeButton.tsx   # Like button with IP-based logic
│   │   ├── CreatorBadge.tsx # Creator role badge
│   │   ├── AvailabilityBadge.tsx
│   │   └── TagChip.tsx
│   ├── lib/
│   │   ├── supabase.ts      # Supabase client
│   │   └── types.ts         # TypeScript types
│   ├── pages/
│   │   ├── Index.tsx
│   │   └── MixListPage.tsx  # Main mix list page
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css
├── supabase/
│   ├── migrations/
│   │   └── 001_initial_schema.sql
│   ├── seed.sql
│   └── functions/
│       └── app_8506c_like_mix/
│           └── index.ts
├── public/
│   └── assets/              # Generated images
├── index.html
├── package.json
└── README.md
```

## Key Features Implementation

### IP-based Likes
- Client never sends raw IP
- Edge function reads IP from request headers
- IP is hashed with SHA-256 + server salt
- Only `ip_hash` is stored in database
- Unique constraint prevents duplicate likes

### Filtering & Sorting
- All filtering done server-side via RPC functions
- Proper indexes for performance
- URL query string persistence (can be added)
- Pagination with "Load More" button

### Performance
- No N+1 queries (uses aggregated view)
- Proper database indexes
- Optimistic UI updates
- Lazy loading with pagination

### Security
- Row Level Security (RLS) enabled on all tables
- Public read access for mixes/tags/tobaccos
- Like insertion only through edge function
- IP hashing for privacy

## Design System

### Colors
- **Background**: #0F0F0F (Deep Black)
- **Cards**: #1A1A1A (Charcoal)
- **Accent**: #D4AF37 (Gold)
- **Secondary Accent**: #8B4513 (Saddle Brown)
- **Text**: #FFFFFF (White), #A0A0A0 (Gray)

### Typography
- **Font**: Inter
- **Headings**: Bold, 48px/36px/24px
- **Body**: Regular, 16px
- **Small**: Regular, 14px

## API Reference

### Supabase RPC Functions

#### get_mixes
```typescript
supabase.rpc('get_mixes', {
  p_sort_mode: 'new' | 'most_liked' | 'top_week' | 'top_month' | 'top_all_time',
  p_creator_role: 'staff' | 'guest' | null,
  p_creator_id: string | null,
  p_is_available: boolean | null,
  p_category_slugs: string[] | null,
  p_tag_slugs: string[] | null,
  p_limit: number,
  p_offset: number
})
```

#### get_top_week
```typescript
supabase.rpc('get_top_week', {
  p_limit: number
})
```

#### get_top_month
```typescript
supabase.rpc('get_top_month', {
  p_limit: number
})
```

### Edge Function

#### POST /functions/v1/app_8506c_like_mix
```json
{
  "mix_id": "uuid"
}
```

Response:
```json
{
  "success": true,
  "already_liked": false,
  "like_id": "uuid",
  "message": "Like added successfully"
}
```

## License

MIT

## Support

For issues or questions, please contact the development team.# hookahmix
# hookahmix
