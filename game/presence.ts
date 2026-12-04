import { AppState, Platform } from 'react-native';
import type { Socket } from 'socket.io-client';

export function trackPresence(socket: Socket) {
  const web = Platform.OS === 'web' && typeof document !== 'undefined';
  const send = () => {
    const away = web ? document.visibilityState === 'hidden' : ['background', 'inactive'].includes(AppState.currentState);
    if (socket.connected) socket.emit('presence', away);
  };
  socket.on('connect', send);
  // Session is emitted after both creation and reconnection, once the player has a seat.
  socket.on('session', send);
  if (web) document.addEventListener('visibilitychange', send);
  const subscription = web ? null : AppState.addEventListener('change', send);
  send();
  return () => {
    socket.off('connect', send);
    socket.off('session', send);
    if (web) document.removeEventListener('visibilitychange', send);
    subscription?.remove();
  };
}
