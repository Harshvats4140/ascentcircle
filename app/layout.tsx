import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Ascent Circle - EduBridge Community Platform',
  description: 'Connect, collaborate, and grow with the EduBridge community. Explore events, projects, and opportunities.',
  icons: {
    icon: '/favicon.ico',
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>
        {children}
      </body>
    </html>
  )
}
