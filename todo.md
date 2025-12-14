# LegendMixology - Development Plan

## Design Guidelines

### Design References (Primary Inspiration)
- **Behance.net**: Creative card layouts, premium feel
- **Dribbble.com**: Modern UI patterns, smooth interactions
- **Style**: Modern Premium + Dark Mode + Mixology/Bar Theme

### Color Palette
- Primary: #0F0F0F (Deep Black - background)
- Secondary: #1A1A1A (Charcoal - cards/sections)
- Accent: #D4AF37 (Gold - premium highlights, CTAs)
- Accent Secondary: #8B4513 (Saddle Brown - hookah/tobacco theme)
- Text: #FFFFFF (White), #A0A0A0 (Light Gray - secondary)
- Success: #10B981 (Green - available status)
- Error: #EF4444 (Red - unavailable status)

### Typography
- Heading1: Inter font-weight 700 (48px)
- Heading2: Inter font-weight 600 (36px)
- Heading3: Inter font-weight 600 (24px)
- Body/Normal: Inter font-weight 400 (16px)
- Body/Emphasize: Inter font-weight 600 (16px)
- Navigation: Inter font-weight 600 (18px)
- Small/Caption: Inter font-weight 400 (14px)

### Key Component Styles
- **Cards**: Dark charcoal (#1A1A1A), 1px border (#2A2A2A), 16px rounded, hover: lift 4px with gold glow
- **Buttons**: Gold background (#D4AF37), dark text (#0F0F0F), 8px rounded, hover: brighten 15%
- **Badges**: Small pills with colored backgrounds, 12px rounded
- **Filters**: Dark inputs with gold accent on focus, 8px rounded
- **Like Button**: Heart icon, gold when liked, smooth scale animation

### Layout & Spacing
- Hero section: Minimal height with app title and tagline
- Mix grid: 3 columns desktop, 2 tablet, 1 mobile, 24px gaps
- Section padding: 60px vertical
- Card padding: 24px
- Card hover: Lift 4px with gold shadow, 250ms transition

### Images to Generate
1. **hero-hookah-smoke.jpg** - Artistic hookah with smoke swirls, dark premium atmosphere (Style: photorealistic, dark mood, cinematic)
2. **tobacco-leaves-texture.jpg** - Close-up of tobacco leaves, rich brown tones (Style: photorealistic, macro)
3. **mix-card-bg-1.jpg** - Abstract smoke pattern, dark with gold accents (Style: abstract, dark, premium)
4. **mix-card-bg-2.jpg** - Hookah coal glowing, warm tones (Style: photorealistic, warm lighting)
5. **mix-card-bg-3.jpg** - Tobacco bowl close-up, artistic (Style: photorealistic, detailed)
6. **logo-legend-mixology.png** - Logo with hookah silhouette and elegant typography (Style: vector-style, gold and white)

---

## Database Schema (Supabase)

### Tables to Create:
1. **profiles** - User/creator profiles (staff/guest hookah masters)
2. **mixes** - Mix cards with title, description, strength, availability
3. **tobaccos** - Normalized tobacco catalog
4. **mix_tobaccos** - Many-to-many: mixes ↔ tobaccos
5. **tags** - Tags and categories from DB
6. **mix_tags** - Many-to-many: mixes ↔ tags
7. **likes** - IP-based likes (hashed IP)

### Views/Functions:
- **mix_cards_view** - Aggregated view with all mix data, tags, tobaccos, like counts
- **get_mixes RPC** - Function for filtering/sorting mixes
- **get_top_week RPC** - Top mixes in last 7 days
- **get_top_month RPC** - Top mixes in last 30 days

### Edge Functions:
1. **app_8506c_like_mix** - Handle like creation with IP hashing

---

## Development Tasks

### Phase 1: Backend Setup (Supabase)
1. Install @supabase/supabase-js dependency
2. Create database schema with all tables, constraints, indexes
3. Create mix_cards_view for aggregated data
4. Create RPC functions for filtering/sorting
5. Seed data: tags, categories, sample mixes
6. Create edge function for IP-based likes

### Phase 2: Frontend Core
7. Initialize Supabase client configuration
8. Create layout with header, navigation
9. Generate all 6 images using ImageCreator
10. Create reusable components:
    - MixCard component
    - FilterDrawer component
    - SortDropdown component
    - LikeButton component
    - Badge components (creator, availability, tags)

### Phase 3: Main Features
11. Mix List Page with grid layout
12. Implement filtering system (creator, availability, categories, tags)
13. Implement sorting (new, most liked, top week, top month, top all time)
14. Implement like functionality with optimistic UI
15. URL query string persistence for filters
16. Pagination/infinite scroll
17. Mix detail page (optional enhancement)

### Phase 4: Polish & Testing
18. Responsive design (mobile-first)
19. Loading states and error handling
20. Performance optimization (memoization, lazy loading)
21. Final lint check and build

---

## File Structure
```
/workspace
├── src/
│   ├── lib/
│   │   ├── supabase.ts (client config)
│   │   └── types.ts (TypeScript interfaces)
│   ├── components/
│   │   ├── MixCard.tsx
│   │   ├── FilterDrawer.tsx
│   │   ├── SortDropdown.tsx
│   │   ├── LikeButton.tsx
│   │   ├── CreatorBadge.tsx
│   │   ├── AvailabilityBadge.tsx
│   │   └── TagChip.tsx
│   ├── pages/
│   │   ├── MixListPage.tsx
│   │   └── MixDetailPage.tsx (optional)
│   └── App.tsx
├── public/
│   └── assets/
│       └── (generated images)
├── supabase/
│   ├── migrations/
│   │   └── 001_initial_schema.sql
│   ├── seed.sql
│   └── functions/
│       └── app_8506c_like_mix/
│           └── index.ts
└── README.md
```