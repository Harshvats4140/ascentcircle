'use client'

import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Header } from '@/components/header'
import { Footer } from '@/components/footer'
import { Trophy, Medal, Star, Award, Zap, Users } from 'lucide-react'

export default function WallOfFamePage() {
  const topContributors = [
    {
      rank: 1,
      name: 'Sarah Chen',
      points: 5420,
      achievements: 12,
      role: 'Full Stack Developer',
      contribution: 'Events: 15, Projects: 8, Posts: 124',
      badge: '👑',
    },
    {
      rank: 2,
      name: 'Mike Johnson',
      points: 4850,
      achievements: 10,
      role: 'DevOps Engineer',
      contribution: 'Events: 12, Projects: 6, Posts: 98',
      badge: '🥈',
    },
    {
      rank: 3,
      name: 'Lisa Wong',
      points: 4320,
      achievements: 9,
      role: 'Senior Frontend Engineer',
      contribution: 'Events: 10, Projects: 7, Posts: 115',
      badge: '🥉',
    },
    {
      rank: 4,
      name: 'David Brown',
      points: 3890,
      achievements: 8,
      role: 'Backend Developer',
      contribution: 'Events: 9, Projects: 5, Posts: 87',
      badge: '🌟',
    },
    {
      rank: 5,
      name: 'Alex Garcia',
      points: 3450,
      achievements: 7,
      role: 'Full Stack Developer',
      contribution: 'Events: 8, Projects: 4, Posts: 72',
      badge: '✨',
    },
  ]

  const achievements = [
    {
      id: 1,
      title: 'Event Organizer',
      description: 'Organized 5 successful events',
      icon: '📅',
      rarity: 'rare',
      holders: 23,
    },
    {
      id: 2,
      title: 'Project Lead',
      description: 'Led a project to completion',
      icon: '📋',
      rarity: 'epic',
      holders: 12,
    },
    {
      id: 3,
      title: 'Community Helper',
      description: 'Answered 50 forum questions',
      icon: '🤝',
      rarity: 'common',
      holders: 89,
    },
    {
      id: 4,
      title: 'Innovation Pioneer',
      description: 'Started a trending project',
      icon: '💡',
      rarity: 'legendary',
      holders: 3,
    },
    {
      id: 5,
      title: 'Networking Master',
      description: 'Connected 100+ community members',
      icon: '🌐',
      rarity: 'epic',
      holders: 8,
    },
    {
      id: 6,
      title: 'Code Contributor',
      description: 'Contributed code to 3+ projects',
      icon: '💻',
      rarity: 'rare',
      holders: 34,
    },
  ]

  return (
    <>
      <Header />
      <main className="min-h-screen bg-muted/30 py-12 px-6">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="text-center mb-12">
            <div className="flex items-center justify-center gap-3 mb-4">
              <Trophy size={40} className="text-accent" />
              <h1 className="font-serif text-4xl font-bold text-foreground">Wall of Fame</h1>
            </div>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Celebrating our most active and engaged community members who are driving innovation and collaboration.
            </p>
          </div>

          {/* Top Contributors */}
          <div className="mb-12">
            <h2 className="font-serif text-2xl font-bold text-foreground mb-6">Top Contributors</h2>
            <div className="space-y-3">
              {topContributors.map((contributor) => (
                <Card key={contributor.rank} className="hover:shadow-lg transition-smooth">
                  <CardContent className="pt-6">
                    <div className="flex items-center gap-6">
                      {/* Rank */}
                      <div className="text-center flex-shrink-0">
                        <span className="text-3xl">{contributor.badge}</span>
                        <p className="text-xs text-muted-foreground mt-1">Rank #{contributor.rank}</p>
                      </div>

                      {/* Member Info */}
                      <div className="flex-grow">
                        <h3 className="font-serif text-lg font-bold text-foreground">
                          {contributor.name}
                        </h3>
                        <p className="text-sm text-primary mb-2">{contributor.role}</p>
                        <p className="text-xs text-muted-foreground">{contributor.contribution}</p>
                      </div>

                      {/* Stats */}
                      <div className="text-right flex-shrink-0">
                        <div className="text-3xl font-bold text-accent mb-2">
                          {contributor.points.toLocaleString()}
                        </div>
                        <p className="text-xs text-muted-foreground mb-2">Community Points</p>
                        <div className="flex gap-1">
                          {[...Array(contributor.achievements)].map((_, i) => (
                            <Star key={i} size={14} fill="currentColor" className="text-accent" />
                          ))}
                        </div>
                      </div>

                      {/* View Profile */}
                      <Button variant="outline" size="sm" asChild>
                        <Link href={`/profile/${contributor.rank}`}>View Profile</Link>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          {/* Achievements */}
          <div>
            <h2 className="font-serif text-2xl font-bold text-foreground mb-6">Achievements & Badges</h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {achievements.map((achievement) => (
                <Card key={achievement.id} className="hover:shadow-md transition-smooth">
                  <CardContent className="pt-6 text-center">
                    <span className="text-5xl mb-3 block">{achievement.icon}</span>
                    <h3 className="font-medium text-foreground mb-1">{achievement.title}</h3>
                    <p className="text-xs text-muted-foreground mb-3">{achievement.description}</p>
                    <div className="flex items-center justify-center gap-2">
                      <Badge
                        variant={
                          achievement.rarity === 'legendary'
                            ? 'accent'
                            : achievement.rarity === 'epic'
                            ? 'secondary'
                            : 'outline'
                        }
                        className="text-xs capitalize"
                      >
                        {achievement.rarity}
                      </Badge>
                      <span className="text-xs text-muted-foreground">{achievement.holders} holders</span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          {/* Call to Action */}
          <div className="bg-primary text-primary-foreground rounded-lg p-8 mt-12 text-center">
            <h3 className="font-serif text-2xl font-bold mb-3">
              Start Your Journey to Fame
            </h3>
            <p className="mb-6 opacity-90">
              Participate in events, contribute to projects, and help the community to earn points and badges.
            </p>
            <Button variant="secondary" size="lg" asChild>
              <Link href="/dashboard">Get Started</Link>
            </Button>
          </div>
        </div>
      </main>
      <Footer />
    </>
  )
}
