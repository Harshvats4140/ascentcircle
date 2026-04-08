'use client'

import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Header } from '@/components/header'
import { Footer } from '@/components/footer'
import { Mail, MapPin, Link as LinkIcon, Edit } from 'lucide-react'

export default function ProfilePage() {
  // TODO: Fetch user profile from Supabase
  const profile = {
    name: 'John Doe',
    title: 'Full Stack Developer',
    bio: 'Passionate about building innovative solutions and mentoring junior developers.',
    location: 'San Francisco, CA',
    email: 'john@example.com',
    website: 'johndoe.com',
    skills: ['React', 'Node.js', 'Python', 'UI/UX Design', 'Cloud Architecture'],
    stats: {
      followers: 234,
      projects: 12,
      contributions: 456,
    },
    projects: [
      { id: 1, name: 'AI Chatbot', description: 'Conversational AI chatbot' },
      { id: 2, name: 'Design System', description: 'Reusable component library' },
    ],
  }

  return (
    <>
      <Header />
      <main className="min-h-screen bg-muted/30 py-12 px-6">
        <div className="max-w-4xl mx-auto">
          {/* Profile Header */}
          <Card className="mb-8">
            <CardContent className="pt-8">
              <div className="flex flex-col md:flex-row gap-8 items-start">
                <div className="w-32 h-32 bg-primary rounded-lg flex items-center justify-center text-primary-foreground text-4xl font-serif font-bold flex-shrink-0">
                  {profile.name.charAt(0)}{profile.name.split(' ')[1]?.charAt(0)}
                </div>
                <div className="flex-grow">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h1 className="font-serif text-3xl font-bold text-foreground">
                        {profile.name}
                      </h1>
                      <p className="text-lg text-primary mt-1">{profile.title}</p>
                    </div>
                    <Button asChild>
                      <Link href="/profile/edit">
                        <Edit size={16} className="mr-2" />
                        Edit Profile
                      </Link>
                    </Button>
                  </div>
                  <p className="text-foreground mb-4">{profile.bio}</p>
                  <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                    <span className="flex items-center gap-2">
                      <MapPin size={16} />
                      {profile.location}
                    </span>
                    <span className="flex items-center gap-2">
                      <Mail size={16} />
                      {profile.email}
                    </span>
                    <span className="flex items-center gap-2">
                      <LinkIcon size={16} />
                      {profile.website}
                    </span>
                  </div>
                </div>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-3 gap-4 mt-8 pt-8 border-t border-border">
                {[
                  { label: 'Followers', value: profile.stats.followers },
                  { label: 'Projects', value: profile.stats.projects },
                  { label: 'Contributions', value: profile.stats.contributions },
                ].map((stat) => (
                  <div key={stat.label} className="text-center">
                    <div className="text-2xl font-bold text-primary">{stat.value}</div>
                    <p className="text-xs text-muted-foreground mt-1">{stat.label}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Skills */}
          <Card className="mb-8">
            <CardHeader>
              <CardTitle>Skills & Expertise</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {profile.skills.map((skill) => (
                  <Badge key={skill} variant="secondary">
                    {skill}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Projects */}
          <Card>
            <CardHeader>
              <CardTitle>Featured Projects</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {profile.projects.map((project) => (
                  <div key={project.id} className="p-4 border border-border rounded-lg hover:shadow-md transition-smooth">
                    <h3 className="font-medium text-foreground mb-1">{project.name}</h3>
                    <p className="text-sm text-muted-foreground">{project.description}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
      <Footer />
    </>
  )
}
