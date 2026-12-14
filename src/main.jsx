import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { TitleLangProvider } from './components/Title.jsx';
import './styles.css';
import { initAudio } from './audio.js';

initAudio();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <TitleLangProvider>
      <App />
    </TitleLangProvider>
  </StrictMode>,
);
