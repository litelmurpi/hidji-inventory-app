import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import './index.css';
import App from './App.jsx';
import { useAuthStore } from './store/authStore.js';

// Capture early beforeinstallprompt events before React mounts (e.g. over slower tunnels like ngrok)
window.__hidjiInstallPrompt = null;
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  window.__hidjiInstallPrompt = event;
});
window.addEventListener('appinstalled', () => {
  window.__hidjiInstallPrompt = null;
});

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30 * 1000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

window.addEventListener('hidji:unauthorized', () => useAuthStore.getState().logout());

useAuthStore.subscribe((session, previous) => {
  if (session.token !== previous.token) queryClient.clear();
});

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((error) => {
      console.error('Service worker gagal didaftarkan.', error);
    });
  });
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </StrictMode>
);
