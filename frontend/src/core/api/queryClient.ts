// Owner: Common
import { QueryClient } from '@tanstack/react-query'
import { ApiRequestError } from './client'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // 4xx errors won't fix themselves; retry only network and server errors.
      retry: (failureCount, error) =>
        !(error instanceof ApiRequestError && error.status >= 400 && error.status < 500) && failureCount < 2,
    },
  },
})
