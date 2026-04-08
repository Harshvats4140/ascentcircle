'use client'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Header } from '@/components/header'
import { Footer } from '@/components/footer'
import { ChevronDown } from 'lucide-react'
import { useState } from 'react'

export default function FAQPage() {
  const [openIndex, setOpenIndex] = useState(0)

  const faqs = [
    {
      category: 'Getting Started',
      questions: [
        {
          q: 'How do I create an account?',
          a: 'Simply click the "Sign Up" button and fill out the registration form with your email and password. Verify your email and you&apos;re ready to go!',
        },
        {
          q: 'Is Ascent Circle free to join?',
          a: 'Yes! Ascent Circle is completely free to join and participate in. All our features and resources are available at no cost.',
        },
        {
          q: 'How do I complete my profile?',
          a: 'After signing up, you&apos;ll be directed to the profile completion page. Add your bio, location, skills, and interests to help the community know you better.',
        },
      ],
    },
    {
      category: 'Events',
      questions: [
        {
          q: 'How do I RSVP for an event?',
          a: 'Visit the Events page, find the event you&apos;re interested in, and click the "RSVP Now" button. You&apos;ll receive confirmation and event details via email.',
        },
        {
          q: 'Can I organize my own event?',
          a: 'Yes! Once you reach a certain member level, you can create and organize your own events. Contact our team if you&apos;d like to organize an event.',
        },
        {
          q: 'Are events virtual or in-person?',
          a: 'We offer both virtual and in-person events. You can filter events by type to find the ones that suit you best.',
        },
      ],
    },
    {
      category: 'Projects',
      questions: [
        {
          q: 'How do I start a new project?',
          a: 'Go to the Projects section and click "New Project". Fill in your project details, add team members, and set up your collaboration space.',
        },
        {
          q: 'Can I join existing projects?',
          a: 'Absolutely! Browse the Projects page and find projects you&apos;re interested in. Click "Join" and wait for the project lead&apos;s approval.',
        },
        {
          q: 'How do I invite team members?',
          a: 'In your project settings, there&apos;s an "Invite Members" option. You can invite by email or search for existing community members.',
        },
      ],
    },
    {
      category: 'Community & Forum',
      questions: [
        {
          q: 'How do I ask a question in the forum?',
          a: 'Go to the Forum section and click "New Discussion". Choose the appropriate category, write your question, and hit post!',
        },
        {
          q: 'How are community points earned?',
          a: 'You earn points by participating in events, contributing to projects, posting in the forum, and helping other community members.',
        },
        {
          q: 'What are achievements and badges?',
          a: 'Achievements are special badges you can earn by reaching milestones like organizing events, leading projects, or answering forum questions.',
        },
      ],
    },
  ]

  return (
    <>
      <Header />
      <main className="min-h-screen bg-muted/30 py-12 px-6">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="text-center mb-12">
            <h1 className="font-serif text-4xl font-bold text-foreground mb-2">
              Frequently Asked Questions
            </h1>
            <p className="text-muted-foreground">
              Find answers to common questions about Ascent Circle
            </p>
          </div>

          {/* FAQ Categories */}
          <div className="space-y-6">
            {faqs.map((category, categoryIndex) => (
              <div key={category.category}>
                <h2 className="font-serif text-2xl font-bold text-foreground mb-4">
                  {category.category}
                </h2>
                <div className="space-y-3">
                  {category.questions.map((item, qIndex) => (
                    <Card
                      key={qIndex}
                      className="cursor-pointer hover:shadow-md transition-smooth"
                      onClick={() => setOpenIndex(openIndex === `${categoryIndex}-${qIndex}` ? null : `${categoryIndex}-${qIndex}`)}
                    >
                      <CardContent className="pt-6">
                        <div className="flex items-center justify-between gap-4">
                          <h3 className="font-medium text-foreground text-sm sm:text-base">
                            {item.q}
                          </h3>
                          <ChevronDown
                            size={20}
                            className={`text-primary flex-shrink-0 transition-transform ${
                              openIndex === `${categoryIndex}-${qIndex}` ? 'rotate-180' : ''
                            }`}
                          />
                        </div>
                        {openIndex === `${categoryIndex}-${qIndex}` && (
                          <p className="text-sm text-muted-foreground mt-4">
                            {item.a}
                          </p>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Still Need Help */}
          <Card className="mt-12 bg-primary text-primary-foreground">
            <CardContent className="pt-8 text-center">
              <h3 className="font-serif text-2xl font-bold mb-3">Still have questions?</h3>
              <p className="mb-6 opacity-90">
                Can&apos;t find the answer you&apos;re looking for? Please contact our support team.
              </p>
              <Button variant="secondary">
                Contact Support
              </Button>
            </CardContent>
          </Card>
        </div>
      </main>
      <Footer />
    </>
  )
}
