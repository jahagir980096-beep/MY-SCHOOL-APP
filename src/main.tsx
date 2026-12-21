import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import {initAutoVersionUpdater} from './lib/autoVersionUpdater';

initAutoVersionUpdater();

createRoot(document.getElementById('root')!).render(<App />);
