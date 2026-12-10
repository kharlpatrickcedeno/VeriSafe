// Owner: Common
import { createBrowserRouter, RouterProvider } from 'react-router'
import { Toaster } from '@/components/ui/sonner'
import { ConsoleLayout } from '@/core/components/ConsoleLayout'
import { FrameHome } from '@/core/components/FrameHome'
import { NotFound } from '@/core/components/NotFound'
import { PhoneFrame } from '@/core/components/PhoneFrame'
import { RequireSurface } from '@/core/components/RequireSurface'
import { consoleNav, phoneTabs, routesFor } from '@/core/features'
import { IndexPage } from './IndexPage'

// Every screen comes from a feature module (src/features/*/index.js). Nothing is hardcoded here.
const toRoutes = (surface) =>
  routesFor(surface).map(({ path, element }) => ({ path, element }))

const router = createBrowserRouter([
  { path: '/', element: <IndexPage /> },
  {
    path: '/app',
    element: <RequireSurface surface="app"><PhoneFrame /></RequireSurface>,
    children: [
      { index: true, element: <FrameHome firstPath={phoneTabs[0]?.to} /> },
      ...toRoutes('app'),
      { path: '*', element: <NotFound /> },
    ],
  },
  {
    path: '/console',
    element: <RequireSurface surface="console"><ConsoleLayout /></RequireSurface>,
    children: [
      { index: true, element: <FrameHome firstPath={consoleNav[0]?.to} /> },
      ...toRoutes('console'),
      { path: '*', element: <NotFound /> },
    ],
  },
  ...toRoutes('public'),
  { path: '*', element: <NotFound /> },
])

export default function App() {
  return (
    <>
      <RouterProvider router={router} />
      <Toaster position="top-center" />
    </>
  )
}
