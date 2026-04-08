'use client'

import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Header } from '@/components/header'
import { Footer } from '@/components/footer'
import { Plus, BookOpen, Users, Trophy, Calendar, ArrowRight } from 'lucide-react'

export default function DashboardPage() {
  const recentEvents = [
    { id: 1, title: 'Hackathon 2024', date: 'Apr 15, 2024', attendees: 245 },
    { id: 2, title: 'AI Workshop', date: 'Apr 20, 2024', attendees: 89 },
    { id: 3, title: 'Design Talk', date: 'Apr 25, 2024', attendees: 156 },
  ]

  const yourProjects = [
    { id: 1, title: 'E-commerce Platform', members: 5, progress: 75 },
    { id: 2, title: 'AI Chatbot', members: 3, progress: 45 },
    { id: 3, title: 'Mobile App', members: 4, progress: 60 },
  ]

  const stats = [
    { label: 'Events Attended', value: '12' },
    { label: 'Projects Created', value: '3' },
    { label: 'Community Points', value: '2,450' },
    { label: 'Connections', value: '89' },
  ]

  return (
    <>
      <Header />
      <main className="min-h-screen bg-muted/30 py-12 px-6">
        <div className="max-w-6xl mx-auto">
          {/* Welcome Section */}
          <div className="mb-12">
            <h1 className="font-serif text-4xl font-bold text-foreground mb-2">
              Welcome back!
            </h1>
            <p className="text-muted-foreground">
              You&apos;re making great progress in the Ascent Circle community.
            </p>
          </div>

          {/* Stats Grid */}
          <div className="grid md:grid-cols-4 gap-4 mb-12">
            {stats.map((stat) => (
              <Card key={stat.label} className="text-center">
                <CardContent className="pt-6">
                  <div className="text-3xl font-bold text-primary mb-2">{stat.value}</div>
                  <p className="text-sm text-muted-foreground">{stat.label}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="grid md:grid-cols-2 gap-8">
            {/* Upcoming Events */}
            <div>
              <div className="flex items-center justify-between mb-6">
                <h2 className="font-serif text-2xl font-bold text-foreground flex items-center gap-2">
                  <Calendar size={24} className="text-primary" />
                  Upcoming Events
                </h2>
                <Button variant="ghost" size="sm" asChild>
                  <Link href="/events">View All</Link>
                </Button>
              </div>
              <div className="space-y-4">
                {recentEvents.map((event) => (
                  <Card key={event.id} className="hover:shadow-md transition-smooth">
                    <CardContent className="pt-4 flex items-center justify-between">
                      <div>
                        <h3 className="font-medium text-foreground">{event.title}</h3>
                        <p className="text-sm text-muted-foreground mt-1">{event.date}</p>
                        <Badge variant="secondary" className="mt-2">{event.attendees} attending</Badge>
                      </div>
                      <Button variant="ghost" size="sm" asChild>
                        <Link href={`/events/${event.id}`}>Join</Link>
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>

            {/* Your Projects */}
            <div>
              <div className="flex items-center justify-between mb-6">
                <h2 className="font-serif text-2xl font-bold text-foreground flex items-center gap-2">
                  <BookOpen size={24} className="text-primary" />
                  Your Projects
                </h2>
                <Button size="sm" asChild>
                  <Link href="/projects/new">
                    <Plus size={16} className="mr-2" />
                    New
                  </Link>
                </Button>
              </div>
              <div className="space-y-4">
                {yourProjects.map((project) => (
                  <Card key={project.id} className="hover:shadow-md transition-smooth">
                    <CardContent className="pt-4">
                      <div className="flex items-start justify-between mb-2">
                        <h3 className="font-medium text-foreground">{project.title}</h3>
                        <Badge variant="accent">{project.progress}%</Badge>
                      </div>
                      <div className="h-2 bg-border rounded-full overflow-hidden mb-2">
                        <div
                          className="h-full bg-primary transition-all"
                          style={{ width: `${project.progress}%` }}
                        />
                      </div>
                      <p className="text-xs text-muted-foreground">{project.members} team members</p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="mt-12 grid md:grid-cols-3 gap-4">
            <Card className="border-2 border-primary/20 hover:border-primary transition-smooth cursor-pointer">
              <CardContent className="pt-6 text-center">
                <Users size={32} className="text-primary mx-auto mb-3" />
                <h3 className="font-medium text-foreground mb-2">Browse Community</h3>
                <p className="text-xs text-muted-foreground">Connect with members</p>
              </CardContent>
            </Card>
            <Card className="border-2 border-primary/20 hover:border-primary transition-smooth cursor-pointer">
              <CardContent className="pt-6 text-center">
                <Trophy size={32} className="text-primary mx-auto mb-3" />
                <h3 className="font-medium text-foreground mb-2">Wall of Fame</h3>
                <p className="text-xs text-muted-foreground">See top contributors</p>
              </CardContent>
            </Card>
            <Card className="border-2 border-primary/20 hover:border-primary transition-smooth cursor-pointer">
              <CardContent className="pt-6 text-center">
                <BookOpen size={32} className="text-primary mx-auto mb-3" />
                <h3 className="font-medium text-foreground mb-2">Forum</h3>
                <p className="text-xs text-muted-foreground">Join discussions</p>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
      <Footer />
    </>
  )
}
