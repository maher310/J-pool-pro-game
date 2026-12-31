import {safeLocalStorage} from '../../utils/safeStorage';

export type StrategyGameId = 'pool' | 'chess' | 'ludo' | 'archery' | 'helix';

export type AiDifficulty = 'easy' | 'medium' | 'hard';

export type OpponentMode = 'ai' | 'local' | 'online';

export type OnlineStatus =
  | 'idle'
  | 'connecting'
  | 'waiting_friend'
  | 'searching_quick'
  | 'connected'
  | 'opponent_left'
  | 'unavailable'
  | 'error';

export interface LobbyPlayer {
  clientId: string;
  name: string;
  gameId: StrategyGameId;
  status: 'waiting' | 'searching' | 'playing';
  roomCode?: string;
  updatedAt: number;
}

export interface StrategyMoveEnvelope<TPayload = unknown> {
  seq: number;
  senderId: string;
  type: string;
  payload: TPayload;
  timestamp: number;
}

const CLIENT_ID_KEY = 'juzoor_strategy_client_id';
const PLAYER_NAME_KEY = 'juzoor_strategy_player_name';

export function getOrCreateClientId(): string {
  try {
    const existing = safeLocalStorage.getItem(CLIENT_ID_KEY);
    if (existing && existing.length >= 6) return existing;
    const generated = `jz_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    safeLocalStorage.setItem(CLIENT_ID_KEY, generated);
    return generated;
  } catch {
    return `jz_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  }
}

export function loadPlayerName(isAr: boolean): string {
  try {
    const saved = safeLocalStorage.getItem(PLAYER_NAME_KEY);
    if (saved && saved.trim().length > 0) return saved.trim().slice(0, 20);
  } catch {
    // ignore
  }
  const suffix = Math.floor(100 + Math.random() * 899);
  return isAr ? `لاعب ${suffix}` : `Player ${suffix}`;
}

export function savePlayerName(name: string): void {
  try {
    safeLocalStorage.setItem(PLAYER_NAME_KEY, name.trim().slice(0, 20));
  } catch {
    // ignore
  }
}

export function generateRoomCode(): string {
  return String(Math.floor(1000 + Math.random() * 9000));
}

export function readRoomParamFromUrl(): {room: string | null; game: StrategyGameId | null} {
  try {
    const params = new URLSearchParams(window.location.search);
    const room = params.get('room')?.replace(/\D/g, '').slice(0, 4) || null;
    const rawGame = params.get('game');
    const game: StrategyGameId | null =
      rawGame === 'pool' ||
      rawGame === 'chess' ||
      rawGame === 'ludo' ||
      rawGame === 'archery' ||
      rawGame === 'helix'
        ? rawGame
        : rawGame === 'helix_smash' || rawGame === 'helix-smash' || rawGame === 'smash_tower'
          ? 'helix'
          : rawGame === 'connect4' || rawGame === 'connect-4' || rawGame === 'c4'
            ? 'ludo'
            : rawGame === 'battleship' || rawGame === 'darts'
              ? 'archery'
              : null;
    return {room: room && room.length === 4 ? room : null, game};
  } catch {
    return {room: null, game: null};
  }
}

export function buildInviteUrl(gameId: StrategyGameId, roomCode: string): string {
  try {
    const url = new URL(window.location.href);
    url.search = '';
    url.searchParams.set('portal', 'games');
    url.searchParams.set('game', gameId);
    url.searchParams.set('room', roomCode);
    url.hash = '';
    return url.toString();
  } catch {
    return `${window.location.origin}/?portal=games&game=${gameId}&room=${roomCode}`;
  }
}
