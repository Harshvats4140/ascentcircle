'use client'

import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Header } from '@/components/header'
import { Footer } from '@/components/footer'
import { Search, Calendar, MapPin, Users, Filter } from 'lucide-react'
import { useState } from 'react'

export default function EventsPage() {
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('all')

  const categories = ['All', 'Hackathon', 'Workshop', 'Talk', 'Networking']

  const events = [
    {
      id: 1,
      title: 'AI & Machine Learning Bootcamp',
      description: 'Learn the fundamentals of AI and ML with hands-on projects',
      date: 'Apr 20, 2024',
      time: '10:00 AM - 2:00 PM',
      location: 'San Francisco, CA',
      attendees: 245,
      category: 'Workshop',
      image: '🤖',
      rsvped: true,
    },
    {
      id: 2,
      title: 'Web Dev Hackathon 2024',
      description: 'Build amazing web applications in 24 hours',
      date: 'Apr 25-26, 2024',
      time: '48 Hours',
      location: 'Online',
      attendees: 312,
      category: 'Hackathon',
      image: '💻',
      rsvped: false,
    },
    {
      id: 3,
      title: 'Design Thinking Workshop',
      description: 'Master design thinking principles for innovation',
      date: 'May 5, 2024',
      time: '2:00 PM - 5:00 PM',
      location: 'Virtual',
      attendees: 128,
      category: 'Workshop',
      image: '🎨',
      rsvped: false,
    },
    {
      id: 4,
      title: 'Cloud Architecture Talk',
      description: 'Scaling applications on modern cloud platforms',
      date: 'May 10, 2024',
      time: '7:00 PM - 8:30 PM',
      location: 'San Francisco, CA',
      attendees: 89,
      category: 'Talk',
      image: '☁️',
      rsvped: false,
    },
    {
      id: 5,
      title: 'Startup Networking Mixer',
      description: 'Connect with founders, investors, and entrepreneurs',
      date: 'May 15, 2024',
      time: '6:00 PM - 9:00 PM',
      location: 'San Francisco, CA',
      attendees: 156,
      category: 'Networking',
      image: '🤝',
      rsvped: true,
    },
    {
      id: 6,
      title: 'Cybersecurity Masterclass',
      description: 'Advanced cybersecurity practices and threat analysis',
      date: 'May 20, 2024',
      time: '3:00 PM - 6:00 PM',
      location: 'Virtual',
      attendees: 201,
      category: 'Workshop',
      image: '🔒',
      rsvped: false,
    },
  ]

  const filteredEvents = events.filter(event => {
    const matchSearch = event.title.toLowerCase().includes(searchTerm.toLowerCase())
    const matchCategory = selectedCategory === 'All' || event.category === selectedCategory
    return matchSearch && matchCategory
  })

  return (
    <>
      <Header />
      <main className="min-h-screen bg-muted/30 py-12 px-6">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="mb-12">
            <h1 className="font-serif text-4xl font-bold text-foreground mb-2">
              Upcoming Events
            </h1>
            <p className="text-muted-foreground">
              Discover workshops, hackathons, and networking opportunities
            </p>
          </div>

          {/* Search & Filters */}
          <div className="bg-background rounded-lg p-6 mb-8 border border-border">
            <div className="flex flex-col md:flex-row gap-4 items-end">
              <div className="flex-grow">
                <label className="text-sm font-medium text-foreground block mb-2">
                  Search Events
                </label>
                <div className="relative">
                  <Search className="absolute left-3 top-3 text-muted-foreground" size={18} />
                  <Input
                    type="text"
                    placeholder="Search by title..."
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
                  variant={selectedCategory === cat ? 'primary' : 'outline'}
                  size="sm"
                  onClick={() => setSelectedCategory(cat)}
                >
                  {cat}
                </Button>
              ))}
            </div>
          </div>

          {/* Events Grid */}
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredEvents.map((event) => (
              <Card key={event.id} className="hover:shadow-lg transition-smooth flex flex-col">
                <CardContent className="pt-6 flex-grow flex flex-col">
                  <div className="flex items-start justify-between mb-3">
                    <span className="text-4xl">{event.image}</span>
                    <Badge variant="secondary" className="text-xs">
                      {event.category}
                    </Badge>
                  </div>
                  <h3 className="font-serif text-lg font-bold text-foreground mb-2">
                    {event.title}
                  </h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    {event.description}
                  </p>
                  <div className="flex-grow" />
                  <div className="space-y-2 text-sm text-muted-foreground mb-4">
                    <div className="flex items-center gap-2">
                      <Calendar size={16} />
                      {event.date}
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin size={16} />
                      {event.location}
                    </div>
                    <div className="flex items-center gap-2">
                      <Users size={16} />
                      {event.attendees} attending
                    </div>
                  </div>
                  <Button
                    variant={event.rsvped ? 'secondary' : 'primary'}
                    size="sm"
                    className="w-full"
                    asChild
                  >
                    <Link href={`/events/${event.id}`}>
                      {event.rsvped ? 'View Event' : 'RSVP Now'}
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>

          {filteredEvents.length === 0 && (
            <div className="text-center py-12">
              <p className="text-muted-foreground">No events found. Try adjusting your filters.</p>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </>
  )
}
