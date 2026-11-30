import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import App from './App';
import { SessionProvider } from './lib/session';
import { FONT_CSS } from './lib/pass';
import './index.css';

// Fonts used on cards (loaded once, small: browsers only fetch the faces in use).
const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = FONT_CSS;
link.crossOrigin = 'anonymous'; // lets card pictures embed these fonts
document.head.appendChild(link);

const qc = new QueryClient({ defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } } });

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <QueryClientProvider client={qc}>
      <BrowserRouter>
        <SessionProvider>
          <App />
          <Toaster position="top-center" richColors />
        </SessionProvider>
      </BrowserRouter>
    </QueryClientProvider>
  </React.StrictMode>,
);
