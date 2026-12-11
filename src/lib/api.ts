import type { AuraColor, BoardThemeId, LeaderboardEntry, MatchRecord, PublicUser } from '../types';

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(url, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  getMe: () => request<{ user: PublicUser }>('/api/auth/me'),

  login: (identifier: string, password: string) =>
    request<{ user: PublicUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier, password }),
    }),

  register: (payload: {
    username: string;
    email: string;
    password: string;
    displayName: string;
    avatarId: string;
    auraColor: AuraColor;
    title: string;
  }) =>
    request<{ user: PublicUser }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  loginDemo: () =>
    request<{ user: PublicUser }>('/api/auth/demo', {
      method: 'POST',
    }),

  logout: () =>
    request<{ ok: boolean }>('/api/auth/logout', {
      method: 'POST',
    }),

  updateProfile: (payload: {
    displayName?: string;
    bio?: string;
    title?: string;
    avatarId?: string;
    auraColor?: AuraColor;
    preferredTheme?: BoardThemeId;
  }) =>
    request<{ user: PublicUser }>('/api/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  changePassword: (currentPassword: string, newPassword: string) =>
    request<{ ok: boolean }>('/api/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    }),

  verifyOpponent: (identifier: string, password: string) =>
    request<{ opponent: PublicUser }>('/api/auth/verify-opponent', {
      method: 'POST',
      body: JSON.stringify({ identifier, password }),
    }),

  getLeaderboard: () =>
    request<{ leaderboard: LeaderboardEntry[]; myRank: number | null }>('/api/leaderboard'),

  getMatches: () => request<{ matches: MatchRecord[] }>('/api/matches'),

  recordMatch: (payload: {
    mode: 'ai' | 'local';
    playerColor: 'w' | 'b';
    opponentUserId?: string;
    aiPersona?: string;
    aiElo?: number;
    result: '1-0' | '0-1' | '1/2-1/2';
    reason: string;
    pgn: string;
    finalFen: string;
    movesCount: number;
    timeControl: string;
    accuracyWhite?: number;
    accuracyBlack?: number;
  }) =>
    request<{ user: PublicUser; opponent: PublicUser | null; match: MatchRecord }>('/api/matches', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  solvePuzzle: () =>
    request<{ user: PublicUser }>('/api/puzzles/solve', {
      method: 'POST',
    }),
};
