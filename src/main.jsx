import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { firebaseAuth } from './firebaseAuth.js';
import { firebaseFeatureServices } from './firestoreFeatures.js';
import { firebaseProfileServices } from './firestoreProfiles.js';
import './styles.css';

const routerBase = import.meta.env.BASE_URL.replace(/\/$/, '') || undefined;

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter basename={routerBase}>
      <App auth={firebaseAuth} services={{ ...firebaseFeatureServices, ...firebaseProfileServices }} />
    </BrowserRouter>
  </React.StrictMode>,
);
