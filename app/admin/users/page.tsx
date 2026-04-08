'use client'

import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Header } from '@/components/header'
import { Footer } from '@/components/footer'
import { Search, Edit, Trash2, Shield, Ban, ChevronLeft } from 'lucide-react'
import { useState } from 'react'

export default function AdminUsersPage() {
  const [searchTerm, setSearchTerm] = useState('')

  const users = [
    {
      id: 1,
      name: 'Sarah Chen',
      email: 'sarah@example.com',
      role: 'Admin',
      status: 'Active',
      joinDate: 'Jan 15, 2024',
      posts: 45,
      events: 12,
    },
    {
      id: 2,
      name: 'Mike Johnson',
      email: 'mike@example.com',
      role: 'Moderator',
      status: 'Active',
      joinDate: 'Feb 1, 2024',
      posts: 32,
      events: 8,
    },
    {
      id: 3,
      name: 'Lisa Wong',
      email: 'lisa@example.com',
      role: 'Member',
      status: 'Active',
      joinDate: 'Feb 10, 2024',
      posts: 18,
      events: 5,
    },
    {
      id: 4,
      name: 'David Brown',
      email: 'david@example.com',
      role: 'Member',
      status: 'Suspended',
      joinDate: 'Jan 20, 2024',
      posts: 2,
      events: 1,
    },
    {
      id: 5,
      name: 'Alex Garcia',
      email: 'alex@example.com',
      role: 'Member',
      status: 'Active',
      joinDate: 'Mar 1, 2024',
      posts: 24,
      events: 6,
    },
  ]

  const filteredUsers = users.filter(user =>
    user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.email.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <>
      <Header />
      <main className="min-h-screen bg-muted/30 py-12 px-6">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="flex items-center gap-4 mb-8">
            <Button variant="ghost" asChild>
              <Link href="/admin">
                <ChevronLeft size={18} className="mr-2" />
                Back
              </Link>
            </Button>
            <div>
              <h1 className="font-serif text-3xl font-bold text-foreground">Manage Users</h1>
              <p className="text-muted-foreground">Total: {users.length} users</p>
            </div>
          </div>

          {/* Search */}
          <Card className="mb-6">
            <CardContent className="pt-6">
              <div className="relative">
                <Search className="absolute left-3 top-3 text-muted-foreground" size={18} />
                <Input
                  type="text"
                  placeholder="Search by name or email..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </CardContent>
          </Card>

          {/* Users Table */}
          <Card>
            <CardContent className="pt-6">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left py-3 px-4 font-medium text-foreground">Name</th>
                      <th className="text-left py-3 px-4 font-medium text-foreground">Role</th>
                      <th className="text-left py-3 px-4 font-medium text-foreground">Status</th>
                      <th className="text-left py-3 px-4 font-medium text-foreground">Activity</th>
                      <th className="text-left py-3 px-4 font-medium text-foreground">Joined</th>
                      <th className="text-left py-3 px-4 font-medium text-foreground">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUsers.map((user) => (
                      <tr key={user.id} className="border-b border-border hover:bg-muted/50 transition-smooth">
                        <td className="py-4 px-4">
                          <div>
                            <p className="font-medium text-foreground">{user.name}</p>
                            <p className="text-xs text-muted-foreground">{user.email}</p>
                          </div>
                        </td>
                        <td className="py-4 px-4">
                          <Badge variant={user.role === 'Admin' ? 'primary' : user.role === 'Moderator' ? 'secondary' : 'outline'}>
                            {user.role}
                          </Badge>
                        </td>
                        <td className="py-4 px-4">
                          <Badge variant={user.status === 'Active' ? 'secondary' : 'outline'}>
                            {user.status}
                          </Badge>
                        </td>
                        <td className="py-4 px-4 text-xs text-muted-foreground">
                          {user.posts} posts • {user.events} events
                        </td>
                        <td className="py-4 px-4 text-xs text-muted-foreground">
                          {user.joinDate}
                        </td>
                        <td className="py-4 px-4">
                          <div className="flex gap-2">
                            <Button variant="ghost" size="sm">
                              <Edit size={16} />
                            </Button>
                            <Button variant="ghost" size="sm">
                              {user.status === 'Suspended' ? (
                                <Shield size={16} />
                              ) : (
                                <Ban size={16} />
                              )}
                            </Button>
                            <Button variant="ghost" size="sm">
                              <Trash2 size={16} />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
      <Footer />
    </>
  )
}
