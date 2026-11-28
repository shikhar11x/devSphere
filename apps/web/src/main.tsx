import { QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';
import { Toaster } from 'sonner';
import { ME_KEY } from '@/features/auth/hooks';
import { setSessionLostHandler } from '@/lib/apiClient';
import { queryClient } from '@/lib/queryClient';
import { router } from './router';
import './styles/globals.css';

// If a refresh fails mid-session, mark the user as signed out so guards redirect to /login
setSessionLostHandler(() => queryClient.setQueryData(ME_KEY, null));

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      <Toaster theme="dark" position="bottom-right" />
    </QueryClientProvider>
  </StrictMode>,
);