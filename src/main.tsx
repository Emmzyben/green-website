import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// Prevent a blank/unstyled screen on routes that do not use LandingLayout.
window.setTimeout(() => {
  const landingRoutes = ['/', '/about', '/feature', '/testimonial', '/contact'];
  if (landingRoutes.some((path) =>
    path === '/' ? window.location.pathname === '/' : window.location.pathname.startsWith(path)
  )) return;
  const loader = document.getElementById('green-app-loader');
  loader?.remove();
  const root = document.getElementById('root');
  if (root) root.style.visibility = 'visible';
}, 1200);
