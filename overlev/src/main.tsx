import { StrictMode, Suspense, lazy } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';

// Granskningssidan finns bara i dev-läge och tas bort helt ur produktionsbygget.
const isAdmin = import.meta.env.DEV && location.pathname.replace(/\/+$/, '') === '/admin';
const Page = isAdmin ? lazy(() => import('./admin/AdminPage')) : lazy(() => import('./App'));

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Suspense fallback={null}>
      <Page />
    </Suspense>
  </StrictMode>,
);
