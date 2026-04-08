'use client'

import Link from 'next/link'
import { useParams } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Header } from '@/components/header'
import { Footer } from '@/components/footer'
import { MessageSquare, ThumbsUp, Share2, Flag } from 'lucide-react'
import { useState } from 'react'

export default function ForumThreadPage() {
  const params = useParams()
  const threadId = params.id

  const [reply, setReply] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  // TODO: Fetch thread details from Supabase
  const thread = {
    id: threadId,
    title: 'Best practices for React performance optimization',
    category: 'Technical Help',
    author: {
      name: 'Sarah Chen',
      avatar: 'SC',
      role: 'Full Stack Developer',
      followers: 234,
      isModerator: false,
    },
    createdAt: 'Mar 10, 2024',
    content: `I've been working on a large React application and I'm starting to notice performance issues. The app has become sluggish, especially when rendering lists with 1000+ items.

Here's what I've tried so far:
- Implemented React.memo for component memoization
- Used useMemo for expensive calculations
- Split the bundle with code splitting

But the performance is still not great. What are the best practices for optimizing React apps at scale? Any suggestions would be appreciated!`,
    views: 1245,
    replies: 24,
    isSolved: false,
    isPinned: false,
    tags: ['React', 'Performance', 'JavaScript'],
    posts: [
      {
        id: 1,
        author: {
          name: 'Mike Johnson',
          avatar: 'MJ',
          role: 'DevOps Engineer',
          followers: 156,
          isModerator: false,
        },
        content: `Great question! Here are some additional techniques:

1. **Virtual Scrolling**: Only render visible items in lists
2. **Lazy Loading**: Load images and components on demand
3. **State Management**: Use Redux/Zustand to prevent unnecessary re-renders
4. **Profiling**: Use React DevTools Profiler to identify bottlenecks

I'd especially recommend trying virtual scrolling first - it can make a huge difference with large lists!`,
        createdAt: '2 hours ago',
        likes: 12,
        isAnswered: false,
      },
      {
        id: 2,
        author: {
          name: 'Lisa Wong',
          avatar: 'LW',
          role: 'Senior Frontend Engineer',
          followers: 412,
          isModerator: true,
        },
        content: `Sarah's advice is excellent. I'd also add:

- **Web Workers**: Offload heavy computations to a separate thread
- **Service Workers**: Cache assets for faster loads
- **CSS-in-JS**: Consider alternatives like Tailwind CSS
- **Tree Shaking**: Ensure your bundler is configured correctly

Here's a great resource: https://developer.mozilla.org/en-US/docs/Web/Performance

Feel free to share if you try any of these and see improvements!`,
        createdAt: '1 hour ago',
        likes: 18,
        isAnswered: true,
      },
    ],
  }

  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    // TODO: Submit reply to Supabase
    setTimeout(() => {
      setReply('')
      setIsLoading(false)
    }, 1000)
  }

  return (
    <>
      <Header />
      <main className="min-h-screen bg-muted/30 py-12 px-6">
        <div className="max-w-4xl mx-auto">
          {/* Original Post */}
          <Card className="mb-8">
            <CardHeader>
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 bg-primary rounded-lg flex items-center justify-center text-sm font-bold text-primary-foreground">
                    {thread.author.avatar}
                  </div>
                  <div>
                    <p className="font-medium text-foreground">{thread.author.name}</p>
                    <p className="text-xs text-muted-foreground">{thread.author.role}</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button variant="ghost" size="sm">
                    <Share2 size={16} />
                  </Button>
                  <Button variant="ghost" size="sm">
                    <Flag size={16} />
                  </Button>
                </div>
              </div>

              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Badge variant="outline">{thread.category}</Badge>
                  <Badge variant="secondary">Technical Question</Badge>
                </div>
                <h1 className="font-serif text-3xl font-bold text-foreground">
                  {thread.title}
                </h1>
                <p className="text-sm text-muted-foreground mt-2">
                  Posted {thread.createdAt} • {thread.views} views
                </p>
              </div>
            </CardHeader>

            <CardContent>
              <p className="text-foreground whitespace-pre-wrap mb-6">
                {thread.content}
              </p>

              <div className="flex flex-wrap gap-2 mb-6">
                {thread.tags.map((tag) => (
                  <Badge key={tag} variant="outline">
                    #{tag}
                  </Badge>
                ))}
              </div>

              <div className="flex items-center gap-4 text-sm">
                <Button variant="ghost" size="sm">
                  <ThumbsUp size={16} className="mr-2" />
                  Helpful
                </Button>
                <Button variant="ghost" size="sm">
                  <Share2 size={16} className="mr-2" />
                  Share
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Replies */}
          <div className="mb-8">
            <h2 className="font-serif text-2xl font-bold text-foreground mb-4">
              {thread.posts.length} Replies
            </h2>
            <div className="space-y-4">
              {thread.posts.map((post) => (
                <Card key={post.id}>
                  <CardContent className="pt-6">
                    <div className="flex gap-4">
                      <div className="w-12 h-12 bg-primary rounded-lg flex items-center justify-center text-sm font-bold text-primary-foreground flex-shrink-0">
                        {post.author.avatar}
                      </div>
                      <div className="flex-grow">
                        <div className="flex items-center gap-2 mb-1">
                          <p className="font-medium text-foreground">{post.author.name}</p>
                          {post.author.isModerator && (
                            <Badge variant="accent" className="text-xs">
                              Moderator
                            </Badge>
                          )}
                          {post.isAnswered && (
                            <Badge variant="secondary" className="text-xs">
                              ✓ Answered
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground mb-3">
                          {post.author.role} • {post.createdAt}
                        </p>
                        <p className="text-foreground mb-4 whitespace-pre-wrap">
                          {post.content}
                        </p>
                        <div className="flex items-center gap-4">
                          <Button variant="ghost" size="sm">
                            <ThumbsUp size={16} className="mr-1" />
                            {post.likes} Helpful
                          </Button>
                          <Button variant="ghost" size="sm">
                            <MessageSquare size={16} className="mr-1" />
                            Reply
                          </Button>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          {/* Reply Form */}
          <Card>
            <CardHeader>
              <CardTitle>Write a Reply</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleReply} className="space-y-4">
                <textarea
                  placeholder="Share your thoughts or solutions..."
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                  className="w-full px-4 py-2.5 border border-border rounded-lg bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                  rows={5}
                />
                <Button type="submit" disabled={isLoading || !reply.trim()}>
                  {isLoading ? 'Posting...' : 'Post Reply'}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </main>
      <Footer />
    </>
  )
}
