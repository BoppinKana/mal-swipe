import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// Shared styles first, so each page's and component's own CSS (imported by its file) can build on them.
import './global.css';
import App from './App.jsx';
import { TitleLangProvider } from './components/Title.jsx';
import { initAudio } from './audio.js';

initAudio();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <TitleLangProvider>
      <App />
    </TitleLangProvider>
  </StrictMode>,
);
