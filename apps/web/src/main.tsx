import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import AdminApp from './AdminApp';
import PublicRoutes from './PublicRoutes';
import './styles.css';

const path = window.location.pathname;
const isHomeRoute = ['/', '/about', '/contact'].includes(path);
const isPublicRoute =
  /^\/(projects(?:\/|$)|engineering(?:\/|$)|blog(?:\/|$)|resume$|privacy$|404$)/.test(path) ||
  (!isHomeRoute && !path.startsWith('/admin'));
const Application = path.startsWith('/admin') ? AdminApp : isPublicRoute ? PublicRoutes : App;

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <Application />
  </React.StrictMode>,
);
