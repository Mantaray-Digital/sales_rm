import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'SalesRM - CRM for Sales Teams',
    short_name: 'SalesRM',
    description: 'Visual pipeline management, client health tracking, and sales analytics',
    start_url: '/',
    display: 'standalone',
    background_color: '#09090b',
    theme_color: '#f97316',
    orientation: 'any',
    categories: ['business', 'productivity'],
    icons: [
      {
        src: '/icons/icon-192.svg',
        sizes: '192x192',
        type: 'image/svg+xml',
      },
      {
        src: '/icons/icon-512.svg',
        sizes: '512x512',
        type: 'image/svg+xml',
      },
      {
        src: '/icons/icon-maskable.svg',
        sizes: '512x512',
        type: 'image/svg+xml',
        purpose: 'maskable',
      },
    ],
    screenshots: [],
    shortcuts: [
      {
        name: 'Pipeline',
        short_name: 'Pipeline',
        url: '/pipeline',
        description: 'View your sales pipeline',
      },
      {
        name: 'Contacts',
        short_name: 'Contacts',
        url: '/contacts',
        description: 'Manage contacts and accounts',
      },
      {
        name: 'Tasks',
        short_name: 'Tasks',
        url: '/tasks',
        description: 'View your tasks',
      },
    ],
  }
}
