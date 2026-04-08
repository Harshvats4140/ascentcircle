'use client'

import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Header } from '@/components/header'
import { Footer } from '@/components/footer'
import { Search, Plus, Users, TrendingUp, Filter, BookOpen } from 'lucide-react'
import { useState } from 'react'

export default function ProjectsPage() {
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedStatus, setSelectedStatus] = useState('all')

  const statuses = ['All', 'Active', 'Completed', 'Looking for Members']

  const projects = [
    {
      id: 1,
      name: 'E-commerce Platform',
      description: 'Building a modern e-commerce platform with React and Node.js',
      status: 'Active',
      members: 5,
      progress: 75,
      technologies: ['React', 'Node.js', 'PostgreSQL', 'Stripe'],
      views: 1245,
      joined: true,
      image: '🛍️',
    },
    {
      id: 2,
      name: 'AI Content Generator',
      description: 'AI-powered tool for generating blog posts and articles',
      status: 'Active',
      members: 3,
      progress: 45,
      technologies: ['Python', 'GPT-4', 'FastAPI', 'React'],
      views: 892,
      joined: false,
      image: '🤖',
    },
    {
      id: 3,
      name: 'Mobile Health App',
      description: 'Cross-platform health tracking and fitness app',
      status: 'Active',
      members: 7,
      progress: 60,
      technologies: ['React Native', 'Firebase', 'Redux', 'Figma'],
      views: 2134,
      joined: false,
      image: '❤️',
    },
    {
      id: 4,
      name: 'Data Visualization Dashboard',
      description: 'Real-time data visualization and analytics dashboard',
      status: 'Looking for Members',
      members: 2,
      progress: 20,
      technologies: ['Vue.js', 'D3.js', 'Python', 'PostgreSQL'],
      views: 456,
      joined: false,
      image: '📊',
    },
    {
      id: 5,
      name: 'Open Source Design System',
      description: 'Comprehensive design system for web applications',
      status: 'Completed',
      members: 8,
      progress: 100,
      technologies: ['Figma', 'CSS', 'Storybook', 'React'],
      views: 3456,
      joined: true,
      image: '🎨',
    },
    {
      id: 6,
      name: 'Blockchain Voting System',
      description: 'Secure and transparent voting system using blockchain',
      status: 'Active',
      members: 4,
      progress: 55,
      technologies: ['Solidity', 'Web3.js', 'React', 'Ethereum'],
      views: 1678,
      joined: false,
      image: '⛓️',
    },
  ]

  const filteredProjects = projects.filter(project => {
    const matchSearch = project.name.toLowerCase().includes(searchTerm.toLowerCase())
    const matchStatus = selectedStatus === 'All' || project.status === selectedStatus
    return matchSearch && matchStatus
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
                Community Projects
              </h1>
              <p className="text-muted-foreground">
                Collaborate on innovative projects and build your portfolio
              </p>
            </div>
            <Button asChild>
              <Link href="/projects/new">
                <Plus size={18} className="mr-2" />
                New Project
              </Link>
            </Button>
          </div>

          {/* Search & Filters */}
          <div className="bg-background rounded-lg p-6 mb-8 border border-border">
            <div className="flex flex-col md:flex-row gap-4 items-end">
              <div className="flex-grow">
                <label className="text-sm font-medium text-foreground block mb-2">
                  Search Projects
                </label>
                <div className="relative">
                  <Search className="absolute left-3 top-3 text-muted-foreground" size={18} />
                  <Input
                    type="text"
                    placeholder="Search by project name..."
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

            {/* Status Filter */}
            <div className="mt-6 flex flex-wrap gap-2">
              {statuses.map((status) => (
                <Button
                  key={status}
                  variant={selectedStatus === status ? 'primary' : 'outline'}
                  size="sm"
                  onClick={() => setSelectedStatus(status)}
                >
                  {status}
                </Button>
              ))}
            </div>
          </div>

          {/* Projects Grid */}
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProjects.map((project) => (
              <Card key={project.id} className="hover:shadow-lg transition-smooth flex flex-col">
                <CardContent className="pt-6 flex-grow flex flex-col">
                  <div className="flex items-start justify-between mb-3">
                    <span className="text-4xl">{project.image}</span>
                    <Badge
                      variant={
                        project.status === 'Completed'
                          ? 'accent'
                          : project.status === 'Looking for Members'
                          ? 'outline'
                          : 'secondary'
                      }
                    >
                      {project.status}
                    </Badge>
                  </div>

                  <h3 className="font-serif text-lg font-bold text-foreground mb-2">
                    {project.name}
                  </h3>
                  <p className="text-sm text-muted-foreground mb-4 flex-grow">
                    {project.description}
                  </p>

                  {/* Progress Bar */}
                  <div className="mb-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs text-muted-foreground">Progress</span>
                      <span className="text-xs font-medium text-foreground">{project.progress}%</span>
                    </div>
                    <div className="h-2 bg-border rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary transition-all"
                        style={{ width: `${project.progress}%` }}
                      />
                    </div>
                  </div>

                  {/* Technologies */}
                  <div className="mb-4 flex flex-wrap gap-1">
                    {project.technologies.slice(0, 2).map((tech) => (
                      <Badge key={tech} variant="outline" className="text-xs">
                        {tech}
                      </Badge>
                    ))}
                    {project.technologies.length > 2 && (
                      <Badge variant="outline" className="text-xs">
                        +{project.technologies.length - 2}
                      </Badge>
                    )}
                  </div>

                  {/* Stats & Action */}
                  <div className="flex items-center justify-between pt-4 border-t border-border">
                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Users size={14} />
                        {project.members}
                      </span>
                      <span className="flex items-center gap-1">
                        <TrendingUp size={14} />
                        {project.views}
                      </span>
                    </div>
                    <Button
                      variant={project.joined ? 'secondary' : 'outline'}
                      size="sm"
                      asChild
                    >
                      <Link href={`/projects/${project.id}`}>
                        {project.joined ? 'View' : 'Join'}
                      </Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {filteredProjects.length === 0 && (
            <div className="text-center py-12">
              <BookOpen size={48} className="mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">No projects found. Try adjusting your filters.</p>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </>
  )
}
