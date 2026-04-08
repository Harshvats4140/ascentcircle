# Ascent Circle - Community Platform

A modern, full-featured community platform built with Next.js, React, and Firebase. Connect with professionals, collaborate on projects, attend events, and grow your network.

## Features

### Core Modules
- **Landing Page**: Engaging home with feature highlights
- **Authentication**: Secure login and signup with Firebase Auth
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
- **Database**: Firebase (Firestore)
- **Authentication**: Firebase Auth
- **Storage**: Firebase Storage
- **Icons**: Lucide React
- **Package Manager**: pnpm

## Getting Started

### Prerequisites
- Node.js 18+
- pnpm or npm
- Firebase project account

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

4. **Add your Firebase credentials**
   
   Edit `.env.local` and add:
   ```
   NEXT_PUBLIC_FIREBASE_API_KEY=your_api_key_here
   NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
   NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
   NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
   NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
   NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id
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
│   └── firebase.ts
├── package.json
├── tailwind.config.ts
└── tsconfig.json
```

## Database Schema (Firebase/Firestore)

The application uses the following main collections:

```
users/
├── {userId}
│   ├── email: string
│   ├── name: string
│   ├── bio: string
│   ├── avatar_url: string
│   ├── created_at: timestamp
│   └── updated_at: timestamp

user_profiles/
├── {userId}
│   ├── location: string
│   ├── skills: array
│   ├── organization: string
│   └── achievements: array

events/
├── {eventId}
│   ├── title: string
│   ├── description: string
│   ├── date: date
│   ├── time: string
│   ├── location: string
│   ├── category: string
│   ├── capacity: number
│   └── organizer_id: string

projects/
├── {projectId}
│   ├── name: string
│   ├── description: string
│   ├── status: string
│   ├── progress: number
│   ├── start_date: date
│   ├── end_date: date
│   └── repository_url: string

forum/
├── posts/
│   └── {postId}
│       ├── title: string
│       ├── content: string
│       ├── category: string
│       ├── author_id: string
│       ├── created_at: timestamp
│       └── replies: subcollection

achievements/
├── {achievementId}
│   ├── name: string
│   ├── description: string
│   ├── icon: string
│   └── rarity: string
```

## Development Workflow

### Pages to Implement

The following placeholder pages are ready for backend integration:

1. **Authentication** - Wire up Firebase Auth
2. **Dashboard** - Fetch user data and statistics from Firestore
3. **Events** - Connect to Firestore events collection
4. **Projects** - Fetch and manage projects from Firestore
5. **Forum** - Implement threaded discussions with Firestore
6. **Admin** - Add moderation features with admin privileges

### Adding a New Feature

1. Create a new route in `app/`
2. Add the page component
3. Create any needed UI components in `components/ui/`
4. Connect to Firebase via `lib/firebase.ts`
5. Update navigation in `components/header.tsx`

### Styling

The design system uses CSS variables and Tailwind classes. All colors are defined in:
- `app/globals.css` - CSS variables
- `tailwind.config.ts` - Tailwind configuration

Customize the theme by updating the color variables in `globals.css`.

## API Integration

### Firebase Client

```typescript
import { db, auth } from '@/lib/firebase'
import { collection, query, where, getDocs } from 'firebase/firestore'

// Example: Fetch user profile
const userRef = collection(db, 'user_profiles')
const q = query(userRef, where('userId', '==', userId))
const querySnapshot = await getDocs(q)
```

### Common Operations

- **Authentication**: Use Firebase Auth methods
- **Read Data**: Use `getDocs()`, `getDoc()`
- **Create**: Use `addDoc()`, `setDoc()`
- **Update**: Use `updateDoc()`
- **Delete**: Use `deleteDoc()`
- **Real-time**: Use `onSnapshot()` for live updates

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

- [ ] Add production Firebase credentials
- [ ] Enable Firestore security rules
- [ ] Set up proper authentication rules
- [ ] Configure CORS if needed
- [ ] Enable Firebase Storage security rules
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
- Firebase for backend infrastructure
- Tailwind CSS for styling framework
- Lucide React for beautiful icons

---

Built with ❤️ for the tech community
