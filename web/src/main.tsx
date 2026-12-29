import { createRoot } from 'react-dom/client';
import '@fontsource/pixelify-sans/latin-400.css';
import '@fontsource/pixelify-sans/latin-600.css';
import '@fontsource/vt323/latin-400.css';
import '@fontsource/jersey-15/latin-400.css';
import '@fontsource/jersey-25/latin-400.css';
import './styles.css';
import { loadFont } from './game/art/overlays';
import { VoiceChat } from './net/voice';
import { App } from './ui/App';
import { RoomStore } from './net/store';

const store = new RoomStore(), invited = new URLSearchParams(location.search).get('sala');
const voice = new VoiceChat(store);
void store.start();
if (invited) store.open(invited);
void loadFont().then(() => createRoot(document.getElementById('root')!).render(<App store={store} voice={voice} />));
