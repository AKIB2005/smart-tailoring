import React from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import { App } from './app/App';
import './styles/app.css';
import './styles/phase2.css';
import './styles/phase3.css';
import './styles/phase3-complete.css';
import './styles/backup.css';
import './styles/language.css';

createRoot(document.getElementById('root')!).render(<React.StrictMode><HashRouter><App /></HashRouter></React.StrictMode>);
