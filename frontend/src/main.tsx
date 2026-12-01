import { QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { queryClient } from '@/core/api/queryClient'
import { SessionProvider } from '@/core/session/SessionProvider'
import App from './App.tsx'
import './index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* TanStack Query handles loading and error states, caching and refetching for API calls,
        so screens use useQuery/useMutation instead of writing useEffect + fetch. */}
    <QueryClientProvider client={queryClient}>
      <SessionProvider>
        <App />
      </SessionProvider>
    </QueryClientProvider>
  </StrictMode>,
)
