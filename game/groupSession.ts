import { router } from 'expo-router';
import type { Socket } from 'socket.io-client';
import { ArcadeGameId, GAME_CATALOG } from './arcade';

type RoomId = ArcadeGameId | 'salon';
const tokens: Partial<Record<RoomId, string>> = {};
const sockets: Partial<Record<RoomId, Socket>> = {};

export function readRoomSession(game: RoomId) {
  try {
    if (typeof window !== 'undefined') {
      return window.sessionStorage.getItem(game + '.session') ?? tokens[game] ?? '';
    }
  } catch { /* Use the in-memory session if browser storage is unavailable. */ }
  return tokens[game] ?? '';
}

let lastRoom:RoomId|undefined;
export function resumeRoute(){
  let id=lastRoom;
  try {
    if(typeof window!=='undefined') id=(window.sessionStorage.getItem('arcade.active') as RoomId|null)??id;
  } catch { /* Memory only on native. */ }
  if(!id||!readRoomSession(id))return;
  return id==='salon'?'/salon' as const:GAME_CATALOG.find(g=>g.id===id)?.route;
}

export function saveRoomSession(game: RoomId, token: string) {
  tokens[game] = token;
  if(token) lastRoom=game;
  else if(lastRoom===game) lastRoom=undefined;
  try {
    if (typeof window !== 'undefined') {
      window.sessionStorage.setItem(game + '.session', token);
      if(token) window.sessionStorage.setItem('arcade.active',game);
      else if(window.sessionStorage.getItem('arcade.active')===game) window.sessionStorage.removeItem('arcade.active');
    }
  } catch { /* The in-memory session is still available. */ }
}

export function registerRoomSocket(game: RoomId, socket: Socket, reset: () => void) {
  sockets[game] = socket;
  const onMoved = ({ game: nextGame, token }: { game: RoomId; token: string }) => {
    const destination = nextGame === "salon" ? {route:"/salon" as const} : GAME_CATALOG.find(item => item.id === nextGame);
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

export async function switchGroup(game: RoomId, code: string, nextGame: RoomId) {
  return moveGroup(game, { code, game: nextGame });
}

export async function endMatch(game: ArcadeGameId, code: string) {
  return moveGroup(game, { code, game: 'salon', endMatch: true });
}

async function moveGroup(game: RoomId, request: {code: string; game: RoomId; endMatch?: true}) {
  const socket = sockets[game];
  if (!socket?.connected) throw new Error('Connexion au serveur en cours.');
  const result = await socket.timeout(8000).emitWithAck('switchGame', request);
  if (!result?.ok) throw new Error(result?.error || 'Le changement de jeu a échoué.');
}
