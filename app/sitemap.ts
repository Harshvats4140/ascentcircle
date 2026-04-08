// app/sitemap.ts
import { MetadataRoute } from 'next'

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: 'https://ascentcircle.com',
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 1,
    },
    {
      url: 'https://ascentcircle.com/events',
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: 'https://ascentcircle.com/projects',
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: 'https://ascentcircle.com/forum',
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.8,
    },
    {
      url: 'https://ascentcircle.com/community',
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.7,
    },
    {
      url: 'https://ascentcircle.com/wall-of-fame',
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.7,
    },
    {
      url: 'https://ascentcircle.com/about',
      lastModified: new Date(),
      priority: 0.6,
    },
    {
      url: 'https://ascentcircle.com/contact',
      lastModified: new Date(),
      priority: 0.6,
    },
    {
      url: 'https://ascentcircle.com/faq',
      lastModified: new Date(),
      priority: 0.5,
    },
  ]
}
