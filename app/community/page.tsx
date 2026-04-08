'use client'

import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Header } from '@/components/header'
import { Footer } from '@/components/footer'
import { Users, MessageSquare, Heart, Share2 } from 'lucide-react'

export default function CommunityPage() {
  const communityStats = [
    { label: 'Active Members', value: '2,456', icon: <Users size={32} /> },
    { label: 'Discussions', value: '1,234', icon: <MessageSquare size={32} /> },
    { label: 'Total Likes', value: '45K+', icon: <Heart size={32} /> },
    { label: 'Shares', value: '12K+', icon: <Share2 size={32} /> },
  ]

  const communityHighlights = [
    {
      title: 'Inclusive & Welcoming',
      description: 'A safe and supportive environment for everyone to learn and grow',
      emoji: '🤝',
    },
    {
      title: 'Knowledge Sharing',
      description: 'Exchange ideas, best practices, and experiences with peers',
      emoji: '💡',
    },
    {
      title: 'Collaborative Projects',
      description: 'Work together on real-world projects and build amazing things',
      emoji: '🚀',
    },
    {
      title: 'Networking Opportunities',
      description: 'Connect with professionals and expand your professional network',
      emoji: '🌐',
    },
  ]

  const featuredMembers = [
    {
      name: 'Sarah Chen',
      role: 'Community Lead',
      bio: 'Passionate about tech education and mentoring',
      avatar: 'SC',
      followers: 234,
    },
    {
      name: 'Mike Johnson',
      role: 'Project Manager',
      bio: 'Driving innovation through collaboration',
      avatar: 'MJ',
      followers: 189,
    },
    {
      name: 'Lisa Wong',
      role: 'Technical Mentor',
      bio: 'Helping others grow in their tech journey',
      avatar: 'LW',
      followers: 156,
    },
    {
      name: 'David Brown',
      role: 'Event Organizer',
      bio: 'Creating amazing community experiences',
      avatar: 'DB',
      followers: 142,
    },
  ]

  return (
    <>
      <Header />
      <main className="min-h-screen bg-muted/30 py-12 px-6">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="text-center mb-12">
            <h1 className="font-serif text-4xl font-bold text-foreground mb-2">
              Our Community
            </h1>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Join a thriving ecosystem of innovators, learners, and collaborators reshaping the tech landscape together.
            </p>
          </div>

          {/* Community Stats */}
          <div className="grid md:grid-cols-4 gap-4 mb-12">
            {communityStats.map((stat) => (
              <Card key={stat.label} className="text-center">
                <CardContent className="pt-6">
                  <div className="text-primary mb-3 flex justify-center">{stat.icon}</div>
                  <p className="text-3xl font-bold text-foreground mb-1">{stat.value}</p>
                  <p className="text-sm text-muted-foreground">{stat.label}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Community Highlights */}
          <div className="mb-12">
            <h2 className="font-serif text-2xl font-bold text-foreground mb-6">What Makes Us Special</h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
              {communityHighlights.map((highlight) => (
                <Card key={highlight.title} className="hover:shadow-md transition-smooth">
                  <CardContent className="pt-6 text-center">
                    <span className="text-4xl mb-3 block">{highlight.emoji}</span>
                    <h3 className="font-medium text-foreground mb-2">{highlight.title}</h3>
                    <p className="text-xs text-muted-foreground">{highlight.description}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          {/* Featured Members */}
          <div className="mb-12">
            <h2 className="font-serif text-2xl font-bold text-foreground mb-6">Featured Members</h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
              {featuredMembers.map((member) => (
                <Card key={member.name} className="hover:shadow-md transition-smooth">
                  <CardContent className="pt-6 text-center">
                    <div className="w-16 h-16 bg-primary rounded-full flex items-center justify-center text-sm font-bold text-primary-foreground mx-auto mb-4">
                      {member.avatar}
                    </div>
                    <h3 className="font-serif text-lg font-bold text-foreground">{member.name}</h3>
                    <p className="text-xs text-primary mb-2">{member.role}</p>
                    <p className="text-xs text-muted-foreground mb-4">{member.bio}</p>
                    <Badge variant="outline" className="text-xs">
                      {member.followers} followers
                    </Badge>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          {/* Community Guidelines */}
          <Card className="bg-primary text-primary-foreground">
            <CardHeader>
              <CardTitle>Community Guidelines</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3">
                <li className="flex gap-3">
                  <span className="font-bold">✓</span>
                  <span>Be respectful and inclusive to all members</span>
                </li>
                <li className="flex gap-3">
                  <span className="font-bold">✓</span>
                  <span>Share knowledge and help others grow</span>
                </li>
                <li className="flex gap-3">
                  <span className="font-bold">✓</span>
                  <span>Report inappropriate content to moderators</span>
                </li>
                <li className="flex gap-3">
                  <span className="font-bold">✓</span>
                  <span>Collaborate and celebrate each other&apos;s successes</span>
                </li>
              </ul>
            </CardContent>
          </Card>

          {/* CTA */}
          <div className="text-center mt-12">
            <h3 className="font-serif text-2xl font-bold text-foreground mb-4">
              Ready to Join?
            </h3>
            <Button size="lg" asChild>
              <Link href="/signup">Become a Member Today</Link>
            </Button>
          </div>
        </div>
      </main>
      <Footer />
    </>
  )
}
