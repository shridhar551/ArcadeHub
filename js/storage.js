import { ACHIEVEMENTS, GAMES } from "./data.js";

const STORAGE_KEY = "arcadehub_state_v1";

const defaultState = {
  settings: {
    theme: "light",
    sound: true,
    music: false,
    playerName: "Player 1"
  },
  best: {},
  leaderboard: [],
  achievements: [],
  progress: {},
  winsByGame: {},
  stats: {
    gamesStarted: 0,
    gamesWon: 0,
    totalScore: 0
  },
  daily: {}
};

function cloneDefault() {
  return JSON.parse(JSON.stringify(defaultState));
}

function mergeState(state) {
  const base = cloneDefault();
  return {
    ...base,
    ...state,
    settings: { ...base.settings, ...(state?.settings || {}) },
    best: { ...base.best, ...(state?.best || {}) },
    progress: { ...base.progress, ...(state?.progress || {}) },
    winsByGame: { ...base.winsByGame, ...(state?.winsByGame || {}) },
    stats: { ...base.stats, ...(state?.stats || {}) },
    daily: { ...base.daily, ...(state?.daily || {}) },
    leaderboard: Array.isArray(state?.leaderboard) ? state.leaderboard : [],
    achievements: Array.isArray(state?.achievements) ? state.achievements : []
  };
}

export function readState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return mergeState(raw ? JSON.parse(raw) : null);
  } catch {
    return cloneDefault();
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(mergeState(state)));
  } catch {
    return false;
  }
  return true;
}

export function updateState(mutator) {
  const state = readState();
  mutator(state);
  saveState(state);
  return state;
}

export function resetState() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    return false;
  }
  return true;
}

export function getSetting(key) {
  return readState().settings[key];
}

export function setSetting(key, value) {
  return updateState((state) => {
    state.settings[key] = value;
  });
}

export function getBest(gameId) {
  return Number(readState().best[gameId] || 0);
}

export function updateBest(gameId, score) {
  let isBest = false;
  updateState((state) => {
    const current = Number(state.best[gameId] || 0);
    if (score > current) {
      state.best[gameId] = score;
      isBest = true;
    }
  });
  return isBest;
}

export function addLeaderboard(gameId, score, detail = {}) {
  if (!Number.isFinite(score) || score <= 0) return readState().leaderboard;
  const game = GAMES.find((item) => item.id === gameId);
  const entry = {
    id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    gameId,
    gameTitle: game?.title || gameId,
    player: sanitizePlayerName(readState().settings.playerName),
    score: Math.round(score),
    date: new Date().toISOString(),
    detail
  };
  return updateState((state) => {
    state.leaderboard.unshift(entry);
    state.leaderboard = state.leaderboard
      .sort((a, b) => b.score - a.score || new Date(b.date) - new Date(a.date))
      .slice(0, 80);
  }).leaderboard;
}

export function clearLeaderboard() {
  return updateState((state) => {
    state.leaderboard = [];
  });
}

export function unlockAchievement(id) {
  const achievement = ACHIEVEMENTS.find((item) => item.id === id);
  if (!achievement) return null;
  let unlocked = false;
  updateState((state) => {
    if (!state.achievements.includes(id)) {
      state.achievements.push(id);
      unlocked = true;
    }
  });
  return unlocked ? achievement : null;
}

export function saveProgress(gameId, progress) {
  return updateState((state) => {
    state.progress[gameId] = {
      ...progress,
      savedAt: new Date().toISOString()
    };
  });
}

export function getProgress(gameId) {
  return readState().progress[gameId] || null;
}

export function clearProgress(gameId) {
  return updateState((state) => {
    delete state.progress[gameId];
  });
}

export function recordGameStart(gameId, isDaily = false, dailyKey = "") {
  return updateState((state) => {
    state.stats.gamesStarted += 1;
    if (isDaily && dailyKey) state.daily[dailyKey] = Math.max(state.daily[dailyKey] || 0, 1);
    state.lastGame = gameId;
  });
}

export function recordGameResult(gameId, score, won, dailyKey = "") {
  return updateState((state) => {
    state.stats.totalScore += Math.max(0, Math.round(score || 0));
    if (won) {
      state.stats.gamesWon += 1;
      state.winsByGame[gameId] = true;
    }
    if (dailyKey) {
      state.daily[dailyKey] = Math.max(state.daily[dailyKey] || 0, score || 0);
    }
  });
}

export function sanitizePlayerName(name) {
  const cleaned = String(name || "Player 1").replace(/[<>]/g, "").trim();
  return cleaned.slice(0, 24) || "Player 1";
}

export function getCompletionStats() {
  const state = readState();
  const unlocked = state.achievements.length;
  const total = ACHIEVEMENTS.length;
  const bestScore = Math.max(0, ...Object.values(state.best).map(Number));
  return {
    gamesStarted: state.stats.gamesStarted,
    gamesWon: state.stats.gamesWon,
    totalScore: state.stats.totalScore,
    achievements: unlocked,
    achievementTotal: total,
    bestScore,
    wonGames: Object.keys(state.winsByGame).length
  };
}
