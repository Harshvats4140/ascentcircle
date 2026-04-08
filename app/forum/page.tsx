'use client'

import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Header } from '@/components/header'
import { Footer } from '@/components/footer'
import { Search, Plus, Eye, MessageSquare, TrendingUp, Filter } from 'lucide-react'
import { useState } from 'react'

export default function ForumPage() {
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('all')

  const categories = ['All', 'General Discussion', 'Technical Help', 'Project Showcase', 'Announcements', 'Resources']

  const threads = [
    {
      id: 1,
      title: 'Best practices for React performance optimization',
      category: 'Technical Help',
      author: 'Sarah Chen',
      avatar: 'SC',
      replies: 24,
      views: 1245,
      lastActivity: '2 hours ago',
      isPinned: true,
      isSolved: false,
      excerpt: 'Looking for best practices to optimize React app performance...',
    },
    {
      id: 2,
      title: 'Introducing our new E-commerce Platform',
      category: 'Project Showcase',
      author: 'Mike Johnson',
      avatar: 'MJ',
      replies: 18,
      views: 892,
      lastActivity: '4 hours ago',
      isPinned: false,
      isSolved: false,
      excerpt: 'Excited to share the progress on our community e-commerce project...',
    },
    {
      id: 3,
      title: 'Help with Supabase authentication',
      category: 'Technical Help',
      author: 'Alex Garcia',
      avatar: 'AG',
      replies: 7,
      views: 345,
      lastActivity: '5 hours ago',
      isPinned: false,
      isSolved: true,
      excerpt: 'Can someone help me implement Supabase authentication in Next.js?',
    },
    {
      id: 4,
      title: 'Upcoming Hackathon 2024 Announcement',
      category: 'Announcements',
      author: 'Admin',
      avatar: 'AD',
      replies: 42,
      views: 2156,
      lastActivity: '1 day ago',
      isPinned: true,
      isSolved: false,
      excerpt: 'Join us for the biggest hackathon of the year! Prizes, mentorship, and more...',
    },
    {
      id: 5,
      title: 'Recommended resources for learning web3',
      category: 'Resources',
      author: 'Lisa Wong',
      avatar: 'LW',
      replies: 31,
      views: 1678,
      lastActivity: '2 days ago',
      isPinned: false,
      isSolved: false,
      excerpt: 'Curated list of best resources for getting started with Web3 development...',
    },
    {
      id: 6,
      title: 'How do you structure your React projects?',
      category: 'General Discussion',
      author: 'David Brown',
      avatar: 'DB',
      replies: 56,
      views: 3245,
      lastActivity: '3 days ago',
      isPinned: false,
      isSolved: false,
      excerpt: 'Let&apos;s discuss different approaches to organizing React projects...',
    },
  ]

  const filteredThreads = threads.filter(thread => {
    const matchSearch = thread.title.toLowerCase().includes(searchTerm.toLowerCase())
    const matchCategory = selectedCategory === 'all' || thread.category === selectedCategory
    return matchSearch && matchCategory
  })

  return (
    <>
      <Header />
      <main className="min-h-screen bg-muted/30 py-12 px-6">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-12">
            <div>
              <h1 className="font-serif text-4xl font-bold text-foreground mb-2">
                Community Forum
              </h1>
              <p className="text-muted-foreground">
                Ask questions, share ideas, and connect with the community
              </p>
            </div>
            <Button asChild>
              <Link href="/forum/new">
                <Plus size={18} className="mr-2" />
                New Discussion
              </Link>
            </Button>
          </div>

          {/* Search & Filters */}
          <div className="bg-background rounded-lg p-6 mb-8 border border-border">
            <div className="flex flex-col md:flex-row gap-4 items-end">
              <div className="flex-grow">
                <label className="text-sm font-medium text-foreground block mb-2">
                  Search Discussions
                </label>
                <div className="relative">
                  <Search className="absolute left-3 top-3 text-muted-foreground" size={18} />
                  <Input
                    type="text"
                    placeholder="Search by topic..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
              <Button variant="outline" size="md">
                <Filter size={16} className="mr-2" />
                More Filters
              </Button>
            </div>

            {/* Category Filter */}
            <div className="mt-6 flex flex-wrap gap-2">
              {categories.map((cat) => (
                <Button
                  key={cat}
                  variant={selectedCategory === cat.toLowerCase().replace(' ', '-') || selectedCategory === 'all' ? 'primary' : 'outline'}
                  size="sm"
                  onClick={() => setSelectedCategory(cat === 'All' ? 'all' : cat.toLowerCase())}
                >
                  {cat}
                </Button>
              ))}
            </div>
          </div>

          {/* Forum Threads */}
          <div className="space-y-4">
            {filteredThreads.map((thread) => (
              <Link key={thread.id} href={`/forum/${thread.id}`}>
                <Card className="hover:shadow-md transition-smooth cursor-pointer">
                  <CardContent className="pt-6">
                    <div className="flex gap-4">
                      {/* Author Avatar */}
                      <div className="w-12 h-12 bg-primary rounded-lg flex items-center justify-center text-sm font-bold text-primary-foreground flex-shrink-0">
                        {thread.avatar}
                      </div>

                      {/* Thread Info */}
                      <div className="flex-grow min-w-0">
                        <div className="flex items-start justify-between gap-4 mb-2">
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              {thread.isPinned && (
                                <Badge variant="accent" className="text-xs">
                                  📌 Pinned
                                </Badge>
                              )}
                              {thread.isSolved && (
                                <Badge variant="secondary" className="text-xs">
                                  ✓ Solved
                                </Badge>
                              )}
                              <Badge variant="outline" className="text-xs">
                                {thread.category}
                              </Badge>
                            </div>
                            <h3 className="font-serif text-lg font-bold text-foreground truncate">
                              {thread.title}
                            </h3>
                          </div>
                        </div>
                        <p className="text-sm text-muted-foreground mb-3 line-clamp-1">
                          {thread.excerpt}
                        </p>
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                          <span>by {thread.author}</span>
                          <span>{thread.lastActivity}</span>
                        </div>
                      </div>

                      {/* Stats */}
                      <div className="flex items-center gap-4 text-xs text-muted-foreground flex-shrink-0">
                        <div className="text-center">
                          <p className="font-medium text-foreground">{thread.replies}</p>
                          <p>Replies</p>
                        </div>
                        <div className="text-center">
                          <p className="font-medium text-foreground flex items-center gap-1">
                            <Eye size={14} />
                            {thread.views}
                          </p>
                          <p>Views</p>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>

          {filteredThreads.length === 0 && (
            <div className="text-center py-12">
              <MessageSquare size={48} className="mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">No discussions found. Start a new one!</p>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </>
  )
}
