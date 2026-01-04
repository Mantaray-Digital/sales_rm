# Application Shell

## Overview

SalesRM uses a modern floating sidebar design that combines accessibility with distinctive visual style. The sidebar features live activity indicators, a prominent command palette, and collapsible functionality to maximize content space while maintaining easy navigation.

## Components Provided

- `AppShell.tsx` — Main layout wrapper component
- `MainNav.tsx` — Navigation component with command palette integration
- `UserMenu.tsx` — User menu with avatar and role badge
- `index.ts` — Component exports

## Design Intent

**Floating Sidebar:**
- 16px margin from left and top/bottom edges on desktop
- Rounded corners (12px border radius)
- Subtle shadow for depth separation
- Adapts background to light/dark mode
- Content area uses full remaining width

**Collapsible Functionality:**
- Expands to 240px (default) showing icons + labels + badges
- Collapses to 72px showing icons + badges only
- Toggle button near logo
- Smooth 200ms animation
- User preference persists in localStorage

**Command Palette:**
- Prominent search input at top of sidebar
- Shows ⌘K shortcut hint
- Opens full-screen search overlay
- Visible in both expanded/collapsed states

**Activity Indicators:**
- Live badge counts on navigation items
- Orange for urgent, amber for attention needed
- Positioned top-right of nav item
- Visible in collapsed mode

## Integration Notes

**Props Expected:**

```typescript
interface AppShellProps {
  children: React.ReactNode
  user: {
    name: string
    email: string
    avatar?: string
    role: 'Admin' | 'Manager' | 'Rep'
  }
  badges: {
    contacts: number
    hotDeals: number
    overdueTasks: number
    atRiskClients: number
  }
  onSearch: (query: string) => void
  onLogout: () => void
  onNavigate: (path: string) => void
}
```

**Responsive Behavior:**
- Desktop (1024px+): Floating sidebar, collapsible
- Tablet (768-1023px): Full-height sidebar, collapsible
- Mobile (<768px): Hidden by default, hamburger menu reveals full-screen overlay

## Visual Reference

The shell uses:
- Orange (primary) for active nav items and key actions
- Amber (secondary) for hover states and badges
- Zinc (neutral) for backgrounds, borders, and text
- Space Grotesk font throughout
- Lucide React icons
- Full light/dark mode support
