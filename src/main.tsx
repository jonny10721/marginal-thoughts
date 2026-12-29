import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import { applyTextSize, readTextSize } from './lib/textSize';
import './styles.css';

applyTextSize(readTextSize());

createRoot(document.getElementById('root')!).render(<App />);
