export function Footer() {
  return (
    <footer className="bg-primary text-primary-foreground mt-16">
      <div className="max-w-6xl mx-auto px-6 py-12">
        <div className="grid md:grid-cols-4 grid-cols-1 gap-8 pb-8 border-b border-secondary">
          <div>
            <h3 className="font-serif text-lg font-bold mb-4">Ascent Circle</h3>
            <p className="text-sm opacity-90">Building the future of collaborative learning.</p>
          </div>
          <div>
            <h4 className="font-medium mb-4">Quick Links</h4>
            <ul className="space-y-2 text-sm">
              <li><a href="/events" className="hover:opacity-80 transition-smooth">Events</a></li>
              <li><a href="/projects" className="hover:opacity-80 transition-smooth">Projects</a></li>
              <li><a href="/forum" className="hover:opacity-80 transition-smooth">Forum</a></li>
            </ul>
          </div>
          <div>
            <h4 className="font-medium mb-4">Community</h4>
            <ul className="space-y-2 text-sm">
              <li><a href="/wall-of-fame" className="hover:opacity-80 transition-smooth">Wall of Fame</a></li>
              <li><a href="/team" className="hover:opacity-80 transition-smooth">Our Team</a></li>
              <li><a href="/about" className="hover:opacity-80 transition-smooth">About</a></li>
            </ul>
          </div>
          <div>
            <h4 className="font-medium mb-4">Legal</h4>
            <ul className="space-y-2 text-sm">
              <li><a href="/privacy" className="hover:opacity-80 transition-smooth">Privacy</a></li>
              <li><a href="/terms" className="hover:opacity-80 transition-smooth">Terms</a></li>
              <li><a href="/contact" className="hover:opacity-80 transition-smooth">Contact</a></li>
            </ul>
          </div>
        </div>
        <div className="pt-8 text-center text-sm">
          <p>&copy; 2024 Ascent Circle. All rights reserved. Powered by EduBridge.</p>
        </div>
      </div>
    </footer>
  )
}
