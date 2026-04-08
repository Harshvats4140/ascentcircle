'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Header } from '@/components/header'
import { Footer } from '@/components/footer'
import { Plus, BookOpen, Users, Trophy, Calendar } from 'lucide-react'

export default function CompletProfilePage() {
  const [formData, setFormData] = useState({
    bio: '',
    location: '',
    skills: '',
    organization: '',
    avatar: '',
  })

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    // TODO: Save profile to Supabase
    console.log('Profile data:', formData)
  }

  return (
    <>
      <Header />
      <main className="min-h-screen bg-muted/30 py-12 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="grid md:grid-cols-3 gap-8">
            {/* Profile Form */}
            <div className="md:col-span-2">
              <Card>
                <CardHeader>
                  <CardTitle>Complete Your Profile</CardTitle>
                  <CardDescription>Add details to help the community know you better</CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                      <label className="text-sm font-medium text-foreground block mb-2">
                        Bio
                      </label>
                      <textarea
                        name="bio"
                        placeholder="Tell us about yourself"
                        value={formData.bio}
                        onChange={handleChange}
                        className="w-full px-4 py-2.5 border border-border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary"
                        rows={4}
                      />
                    </div>
                    <div className="grid md:grid-cols-2 gap-4">
                      <div>
                        <label className="text-sm font-medium text-foreground block mb-2">
                          Location
                        </label>
                        <Input
                          type="text"
                          name="location"
                          placeholder="City, Country"
                          value={formData.location}
                          onChange={handleChange}
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium text-foreground block mb-2">
                          Organization
                        </label>
                        <Input
                          type="text"
                          name="organization"
                          placeholder="Your company/school"
                          value={formData.organization}
                          onChange={handleChange}
                        />
                      </div>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-foreground block mb-2">
                        Skills (comma-separated)
                      </label>
                      <Input
                        type="text"
                        name="skills"
                        placeholder="React, Python, Design, etc."
                        value={formData.skills}
                        onChange={handleChange}
                      />
                    </div>
                    <Button type="submit" className="w-full">
                      Save Profile
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </div>

            {/* Profile Preview */}
            <div>
              <Card>
                <CardContent className="pt-6 text-center">
                  <div className="w-20 h-20 bg-primary rounded-full mx-auto mb-4 flex items-center justify-center">
                    <Users size={40} className="text-primary-foreground" />
                  </div>
                  <h3 className="font-serif text-lg font-bold text-foreground mb-2">
                    Your Name
                  </h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    {formData.location || 'Location not set'}
                  </p>
                  <Button variant="outline" className="w-full" asChild>
                    <Link href="/dashboard">Go to Dashboard</Link>
                  </Button>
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
