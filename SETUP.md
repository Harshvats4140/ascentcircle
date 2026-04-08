# Ascent Circle - Community Platform

A modern, full-featured community platform built with Next.js, React, and Supabase. Connect with professionals, collaborate on projects, attend events, and grow your network.

## Features

### Core Modules
- **Landing Page**: Engaging home with feature highlights
- **Authentication**: Secure login and signup with Supabase
- **Dashboard**: Personalized member dashboard with stats and quick actions
- **User Profiles**: Showcase skills, contributions, and achievements
- **Events**: Discover, RSVP, and manage community events
- **Projects**: Create, join, and collaborate on projects
- **Forum**: Discuss topics, ask questions, and share knowledge
- **Wall of Fame**: Recognize top contributors and achievements
- **Community**: View community highlights and featured members
- **Admin Dashboard**: Manage users, events, content, and moderation
- **Utilities**: About, Contact, FAQ pages

### Design System
- Modern, responsive UI with Tailwind CSS
- Custom component library (Button, Card, Badge, Input, etc.)
- Beautiful color palette with semantic tokens
- Smooth animations and transitions
- Mobile-first design approach

## Tech Stack

- **Frontend**: Next.js 15, React 18, TypeScript
- **Styling**: Tailwind CSS 3
- **Database**: Supabase (PostgreSQL)
- **Authentication**: Supabase Auth
- **Icons**: Lucide React
- **Package Manager**: pnpm

## Getting Started

### Prerequisites
- Node.js 18+
- pnpm or npm
- Supabase account

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/ascentcircle.git
   cd ascentcircle
   ```

2. **Install dependencies**
   ```bash
   pnpm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env.local
   ```

4. **Add your Supabase credentials**
   
   Edit `.env.local` and add:
   ```
   NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
   ```

5. **Run the development server**
   ```bash
   pnpm dev
   ```

6. **Open your browser**
   
   Navigate to [http://localhost:3000](http://localhost:3000)

## Project Structure

```
.
├── app/
│   ├── (auth)/
│   │   ├── login/
│   │   ├── signup/
│   │   └── complete-profile/
│   ├── admin/
│   │   ├── page.tsx (Admin Dashboard)
│   │   └── users/
│   ├── dashboard/
│   ├── events/
│   ├── projects/
│   ├── forum/
│   ├── profile/
│   ├── wall-of-fame/
│   ├── community/
│   ├── about/
│   ├── contact/
│   ├── faq/
│   ├── layout.tsx
│   ├── page.tsx (Landing)
│   └── globals.css
├── components/
│   ├── ui/
│   │   ├── button.tsx
│   │   ├── card.tsx
│   │   ├── input.tsx
│   │   ├── badge.tsx
│   │   ├── header.tsx
│   │   └── footer.tsx
├── lib/
│   ├── utils.ts
│   └── supabase.ts
├── package.json
├── tailwind.config.ts
└── tsconfig.json
```

## Database Schema (Supabase)

The application uses the following main tables:

```sql
-- Users table (managed by Supabase Auth)
users (id, email, created_at, updated_at)

-- User Profiles
user_profiles (user_id, name, bio, location, skills, avatar_url, organization)

-- Events
events (id, title, description, date, time, location, category, capacity, organizer_id)

-- Projects
projects (id, name, description, status, progress, start_date, end_date, repository_url)

-- Forum Posts
forum_posts (id, title, category, content, author_id, created_at, updated_at)

-- Forum Replies
forum_replies (id, post_id, author_id, content, created_at, updated_at)

-- Achievements
achievements (id, name, description, icon, rarity)

-- User Achievements
user_achievements (user_id, achievement_id, earned_at)
```

## Development Workflow

### Pages to Implement

The following placeholder pages are ready for backend integration:

1. **Authentication** - Wire up Supabase Auth
2. **Dashboard** - Fetch user data and statistics
3. **Events** - Connect to Supabase events table
4. **Projects** - Fetch and manage projects
5. **Forum** - Implement threaded discussions
6. **Admin** - Add moderation features

### Adding a New Feature

1. Create a new route in `app/`
2. Add the page component
3. Create any needed UI components in `components/ui/`
4. Connect to Supabase via `lib/supabase.ts`
5. Update navigation in `components/header.tsx`

### Styling

The design system uses CSS variables and Tailwind classes. All colors are defined in:
- `app/globals.css` - CSS variables
- `tailwind.config.ts` - Tailwind configuration

Customize the theme by updating the color variables in `globals.css`.

## API Integration

### Supabase Client

```typescript
import { supabase } from '@/lib/supabase'

// Example: Fetch user profile
const { data, error } = await supabase
  .from('user_profiles')
  .select('*')
  .eq('user_id', userId)
```

### Common Operations

- **Authentication**: Use Supabase Auth methods
- **Read Data**: Use `.select()` and `.eq()`
- **Create**: Use `.insert()`
- **Update**: Use `.update()`
- **Delete**: Use `.delete()`

## Deployment

### Deploy to Vercel

1. Push your code to GitHub
2. Connect your repository to Vercel
3. Add environment variables in Vercel settings
4. Deploy with a single click

```bash
# Or use Vercel CLI
pnpm install -g vercel
vercel
```

### Production Checklist

- [ ] Add production Supabase credentials
- [ ] Enable Row Level Security (RLS) on tables
- [ ] Set up proper authentication rules
- [ ] Configure CORS if needed
- [ ] Test all features on production build
- [ ] Set up monitoring and error tracking

## Contributing

We welcome contributions! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## Support

For support, please:
- Check the FAQ at `/faq`
- Contact us at contact@ascentcircle.com
- Open an issue on GitHub

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Roadmap

- [ ] Mobile app (React Native)
- [ ] Real-time notifications
- [ ] Video conferencing integration
- [ ] Content moderation AI
- [ ] Advanced analytics
- [ ] API for third-party integrations
- [ ] Multi-language support

## Acknowledgments

- EduBridge community for inspiration
- Vercel for Next.js and deployment platform
- Supabase for backend infrastructure
- Tailwind CSS for styling framework
- Lucide React for beautiful icons

---

Built with ❤️ for the tech community
