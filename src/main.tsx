import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'sonner';
import { App } from './app/App';
import { ErrorBoundary } from './app/ErrorBoundary';
import { registerPwa } from './app/pwa';
import { ConfirmProvider } from './components/ui/overlay';
import { AuthProvider } from './hooks/auth';
import { ApiError } from './services/api';
import './styles/index.css';

// 'always': offline requests fail at once. The default would hold a payment and send it later, unseen.
const client = new QueryClient({ defaultOptions: { mutations: { networkMode: 'always', retry: false }, queries: { networkMode: 'always', staleTime: 15_000, refetchOnWindowFocus: true, retry: (n, e) => n < 2 && !(e instanceof ApiError && e.code === 'OFFLINE') && !(e instanceof ApiError && e.status >= 400 && e.status < 500) } } });
createRoot(document.getElementById('root')!).render(
  <StrictMode><ErrorBoundary><QueryClientProvider client={client}><BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '') || undefined}><AuthProvider><ConfirmProvider><App /><Toaster position="top-center" duration={2600} toastOptions={{ style: { fontFamily: 'inherit', borderRadius: 12 } }} /></ConfirmProvider></AuthProvider></BrowserRouter></QueryClientProvider></ErrorBoundary></StrictMode>,
);
registerPwa();
