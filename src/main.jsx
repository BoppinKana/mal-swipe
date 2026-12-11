import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { TitleLangProvider } from './components/Title.jsx';
import './styles.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <TitleLangProvider>
      <App />
    </TitleLangProvider>
  </StrictMode>,
);
