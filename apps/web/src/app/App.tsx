import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import * as Tooltip from '@radix-ui/react-tooltip';
import { ToastProvider } from '../components/ui/feedback.tsx';
import { ApiError } from '../lib/api.ts';
import { RequireAuth, PublicOnly } from './guards.tsx';
import { Shell } from './Shell.tsx';
import { SignIn, SignUp } from '../features/auth/AuthPages.tsx';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 15_000, refetchOnWindowFocus: false,
      retry: (n, e) => !(e instanceof ApiError && e.status < 500) && n < 1,
    },
  },
});

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <MotionConfig reducedMotion="user">
      <Tooltip.Provider delayDuration={300} skipDelayDuration={400}>
        <ToastProvider>
          <BrowserRouter>
            <Routes>
              <Route element={<PublicOnly />}>
                <Route path="/sign-in" element={<SignIn />} />
                <Route path="/sign-up" element={<SignUp />} />
              </Route>
              <Route element={<RequireAuth />}>
                <Route path="/*" element={<Shell />} />
              </Route>
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </ToastProvider>
      </Tooltip.Provider>
      </MotionConfig>
    </QueryClientProvider>
  );
}
