/** Browser entry point: loads the fonts and global styles, then mounts the application. */
import '@fontsource/alegreya-sans/latin-500.css';
import '@fontsource/alegreya-sans/vietnamese-500.css';
import '@fontsource/alegreya-sans/latin-700.css';
import '@fontsource/alegreya-sans/vietnamese-700.css';
import '@fontsource/alegreya-sans-sc/latin-700.css';
import '@fontsource/alegreya-sans-sc/vietnamese-700.css';
import './styles/tokens.css';
import './styles/base.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';

const container = document.getElementById('root');
if (!container) throw new Error('Missing #root element in index.html');

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
