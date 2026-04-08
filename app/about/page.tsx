'use client'

import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Header } from '@/components/header'
import { Footer } from '@/components/footer'
import { Heart, Users, Target, Zap } from 'lucide-react'

export default function AboutPage() {
  return (
    <>
      <Header />
      <main className="min-h-screen bg-muted/30 py-12 px-6">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="text-center mb-12">
            <h1 className="font-serif text-4xl font-bold text-foreground mb-2">
              About Ascent Circle
            </h1>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Building the future of collaborative learning and innovation
            </p>
          </div>

          {/* Mission */}
          <Card className="mb-8">
            <CardContent className="pt-8">
              <div className="flex gap-6 items-start">
                <Heart size={40} className="text-primary flex-shrink-0 mt-1" />
                <div>
                  <h2 className="font-serif text-2xl font-bold text-foreground mb-3">
                    Our Mission
                  </h2>
                  <p className="text-foreground leading-relaxed">
                    Ascent Circle exists to empower young professionals and students by providing a collaborative platform where they can connect, learn, and grow together. We believe that innovation happens when diverse minds come together to solve real-world problems.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Values */}
          <div className="mb-12">
            <h2 className="font-serif text-2xl font-bold text-foreground mb-6">Our Values</h2>
            <div className="grid md:grid-cols-2 gap-4">
              {[
                {
                  icon: <Users size={32} />,
                  title: 'Community First',
                  description: 'We believe in the power of community and the value of collaboration.',
                },
                {
                  icon: <Target size={32} />,
                  title: 'Innovation & Growth',
                  description: 'We encourage continuous learning and pushing boundaries.',
                },
                {
                  icon: <Zap size={32} />,
                  title: 'Excellence',
                  description: 'We strive for excellence in everything we do and offer.',
                },
                {
                  icon: <Heart size={32} />,
                  title: 'Inclusivity',
                  description: 'We welcome people from all backgrounds and experience levels.',
                },
              ].map((value, i) => (
                <Card key={i}>
                  <CardContent className="pt-6">
                    <div className="text-primary mb-3">{value.icon}</div>
                    <h3 className="font-serif text-lg font-bold text-foreground mb-2">
                      {value.title}
                    </h3>
                    <p className="text-sm text-muted-foreground">{value.description}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          {/* Timeline */}
          <div className="mb-12">
            <h2 className="font-serif text-2xl font-bold text-foreground mb-6">Our Journey</h2>
            <div className="space-y-4">
              {[
                { year: '2023', title: 'Founded', description: 'Ascent Circle was founded with a vision to connect tech enthusiasts.' },
                { year: '2024 Q1', title: 'Launch', description: 'Official public launch with 500+ founding members.' },
                { year: '2024 Q2', title: 'Growth', description: 'Expanded to 2,500+ active members and hosted 20+ events.' },
                { year: '2024 Q3', title: 'Future', description: 'Planning to expand globally and introduce new features.' },
              ].map((milestone, i) => (
                <div key={i} className="flex gap-4">
                  <div className="flex-shrink-0">
                    <div className="flex items-center justify-center h-12 w-12 rounded-lg bg-primary text-primary-foreground font-bold">
                      {milestone.year.split('')[0]}
                    </div>
                  </div>
                  <div>
                    <p className="font-medium text-foreground">{milestone.year} - {milestone.title}</p>
                    <p className="text-sm text-muted-foreground">{milestone.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Team */}
          <div className="mb-12">
            <h2 className="font-serif text-2xl font-bold text-foreground mb-6">Leadership Team</h2>
            <div className="grid md:grid-cols-3 gap-4">
              {[
                { name: 'Sarah Chen', role: 'Founder & CEO', bio: 'Tech visionary with 10+ years experience' },
                { name: 'Mike Johnson', role: 'CTO', bio: 'Leading platform development and innovation' },
                { name: 'Lisa Wong', role: 'Community Lead', bio: 'Building and nurturing our vibrant community' },
              ].map((member, i) => (
                <Card key={i} className="text-center">
                  <CardContent className="pt-6">
                    <div className="w-16 h-16 bg-primary rounded-full flex items-center justify-center mx-auto mb-4 text-sm font-bold text-primary-foreground">
                      {member.name.split(' ').map(n => n[0]).join('')}
                    </div>
                    <h3 className="font-serif text-lg font-bold text-foreground">{member.name}</h3>
                    <p className="text-sm text-primary mb-2">{member.role}</p>
                    <p className="text-xs text-muted-foreground">{member.bio}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          {/* CTA */}
          <div className="bg-primary text-primary-foreground rounded-lg p-8 text-center">
            <h3 className="font-serif text-2xl font-bold mb-3">Join Our Community</h3>
            <p className="mb-6 opacity-90">
              Be part of something special. Join thousands of professionals on their journey to success.
            </p>
            <Button variant="secondary" size="lg" asChild>
              <Link href="/signup">Get Started Today</Link>
            </Button>
          </div>
        </div>
      </main>
      <Footer />
    </>
  )
}
