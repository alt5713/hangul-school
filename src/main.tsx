import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { LangProvider } from './lib/i18n';
import { applyTrialFromUrl } from './lib/trial';
import { installTypingSound } from './lib/sound';
import './styles.css';

applyTrialFromUrl();
installTypingSound();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <LangProvider>
      <App />
    </LangProvider>
  </React.StrictMode>
);
