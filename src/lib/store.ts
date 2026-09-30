// One client-side store for the whole prototype, persisted to localStorage so actions carry
// across features (and across browser tabs, e.g. phone and console side by side).

import { toast } from 'sonner'
import { create } from 'zustand'
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware'
import {
  confirmReport,
  dismissReport,
  dispatchAlert,
  markAlertRead,
  markNotificationRead,
  submitReport,
  type DismissReason,
  type DispatchAlertInput,
  type DispatchResult,
  type SubmitReportInput,
  type SubmitReportOutcome,
} from './logic'
import { createSeed, SIGNED_IN_OFFICER_ID } from './seed'
import type { AssignmentStatus, DB, Priority } from './types'

const STORAGE_KEY = 'verisafe-demo'

interface Actions {
  submitReport: (input: SubmitReportInput) => SubmitReportOutcome
  confirmReport: (report_id: number, priority: Priority, officer_ids: number[]) => void
  dismissReport: (report_id: number, reason: DismissReason, note: string) => void
  setAssignmentStatus: (assignment_id: number, status: AssignmentStatus) => void
  dispatchAlert: (input: DispatchAlertInput) => DispatchResult
  markAlertRead: (alert_id: number, user_id: number) => void
  markNotificationRead: (notification_id: number) => void
  resetDemo: () => void
}

export type Store = DB & Actions

// localStorage can run out of space (photos are stored as data URLs). Tell the presenter
// instead of failing silently.
const safeLocalStorage: StateStorage = {
  getItem: (name) => localStorage.getItem(name),
  setItem: (name, value) => {
    try {
      localStorage.setItem(name, value)
    } catch {
      toast.error('Browser storage is full. Reset demo data to free space.')
    }
  },
  removeItem: (name) => localStorage.removeItem(name),
}

export const useStore = create<Store>()(
  persist(
    (set, get) => ({
      ...createSeed(),

      submitReport: (input) => {
        const outcome = submitReport(get(), input)
        if (outcome.ok) set(outcome.db)
        return outcome
      },

      confirmReport: (report_id, priority, officer_ids) =>
        set((s) => confirmReport(s, report_id, priority, officer_ids, SIGNED_IN_OFFICER_ID)),

      dismissReport: (report_id, reason, note) =>
        set((s) => dismissReport(s, report_id, reason, note, SIGNED_IN_OFFICER_ID)),

      setAssignmentStatus: (assignment_id, status) =>
        set((s) => ({
          assignments: s.assignments.map((a) =>
            a.assignment_id === assignment_id ? { ...a, status } : a,
          ),
        })),

      dispatchAlert: (input) => {
        const { db, result } = dispatchAlert(get(), input, SIGNED_IN_OFFICER_ID)
        set(db)
        return result
      },

      markAlertRead: (alert_id, user_id) => set((s) => markAlertRead(s, alert_id, user_id)),

      markNotificationRead: (notification_id) =>
        set((s) => markNotificationRead(s, notification_id)),

      resetDemo: () => set(createSeed()),
    }),
    {
      name: STORAGE_KEY,
      version: 1,
      storage: createJSONStorage(() => safeLocalStorage),
    },
  ),
)

// Keep other open tabs in sync: when one tab writes, the others reload from storage.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key === STORAGE_KEY) void useStore.persist.rehydrate()
  })
}

// Small lookup helpers used by several screens.
export const findUser = (s: DB, id: number) => s.users.find((u) => u.user_id === id)
export const findCategory = (s: DB, id: number) => s.categories.find((c) => c.category_id === id)
export const findReport = (s: DB, id: number) => s.reports.find((r) => r.report_id === id)
export const latestReview = (s: DB, report_id: number) =>
  s.reviews.filter((r) => r.report_id === report_id).at(-1)
