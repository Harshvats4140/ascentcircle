'use client'

import Link from 'next/link'
import { useParams } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Header } from '@/components/header'
import { Footer } from '@/components/footer'
import { Calendar, MapPin, Users, Share2, Heart, Clock } from 'lucide-react'
import { useState } from 'react'

export default function EventDetailPage() {
  const params = useParams()
  const eventId = params.id

  const [isRsvped, setIsRsvped] = useState(false)
  const [isLiked, setIsLiked] = useState(false)

  // TODO: Fetch event details from Supabase
  const event = {
    id: eventId,
    title: 'AI & Machine Learning Bootcamp',
    description: 'Join us for an intensive bootcamp on AI and Machine Learning. Learn from industry experts and build real-world projects.',
    fullDescription: `This comprehensive bootcamp covers:
    - Introduction to AI and ML concepts
    - Python programming for ML
    - Supervised and Unsupervised Learning
    - Deep Learning and Neural Networks
    - Real-world project implementation
    - Hands-on workshops
    - Networking opportunities`,
    date: 'Apr 20, 2024',
    time: '10:00 AM - 2:00 PM',
    location: 'San Francisco, CA',
    attendees: 245,
    capacity: 300,
    category: 'Workshop',
    image: '🤖',
    organizer: {
      name: 'Tech Community',
      members: 1245,
    },
    price: 'Free',
    tags: ['AI', 'ML', 'Python', 'Workshop'],
  }

  return (
    <>
      <Header />
      <main className="min-h-screen bg-muted/30 py-12 px-6">
        <div className="max-w-4xl mx-auto">
          {/* Event Header */}
          <Card className="mb-8">
            <CardContent className="pt-8">
              <div className="flex items-start justify-between mb-6">
                <div className="flex items-start gap-6">
                  <div className="text-7xl">{event.image}</div>
                  <div>
                    <Badge variant="secondary" className="mb-3">
                      {event.category}
                    </Badge>
                    <h1 className="font-serif text-4xl font-bold text-foreground">
                      {event.title}
                    </h1>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setIsLiked(!isLiked)}
                  >
                    <Heart size={20} fill={isLiked ? 'currentColor' : 'none'} />
                  </Button>
                  <Button variant="ghost" size="sm">
                    <Share2 size={20} />
                  </Button>
                </div>
              </div>

              {/* Event Info */}
              <div className="grid md:grid-cols-3 gap-6 py-6 border-y border-border">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Date & Time</p>
                  <div className="flex items-center gap-2">
                    <Calendar size={18} className="text-primary" />
                    <div>
                      <p className="font-medium text-foreground">{event.date}</p>
                      <p className="text-sm text-muted-foreground">{event.time}</p>
                    </div>
                  </div>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Location</p>
                  <div className="flex items-center gap-2">
                    <MapPin size={18} className="text-primary" />
                    <p className="font-medium text-foreground">{event.location}</p>
                  </div>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Attendees</p>
                  <div className="flex items-center gap-2">
                    <Users size={18} className="text-primary" />
                    <p className="font-medium text-foreground">
                      {event.attendees} / {event.capacity}
                    </p>
                  </div>
                </div>
              </div>

              {/* Description */}
              <div className="py-6">
                <h2 className="font-serif text-xl font-bold text-foreground mb-3">About</h2>
                <p className="text-foreground mb-4">{event.description}</p>
                <div className="bg-muted/50 p-4 rounded-lg">
                  <h3 className="font-medium text-foreground mb-2">What you&apos;ll learn:</h3>
                  <ul className="text-sm text-foreground space-y-1">
                    {event.fullDescription.split('\n').filter(line => line.startsWith('-')).map((line, i) => (
                      <li key={i}>• {line.replace('- ', '')}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Tags */}
              <div className="flex flex-wrap gap-2 mb-6">
                {event.tags.map((tag) => (
                  <Badge key={tag} variant="outline">
                    {tag}
                  </Badge>
                ))}
              </div>

              {/* RSVP Button */}
              <Button
                size="lg"
                className="w-full mb-4"
                onClick={() => setIsRsvped(!isRsvped)}
              >
                {isRsvped ? '✓ You\'re Attending' : 'RSVP Now'}
              </Button>
            </CardContent>
          </Card>

          {/* Organizer Info */}
          <Card>
            <CardHeader>
              <CardTitle>Organizer</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-foreground">{event.organizer.name}</p>
                  <p className="text-sm text-muted-foreground">{event.organizer.members} members</p>
                </div>
                <Button variant="outline">Follow</Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
      <Footer />
    </>
  )
}
