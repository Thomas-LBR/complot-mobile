import { Platform } from 'react-native';
import { GAME_CATALOG } from './arcade';

const publicOrigin = process.env.EXPO_PUBLIC_WEB_URL || 'https://complot-mobile.onrender.com';

export function inviteOrigin() {
  return Platform.OS === 'web' && typeof window !== 'undefined' && window.location?.origin
    ? window.location.origin
    : publicOrigin.replace(/\/$/, '');
}

export function readRoomInvite(value: string) {
  try {
    const url = new URL(value.trim());
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
    if (url.username || url.password) return null;
    if (url.origin !== new URL(publicOrigin).origin && url.origin !== inviteOrigin()) return null;
    const pathname = url.pathname.replace(/\/$/, '') || '/salon';
    const game = pathname === "/salon" ? {route:"/salon" as const} : GAME_CATALOG.find(item => item.route === pathname);
    const code = url.searchParams.get('code')?.toUpperCase();
    if (!game || !code || !/^[A-Z0-9]{5}$/.test(code)) return null;
    return { pathname: game.route, params: { mode: 'join', code } };
  } catch {
    return null;
  }
}
