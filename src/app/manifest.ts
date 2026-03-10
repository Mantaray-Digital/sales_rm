import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'SalesRM - CRM for Sales Teams',
    short_name: 'SalesRM',
    description: 'Visual pipeline management, client health tracking, and sales analytics',
    start_url: '/',
    id: '/',
    display: 'standalone',
    background_color: '#09090b',
    theme_color: '#f97316',
    orientation: 'any',
    categories: ['business', 'productivity'],
    icons: [
      {
        src: '/icons/icon-192x192.png',
        sizes: '192x192',
        type: 'image/png',
      },
      {
        src: '/icons/icon-512x512.png',
        sizes: '512x512',
        type: 'image/png',
      },
      {
        src: '/icons/icon-maskable-192x192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'maskable',
      },
      {
        src: '/icons/icon-maskable-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
      {
        src: '/icons/icon-192.svg',
        sizes: 'any',
        type: 'image/svg+xml',
      },
    ],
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
