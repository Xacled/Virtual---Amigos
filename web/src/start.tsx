import { createRoot } from 'react-dom/client';
import './styles.css';
import { loadFont } from './game/art/overlays';
import { VoiceChat } from './net/voice';
import { App } from './ui/App';
import { RoomStore } from './net/store';

// El click derecho no abre el menú del navegador, salvo donde se escribe: ahí sirve para pegar.
addEventListener('contextmenu', (e) => { if (!(e.target as Element).closest?.('input, textarea')) e.preventDefault(); });

const store = new RoomStore(), asked = new URLSearchParams(location.search), invited = asked.get('sala'), back = asked.get('cuenta');
const voice = new VoiceChat(store);
/** Quien vuelve de Google o Discord primero retira su código personal. */
const arrived = (back ? store.comeBack(back).then(() => history.replaceState(null, '', location.pathname)) : Promise.resolve()).then(() => { void store.start(); if (invited) store.open(invited); });
export const start = () => Promise.all([loadFont(), arrived]).then(() => createRoot(document.getElementById('root')!).render(<App store={store} voice={voice} />));
