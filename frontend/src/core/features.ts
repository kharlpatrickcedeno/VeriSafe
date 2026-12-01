// Owner: Common
import type { LucideIcon } from 'lucide-react'
import type { ComponentType, ReactNode } from 'react'
import account from '@/features/account'
import alerts from '@/features/alerts'
import reporting from '@/features/reporting'
import review from '@/features/review'

export type FeatureId = 'reporting' | 'review' | 'alerts' | 'account'

export type FeatureModule = {
  id: FeatureId
  name: string
  owner: string
  /** Absolute paths, e.g. '/app/report'. Routes with a label are listed on the index page. */
  routes: { path: string; element: ReactNode; surface: 'app' | 'console' | 'public'; label?: string }[]
  phoneTabs: { to: string; label: string; icon: LucideIcon; order: number; badge?: ComponentType }[]
  consoleNav: { to: string; label: string; icon: LucideIcon; order: number }[]
  phoneBanner?: ComponentType
}

const ALL_FEATURES: FeatureModule[] = [reporting, review, alerts, account]

/** VITE_FEATURES=review,alerts limits the build to those features. Empty or missing means all. */
export function isEnabled(id: FeatureId): boolean {
  const selected = (import.meta.env.VITE_FEATURES ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
  return selected.length === 0 || selected.includes(id)
}

const byOrder = (a: { order: number }, b: { order: number }) => a.order - b.order

export const features = ALL_FEATURES.filter((f) => isEnabled(f.id))
export const phoneTabs = features.flatMap((f) => f.phoneTabs).sort(byOrder)
export const consoleNav = features.flatMap((f) => f.consoleNav).sort(byOrder)
export const phoneBanners = features.flatMap((f) => (f.phoneBanner ? [f.phoneBanner] : []))

export const routesFor = (surface: 'app' | 'console' | 'public') =>
  features.flatMap((f) => f.routes.filter((r) => r.surface === surface))
