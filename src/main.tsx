import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
// Settings first: it sets the semester months every screen reads
import './store/settingsStore';
import App from './App';
import { queryClient } from './lib/queryClient';
import { warmUpServer } from './lib/api';
import { useAuthStore } from './store/authStore';
import './index.css';

// Wake the free-tier server while the page is still loading
warmUpServer();
useAuthStore.getState().hydrate();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>
);
