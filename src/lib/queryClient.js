import { QueryClient } from "@tanstack/react-query"

/**
 * The single React Query cache for the app.
 *
 * It lives here rather than inside index.js so non-component code can reach
 * it — specifically the queue thunks, which need to read album data from the
 * same cache the album page fills instead of issuing a second request.
 */
export const queryClient = new QueryClient({
   defaultOptions: {
      queries: {
         refetchOnWindowFocus: false,
         refetchOnReconnect: false,
         staleTime: 5 * 60 * 1000,
         cacheTime: 30 * 60 * 1000,
         /**
          * Retry transient failures at most once. Skip 4xx (invalid/rate-limited)
          * and 503 (backend circuit breaker already open) so an outage never
          * turns into a 4x client retry storm.
          */
         retry: (failureCount, error) => {
            const status = error?.response?.status
            if ((status >= 400 && status < 500) || status === 503) return false
            return failureCount < 1
         },
      },
   },
})
