import { router } from 'expo-router';
import type { Socket } from 'socket.io-client';
import { ArcadeGameId, GAME_CATALOG } from './arcade';

const tokens: Partial<Record<ArcadeGameId, string>> = {};
const sockets: Partial<Record<ArcadeGameId, Socket>> = {};

export function readRoomSession(game: ArcadeGameId) {
  try {
    if (typeof window !== 'undefined') {
      return window.sessionStorage.getItem(game + '.session') ?? tokens[game] ?? '';
    }
  } catch { /* Use the in-memory session if browser storage is unavailable. */ }
  return tokens[game] ?? '';
}

export function saveRoomSession(game: ArcadeGameId, token: string) {
  tokens[game] = token;
  try {
    if (typeof window !== 'undefined') window.sessionStorage.setItem(game + '.session', token);
  } catch { /* The in-memory session is still available. */ }
}

export function registerRoomSocket(game: ArcadeGameId, socket: Socket, reset: () => void) {
  sockets[game] = socket;
  const onMoved = ({ game: nextGame, token }: { game: ArcadeGameId; token: string }) => {
    const destination = GAME_CATALOG.find(item => item.id === nextGame);
    if (!destination || typeof token !== 'string' || !token) return;

    reset();
    saveRoomSession(nextGame, token);
    if (nextGame !== game) router.replace(destination.route);

    // Reuse the socket for a return to the same game or for Complot's root provider.
    const nextSocket = nextGame === game ? socket : nextGame === 'complot' ? sockets.complot : undefined;
    if (nextSocket) {
      nextSocket.disconnect();
      nextSocket.auth = nextGame === 'complot' ? { sessionToken: token } : { token };
      nextSocket.connect();
    }
  };
  socket.on('roomMoved', onMoved);
  return () => {
    socket.off('roomMoved', onMoved);
    if (sockets[game] === socket) delete sockets[game];
  };
}

export async function switchGroup(game: ArcadeGameId, code: string, nextGame: ArcadeGameId) {
  const socket = sockets[game];
  if (!socket?.connected) throw new Error('Connexion au serveur en cours.');
  const result = await socket.timeout(8000).emitWithAck('switchGame', { code, game: nextGame });
  if (!result?.ok) throw new Error(result?.error || 'Le changement de jeu a échoué.');
}
