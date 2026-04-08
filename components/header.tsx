import Link from 'next/link'
import { Menu, X } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export function Header() {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background">
      <nav className="flex items-center justify-between px-6 py-4">
        <Link href="/" className="font-serif text-2xl font-bold text-primary">
          Ascent Circle
        </Link>

        <button
          className="md:hidden"
          onClick={() => setIsOpen(!isOpen)}
          aria-label="Toggle menu"
        >
          {isOpen ? <X size={24} /> : <Menu size={24} />}
        </button>

        <div className={cn(
          'absolute top-full left-0 right-0 md:static md:flex gap-8 items-center',
          'md:space-y-0 space-y-4 md:p-0 p-6',
          isOpen ? 'flex flex-col bg-background border-b border-border' : 'hidden md:flex'
        )}>
          <Link href="/events" className="font-medium text-foreground hover:text-primary transition-smooth">
            Events
          </Link>
          <Link href="/projects" className="font-medium text-foreground hover:text-primary transition-smooth">
            Projects
          </Link>
          <Link href="/forum" className="font-medium text-foreground hover:text-primary transition-smooth">
            Forum
          </Link>
          <Link href="/dashboard" className="font-medium text-foreground hover:text-primary transition-smooth">
            Dashboard
          </Link>
          <div className="flex gap-2 md:gap-4">
            <Button variant="outline" size="sm">
              <Link href="/login">Login</Link>
            </Button>
            <Button size="sm">
              <Link href="/signup">Sign Up</Link>
            </Button>
          </div>
        </div>
      </nav>
    </header>
  )
}
