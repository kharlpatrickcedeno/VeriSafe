// Owner: Common
import account from '@/features/account'
import alerts from '@/features/alerts'
import reporting from '@/features/reporting'
import review from '@/features/review'

// Each feature's index.js exports { id, name, owner, routes, phoneTabs, consoleNav, phoneBanner? }:
//   routes:     [{ path, element, surface: 'app' | 'console' | 'public', label? }]  absolute paths; labeled ones are listed on the index page when accounts are off
//   phoneTabs:  [{ to, label, icon, order, badge? }]  badge is a component shown next to the label
//   consoleNav: [{ to, label, icon, order }]
//   phoneBanner: a component shown at the top of the phone frame
const ALL_FEATURES = [reporting, review, alerts, account]

/** VITE_FEATURES=review,alerts limits the build to those features. Empty or missing means all. */
export function isEnabled(id) {
  const selected = (import.meta.env.VITE_FEATURES ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
  return selected.length === 0 || selected.includes(id)
}

const byOrder = (a, b) => a.order - b.order

export const features = ALL_FEATURES.filter((f) => isEnabled(f.id))
export const phoneTabs = features.flatMap((f) => f.phoneTabs).sort(byOrder)
export const consoleNav = features.flatMap((f) => f.consoleNav).sort(byOrder)
export const phoneBanners = features.flatMap((f) => (f.phoneBanner ? [f.phoneBanner] : []))

export const routesFor = (surface) =>
  features.flatMap((f) => f.routes.filter((r) => r.surface === surface))
