'use client'

import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Header } from '@/components/header'
import { Footer } from '@/components/footer'
import { BarChart3, Users, Calendar, MessageSquare, FolderOpen, TrendingUp, Settings, LogOut } from 'lucide-react'

export default function AdminDashboardPage() {
  // TODO: Fetch admin data from Supabase and verify admin role
  const stats = [
    {
      label: 'Total Users',
      value: '2,456',
      change: '+12%',
      icon: <Users size={24} />,
      color: 'text-blue-500',
    },
    {
      label: 'Active Events',
      value: '24',
      change: '+3',
      icon: <Calendar size={24} />,
      color: 'text-green-500',
    },
    {
      label: 'Projects',
      value: '87',
      change: '+8',
      icon: <FolderOpen size={24} />,
      color: 'text-purple-500',
    },
    {
      label: 'Forum Posts',
      value: '1,234',
      change: '+156',
      icon: <MessageSquare size={24} />,
      color: 'text-orange-500',
    },
  ]

  const recentActivity = [
    { type: 'user', text: 'New user registration', user: 'John Doe', time: '5 minutes ago' },
    { type: 'event', text: 'Event created', user: 'Admin', time: '30 minutes ago' },
    { type: 'project', text: 'New project posted', user: 'Sarah Chen', time: '1 hour ago' },
    { type: 'report', text: 'Content flagged for review', user: 'System', time: '2 hours ago' },
  ]

  const moderationQueue = [
    { id: 1, type: 'Post', content: 'Forum post flagged for review', status: 'pending', date: 'Mar 15, 2024' },
    { id: 2, type: 'Comment', content: 'Inappropriate comment reported', status: 'pending', date: 'Mar 15, 2024' },
    { id: 3, type: 'User', content: 'Suspicious account activity', status: 'in-review', date: 'Mar 14, 2024' },
  ]

  return (
    <>
      <Header />
      <main className="min-h-screen bg-muted/30 py-12 px-6">
        <div className="max-w-7xl mx-auto">
          {/* Admin Header */}
          <div className="flex items-center justify-between mb-12">
            <div>
              <h1 className="font-serif text-4xl font-bold text-foreground mb-2">
                Admin Dashboard
              </h1>
              <p className="text-muted-foreground">
                Manage platform, users, and content
              </p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" asChild>
                <Link href="/admin/settings">
                  <Settings size={18} className="mr-2" />
                  Settings
                </Link>
              </Button>
              <Button variant="ghost">
                <LogOut size={18} />
              </Button>
            </div>
          </div>

          {/* Statistics */}
          <div className="grid md:grid-cols-4 gap-4 mb-12">
            {stats.map((stat) => (
              <Card key={stat.label}>
                <CardContent className="pt-6">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground mb-1">{stat.label}</p>
                      <p className="text-3xl font-bold text-foreground">{stat.value}</p>
                      <p className="text-xs text-green-500 mt-2">{stat.change}</p>
                    </div>
                    <div className={`${stat.color}`}>{stat.icon}</div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {/* Management Sections */}
            <div className="md:col-span-2 space-y-6">
              {/* Quick Actions */}
              <Card>
                <CardHeader>
                  <CardTitle>Quick Actions</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid md:grid-cols-2 gap-3">
                    <Button asChild variant="outline" className="justify-start">
                      <Link href="/admin/users">
                        <Users size={18} className="mr-2" />
                        Manage Users
                      </Link>
                    </Button>
                    <Button asChild variant="outline" className="justify-start">
                      <Link href="/admin/events">
                        <Calendar size={18} className="mr-2" />
                        Manage Events
                      </Link>
                    </Button>
                    <Button asChild variant="outline" className="justify-start">
                      <Link href="/admin/projects">
                        <FolderOpen size={18} className="mr-2" />
                        Manage Projects
                      </Link>
                    </Button>
                    <Button asChild variant="outline" className="justify-start">
                      <Link href="/admin/content">
                        <MessageSquare size={18} className="mr-2" />
                        Manage Content
                      </Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Moderation Queue */}
              <Card>
                <CardHeader>
                  <CardTitle>Moderation Queue</CardTitle>
                  <CardDescription>Items awaiting review</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {moderationQueue.map((item) => (
                      <div key={item.id} className="flex items-center justify-between p-3 border border-border rounded-lg">
                        <div>
                          <p className="font-medium text-foreground">{item.type}</p>
                          <p className="text-sm text-muted-foreground">{item.content}</p>
                        </div>
                        <div className="flex items-center gap-3">
                          <Badge
                            variant={item.status === 'pending' ? 'accent' : 'secondary'}
                            className="text-xs capitalize"
                          >
                            {item.status}
                          </Badge>
                          <Button variant="outline" size="sm">
                            Review
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                  <Button variant="ghost" className="w-full mt-4">
                    View All Flagged Content
                  </Button>
                </CardContent>
              </Card>
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              {/* Recent Activity */}
              <Card>
                <CardHeader>
                  <CardTitle>Recent Activity</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {recentActivity.map((activity, i) => (
                      <div key={i} className="pb-4 border-b border-border last:border-0 last:pb-0">
                        <p className="font-medium text-foreground text-sm">{activity.text}</p>
                        <p className="text-xs text-muted-foreground mt-1">{activity.user}</p>
                        <p className="text-xs text-muted-foreground">{activity.time}</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* System Status */}
              <Card>
                <CardHeader>
                  <CardTitle>System Status</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-foreground">API Status</span>
                    <Badge variant="secondary" className="text-xs">Operational</Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-foreground">Database</span>
                    <Badge variant="secondary" className="text-xs">Healthy</Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-foreground">Storage</span>
                    <Badge variant="secondary" className="text-xs">Operational</Badge>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  )
}
