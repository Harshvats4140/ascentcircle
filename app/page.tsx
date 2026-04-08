'use client'

import Link from 'next/link'
import { ArrowRight, Zap, Users, Target, Code } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Header } from '@/components/header'
import { Footer } from '@/components/footer'

export default function LandingPage() {
  return (
    <>
      <Header />
      <main className="min-h-screen">
        {/* Hero Section */}
        <section className="bg-gradient-to-br from-background to-muted py-20 px-6">
          <div className="max-w-6xl mx-auto">
            <div className="grid md:grid-cols-2 gap-12 items-center">
              <div>
                <h1 className="font-serif text-4xl md:text-5xl font-bold text-foreground mb-6 text-balance">
                  Where deep tech meets a human mindset.
                </h1>
                <p className="text-lg text-muted-foreground mb-8 leading-relaxed">
                  Join the Ascent Circle community and collaborate with like-minded professionals. Explore events, work on projects, and grow together.
                </p>
                <div className="flex flex-col sm:flex-row gap-4">
                  <Button size="lg" asChild>
                    <Link href="/signup">Get Started <ArrowRight className="ml-2" size={20} /></Link>
                  </Button>
                  <Button variant="outline" size="lg" asChild>
                    <Link href="#features">Learn More</Link>
                  </Button>
                </div>
              </div>
              <div className="bg-accent/20 rounded-lg aspect-video flex items-center justify-center">
                <div className="text-center">
                  <Code size={64} className="text-primary mx-auto mb-4" />
                  <p className="text-muted-foreground">Community Image</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section id="features" className="py-20 px-6 bg-background">
          <div className="max-w-6xl mx-auto">
            <h2 className="font-serif text-3xl md:text-4xl font-bold text-center mb-4 text-foreground">
              Why Join Ascent Circle?
            </h2>
            <p className="text-center text-muted-foreground mb-12 max-w-2xl mx-auto">
              Connect with professionals, collaborate on projects, and accelerate your growth in the tech ecosystem.
            </p>
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                {
                  icon: <Zap size={32} />,
                  title: 'Lightning-Fast Collaboration',
                  description: 'Real-time project updates and seamless team coordination'
                },
                {
                  icon: <Users size={32} />,
                  title: 'Vibrant Community',
                  description: 'Connect with 1000+ professionals and students'
                },
                {
                  icon: <Target size={32} />,
                  title: 'Exclusive Events',
                  description: 'Workshops, hackathons, and networking opportunities'
                },
                {
                  icon: <Code size={32} />,
                  title: 'Showcase Your Work',
                  description: 'Build your portfolio and get recognized'
                }
              ].map((feature, i) => (
                <Card key={i} className="text-center hover:shadow-md transition-smooth">
                  <CardContent className="pt-6">
                    <div className="text-primary mb-4 flex justify-center">{feature.icon}</div>
                    <h3 className="font-serif text-lg font-bold mb-2 text-foreground">{feature.title}</h3>
                    <p className="text-sm text-muted-foreground">{feature.description}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-20 px-6 bg-primary text-primary-foreground">
          <div className="max-w-2xl mx-auto text-center">
            <h2 className="font-serif text-3xl md:text-4xl font-bold mb-6">
              Ready to Ascend?
            </h2>
            <p className="text-lg mb-8 opacity-90">
              Join our community today and start your journey towards innovation and collaboration.
            </p>
            <Button variant="secondary" size="lg" asChild>
              <Link href="/signup">Create Your Account</Link>
            </Button>
          </div>
        </section>
      </main>
      <Footer />
    </>
  )
}
