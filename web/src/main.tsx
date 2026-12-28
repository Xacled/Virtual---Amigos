import { createRoot } from 'react-dom/client';
import '@fontsource/pixelify-sans/latin-400.css';
import '@fontsource/pixelify-sans/latin-600.css';
import '@fontsource/vt323/latin-400.css';
import './styles.css';
import { App } from './ui/App';
import { RoomStore } from './net/store';

const store = new RoomStore(), invited = new URLSearchParams(location.search).get('sala');
if (invited) store.open(invited);
createRoot(document.getElementById('root')!).render(<App store={store} />);
