'use client'

import Link from 'next/link'
import { useParams } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Header } from '@/components/header'
import { Footer } from '@/components/footer'
import { Users, MessageSquare, Share2, Heart, Edit, Github } from 'lucide-react'
import { useState } from 'react'

export default function ProjectDetailPage() {
  const params = useParams()
  const projectId = params.id

  const [isJoined, setIsJoined] = useState(false)
  const [isLiked, setIsLiked] = useState(false)

  // TODO: Fetch project details from Supabase
  const project = {
    id: projectId,
    name: 'E-commerce Platform',
    description: 'Building a modern e-commerce platform with React and Node.js',
    fullDescription: `This project aims to create a fully functional e-commerce platform with modern technologies. Features include:
    - Product catalog with advanced filtering
    - Shopping cart and checkout system
    - Payment integration (Stripe)
    - User authentication and profiles
    - Admin dashboard for inventory management
    - Real-time notifications
    - Mobile responsive design`,
    status: 'Active',
    progress: 75,
    startDate: 'Jan 15, 2024',
    estimatedEnd: 'May 30, 2024',
    members: 5,
    technologies: ['React', 'Node.js', 'PostgreSQL', 'Stripe', 'AWS', 'Docker'],
    lead: {
      name: 'Sarah Chen',
      role: 'Project Lead',
      avatar: 'SC',
    },
    team: [
      { name: 'Sarah Chen', role: 'Backend Lead', avatar: 'SC' },
      { name: 'Mike Johnson', role: 'Frontend Lead', avatar: 'MJ' },
      { name: 'Lisa Wong', role: 'UI/UX Designer', avatar: 'LW' },
      { name: 'David Brown', role: 'DevOps', avatar: 'DB' },
      { name: 'Alex Garcia', role: 'Developer', avatar: 'AG' },
    ],
    updates: [
      { date: 'Mar 10, 2024', text: 'Successfully deployed payment gateway integration' },
      { date: 'Mar 5, 2024', text: 'Completed admin dashboard development' },
      { date: 'Feb 28, 2024', text: 'User authentication system deployed' },
    ],
    repositoryUrl: 'https://github.com/example/ecommerce',
    lookingForMembers: false,
  }

  return (
    <>
      <Header />
      <main className="min-h-screen bg-muted/30 py-12 px-6">
        <div className="max-w-6xl mx-auto">
          {/* Project Header */}
          <Card className="mb-8">
            <CardContent className="pt-8">
              <div className="flex items-start justify-between mb-6">
                <div>
                  <div className="flex items-center gap-4 mb-3">
                    <span className="text-5xl">🛍️</span>
                    <Badge variant="secondary">{project.status}</Badge>
                  </div>
                  <h1 className="font-serif text-4xl font-bold text-foreground mb-2">
                    {project.name}
                  </h1>
                  <p className="text-muted-foreground">{project.description}</p>
                </div>
                <div className="flex gap-2">
                  <Button variant="ghost" size="sm">
                    <Heart size={20} fill={isLiked ? 'currentColor' : 'none'} onClick={() => setIsLiked(!isLiked)} />
                  </Button>
                  <Button variant="ghost" size="sm">
                    <Share2 size={20} />
                  </Button>
                </div>
              </div>

              {/* Progress */}
              <div className="bg-muted/50 p-4 rounded-lg mb-6">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-foreground">Project Progress</span>
                  <span className="text-sm font-bold text-primary">{project.progress}%</span>
                </div>
                <div className="h-3 bg-border rounded-full overflow-hidden">
                  <div
                    className="h-full bg-primary transition-all"
                    style={{ width: `${project.progress}%` }}
                  />
                </div>
              </div>

              {/* Join Button */}
              <Button
                size="lg"
                className="w-full mb-6"
                onClick={() => setIsJoined(!isJoined)}
              >
                {isJoined ? '✓ You\'re a Member' : 'Join Project'}
              </Button>
            </CardContent>
          </Card>

          <div className="grid md:grid-cols-3 gap-6">
            {/* Main Content */}
            <div className="md:col-span-2 space-y-6">
              {/* About */}
              <Card>
                <CardHeader>
                  <CardTitle>About</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-foreground whitespace-pre-line mb-4">
                    {project.fullDescription}
                  </p>
                </CardContent>
              </Card>

              {/* Technologies */}
              <Card>
                <CardHeader>
                  <CardTitle>Technologies</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {project.technologies.map((tech) => (
                      <Badge key={tech} variant="secondary">
                        {tech}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Recent Updates */}
              <Card>
                <CardHeader>
                  <CardTitle>Recent Updates</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {project.updates.map((update, i) => (
                      <div key={i} className="pb-4 border-b border-border last:border-0 last:pb-0">
                        <p className="text-sm text-muted-foreground mb-1">{update.date}</p>
                        <p className="text-foreground">{update.text}</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              {/* Details */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Details</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Start Date</p>
                    <p className="font-medium text-foreground">{project.startDate}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Est. Completion</p>
                    <p className="font-medium text-foreground">{project.estimatedEnd}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Team Size</p>
                    <p className="font-medium text-foreground">{project.members} members</p>
                  </div>
                </CardContent>
              </Card>

              {/* Team */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Team</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {project.team.map((member) => (
                      <div key={member.name} className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center text-xs font-bold text-primary-foreground">
                          {member.avatar}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-foreground">{member.name}</p>
                          <p className="text-xs text-muted-foreground">{member.role}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Repository */}
              <Button asChild variant="outline" className="w-full">
                <Link href={project.repositoryUrl} target="_blank">
                  <Github size={16} className="mr-2" />
                  View Repository
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  )
}
