/* ArcadeHub bundled startup script. Generated from js/*.js so the ZIP works when opened locally. */
(() => {
'use strict';

const __data = (() => {
const GAMES = [
  {
    id: "snake",
    title: "Snake",
    difficulty: "Classic",
    level: "Focus",
    description: "Glide through a polished grid, chain food pickups, and protect the run as the pace rises.",
    target: 120,
    accent: "#10B981"
  },
  {
    id: "tictactoe",
    title: "Tic Tac Toe",
    difficulty: "Easy",
    level: "Strategy",
    description: "Play smart against a quick local rival that blocks forks and punishes loose openings.",
    target: 100,
    accent: "#2563EB"
  },
  {
    id: "memory",
    title: "Memory Card",
    difficulty: "Medium",
    level: "Recall",
    description: "Flip premium cards, match every pair, and keep your move count beautifully low.",
    target: 900,
    accent: "#F59E0B"
  },
  {
    id: "rps",
    title: "Rock Paper Scissors",
    difficulty: "Quick",
    level: "Reflex",
    description: "Win a best-of-five duel with streak bonuses, tactile choices, and instant feedback.",
    target: 180,
    accent: "#EF4444"
  },
  {
    id: "2048",
    title: "2048",
    difficulty: "Hard",
    level: "Puzzle",
    description: "Slide, merge, and build toward 2048 with saved progress and crisp tile motion.",
    target: 2000,
    accent: "#7C3AED"
  }
];

const GAME_MAP = Object.fromEntries(GAMES.map((game) => [game.id, game]));

const ACHIEVEMENTS = [
  {
    id: "first-game",
    code: "01",
    title: "First Credit",
    description: "Launch any ArcadeHub game."
  },
  {
    id: "daily-player",
    code: "DC",
    title: "Daily Entry",
    description: "Play the daily challenge game."
  },
  {
    id: "snake-hundred",
    code: "SN",
    title: "Smooth Serpent",
    description: "Score 100 or more in Snake."
  },
  {
    id: "ttt-win",
    code: "XO",
    title: "Clean Line",
    description: "Win a Tic Tac Toe round."
  },
  {
    id: "memory-master",
    code: "MM",
    title: "Perfect Recall",
    description: "Finish Memory Card in 16 moves or fewer."
  },
  {
    id: "rps-streak",
    code: "RS",
    title: "Hot Hand",
    description: "Win three Rock Paper Scissors rounds in a row."
  },
  {
    id: "tile-512",
    code: "512",
    title: "Tile Architect",
    description: "Create a 512 tile in 2048."
  },
  {
    id: "arcade-ace",
    code: "AA",
    title: "Arcade Ace",
    description: "Win three different ArcadeHub games."
  }
];

function getDailyChallenge(date = new Date()) {
  const day = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000;
  const game = GAMES[day % GAMES.length];
  return {
    game,
    key: `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`,
    target: game.target,
    title: `Today belongs to ${game.title}.`,
    copy: `Hit ${game.target.toLocaleString()} points in ${game.title} to push today's local challenge.`
  };
}

function getGameById(id) {
  return GAME_MAP[id] || null;
}

return { GAMES: GAMES, GAME_MAP: GAME_MAP, ACHIEVEMENTS: ACHIEVEMENTS, getDailyChallenge: getDailyChallenge, getGameById: getGameById };
})();

const __storage = (() => {
const { ACHIEVEMENTS, GAMES } = __data;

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

function readState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return mergeState(raw ? JSON.parse(raw) : null);
  } catch {
    return cloneDefault();
  }
}

function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(mergeState(state)));
  } catch {
    return false;
  }
  return true;
}

function updateState(mutator) {
  const state = readState();
  mutator(state);
  saveState(state);
  return state;
}

function resetState() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    return false;
  }
  return true;
}

function getSetting(key) {
  return readState().settings[key];
}

function setSetting(key, value) {
  return updateState((state) => {
    state.settings[key] = value;
  });
}

function getBest(gameId) {
  return Number(readState().best[gameId] || 0);
}

function updateBest(gameId, score) {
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

function addLeaderboard(gameId, score, detail = {}) {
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

function clearLeaderboard() {
  return updateState((state) => {
    state.leaderboard = [];
  });
}

function unlockAchievement(id) {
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

function saveProgress(gameId, progress) {
  return updateState((state) => {
    state.progress[gameId] = {
      ...progress,
      savedAt: new Date().toISOString()
    };
  });
}

function getProgress(gameId) {
  return readState().progress[gameId] || null;
}

function clearProgress(gameId) {
  return updateState((state) => {
    delete state.progress[gameId];
  });
}

function recordGameStart(gameId, isDaily = false, dailyKey = "") {
  return updateState((state) => {
    state.stats.gamesStarted += 1;
    if (isDaily && dailyKey) state.daily[dailyKey] = Math.max(state.daily[dailyKey] || 0, 1);
    state.lastGame = gameId;
  });
}

function recordGameResult(gameId, score, won, dailyKey = "") {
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

function sanitizePlayerName(name) {
  const cleaned = String(name || "Player 1").replace(/[<>]/g, "").trim();
  return cleaned.slice(0, 24) || "Player 1";
}

function getCompletionStats() {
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

return { readState: readState, saveState: saveState, updateState: updateState, resetState: resetState, getSetting: getSetting, setSetting: setSetting, getBest: getBest, updateBest: updateBest, addLeaderboard: addLeaderboard, clearLeaderboard: clearLeaderboard, unlockAchievement: unlockAchievement, saveProgress: saveProgress, getProgress: getProgress, clearProgress: clearProgress, recordGameStart: recordGameStart, recordGameResult: recordGameResult, sanitizePlayerName: sanitizePlayerName, getCompletionStats: getCompletionStats };
})();

const __ui = (() => {
function qs(selector, root = document) {
  return root.querySelector(selector);
}

function qsa(selector, root = document) {
  return [...root.querySelectorAll(selector)];
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function formatDate(value) {
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric" }).format(new Date(value));
}

function formatTime(seconds) {
  const mins = Math.floor(seconds / 60).toString().padStart(2, "0");
  const secs = Math.floor(seconds % 60).toString().padStart(2, "0");
  return `${mins}:${secs}`;
}

function animateNumber(element, toValue) {
  const fromValue = Number(String(element.textContent).replace(/[^\d.-]/g, "")) || 0;
  const target = Math.max(0, Math.round(toValue));
  const start = performance.now();
  const duration = 520;
  const tick = (now) => {
    const progress = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - progress, 3);
    element.textContent = Math.round(fromValue + (target - fromValue) * eased).toLocaleString();
    if (progress < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

function addRipple(event) {
  const target = event.currentTarget;
  if (!target || !target.getBoundingClientRect) return;
  const rect = target.getBoundingClientRect();
  const ripple = document.createElement("span");
  ripple.className = "ripple";
  ripple.style.left = `${event.clientX - rect.left}px`;
  ripple.style.top = `${event.clientY - rect.top}px`;
  target.append(ripple);
  ripple.addEventListener("animationend", () => ripple.remove(), { once: true });
}

function setupReveal() {
  const items = qsa(".reveal");
  if (!("IntersectionObserver" in window)) {
    items.forEach((item) => item.classList.add("is-visible"));
    return;
  }
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.16 }
  );
  items.forEach((item) => observer.observe(item));
}

function setupCursor() {
  const dot = qs("#cursor-dot");
  const ring = qs("#cursor-ring");
  const glow = qs("#mouse-glow");
  const coarsePointer = typeof window.matchMedia === "function" && window.matchMedia("(pointer: coarse)").matches;
  if (!dot || !ring || coarsePointer) return;
  let ringX = 0;
  let ringY = 0;
  let targetX = 0;
  let targetY = 0;
  const move = (event) => {
    targetX = event.clientX;
    targetY = event.clientY;
    dot.style.transform = `translate(${targetX}px, ${targetY}px)`;
    if (glow) {
      glow.style.left = `${targetX}px`;
      glow.style.top = `${targetY}px`;
      glow.style.opacity = "1";
    }
  };
  const tick = () => {
    ringX += (targetX - ringX) * 0.18;
    ringY += (targetY - ringY) * 0.18;
    ring.style.transform = `translate(${ringX}px, ${ringY}px)`;
    requestAnimationFrame(tick);
  };
  window.addEventListener("pointermove", move);
  document.addEventListener("pointerover", (event) => {
    if (event.target.closest("a, button, .game-card, select, input")) document.body.classList.add("is-hovering");
  });
  document.addEventListener("pointerout", (event) => {
    if (event.target.closest("a, button, .game-card, select, input")) document.body.classList.remove("is-hovering");
  });
  tick();
}

function setupTilt() {
  qsa(".game-card").forEach((card) => {
    card.addEventListener("pointermove", (event) => {
      const rect = card.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      card.style.transform = `perspective(900px) rotateX(${-y * 8}deg) rotateY(${x * 10}deg) translateY(-8px) scale(1.04)`;
    });
    card.addEventListener("pointerleave", () => {
      card.style.transform = "";
    });
  });
}

function setupMagnetic() {
  qsa(".magnetic").forEach((item) => {
    item.addEventListener("pointermove", (event) => {
      const rect = item.getBoundingClientRect();
      const x = event.clientX - rect.left - rect.width / 2;
      const y = event.clientY - rect.top - rect.height / 2;
      item.style.transform = `translate(${x * 0.14}px, ${y * 0.14}px)`;
    });
    item.addEventListener("pointerleave", () => {
      item.style.transform = "";
    });
  });
}

function setupParticles(canvas) {
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const colors = ["#2563EB", "#10B981", "#F59E0B", "#7C3AED", "#EF4444"];
  let particles = [];
  const resize = () => {
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.floor(innerWidth * ratio);
    canvas.height = Math.floor(innerHeight * ratio);
    canvas.style.width = `${innerWidth}px`;
    canvas.style.height = `${innerHeight}px`;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    particles = Array.from({ length: Math.min(80, Math.floor(innerWidth / 18)) }, () => ({
      x: Math.random() * innerWidth,
      y: Math.random() * innerHeight,
      size: Math.random() * 3 + 1.5,
      speed: Math.random() * 0.55 + 0.12,
      drift: Math.random() * 0.5 - 0.25,
      color: colors[Math.floor(Math.random() * colors.length)],
      alpha: Math.random() * 0.25 + 0.1
    }));
  };
  const draw = () => {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    particles.forEach((particle) => {
      particle.y -= particle.speed;
      particle.x += particle.drift;
      if (particle.y < -10) {
        particle.y = innerHeight + 10;
        particle.x = Math.random() * innerWidth;
      }
      ctx.globalAlpha = particle.alpha;
      ctx.fillStyle = particle.color;
      roundedRect(ctx, particle.x, particle.y, particle.size * 3, particle.size, particle.size);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
    requestAnimationFrame(draw);
  };
  resize();
  window.addEventListener("resize", resize);
  draw();
}

function roundedRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  if (typeof ctx.roundRect === "function") {
    ctx.roundRect(x, y, width, height, radius);
    return;
  }
  const safeRadius = Math.min(radius, width / 2, height / 2);
  ctx.moveTo(x + safeRadius, y);
  ctx.arcTo(x + width, y, x + width, y + height, safeRadius);
  ctx.arcTo(x + width, y + height, x, y + height, safeRadius);
  ctx.arcTo(x, y + height, x, y, safeRadius);
  ctx.arcTo(x, y, x + width, y, safeRadius);
  ctx.closePath();
}

function launchConfetti(canvas, variant = "confetti") {
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.floor(innerWidth * ratio);
  canvas.height = Math.floor(innerHeight * ratio);
  canvas.style.width = `${innerWidth}px`;
  canvas.style.height = `${innerHeight}px`;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  const colors = ["#2563EB", "#7C3AED", "#F59E0B", "#10B981", "#EF4444"];
  const pieces = [];
  const count = variant === "fireworks" ? 170 : 120;
  for (let i = 0; i < count; i += 1) {
    const angle = variant === "fireworks" ? Math.random() * Math.PI * 2 : Math.random() * Math.PI - Math.PI;
    const speed = variant === "fireworks" ? Math.random() * 7 + 2 : Math.random() * 8 + 4;
    pieces.push({
      x: variant === "fireworks" ? innerWidth * (0.2 + Math.random() * 0.6) : innerWidth / 2,
      y: variant === "fireworks" ? innerHeight * (0.18 + Math.random() * 0.34) : innerHeight * 0.15,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed + (variant === "fireworks" ? 0 : -2),
      w: Math.random() * 9 + 5,
      h: Math.random() * 4 + 3,
      rotation: Math.random() * Math.PI,
      spin: Math.random() * 0.24 - 0.12,
      color: colors[Math.floor(Math.random() * colors.length)],
      life: 1
    });
  }
  const start = performance.now();
  const draw = (now) => {
    const progress = Math.min(1, (now - start) / 2200);
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    pieces.forEach((piece) => {
      piece.x += piece.vx;
      piece.y += piece.vy;
      piece.vy += 0.11;
      piece.vx *= 0.992;
      piece.rotation += piece.spin;
      piece.life = 1 - progress;
      ctx.save();
      ctx.globalAlpha = Math.max(0, piece.life);
      ctx.translate(piece.x, piece.y);
      ctx.rotate(piece.rotation);
      ctx.fillStyle = piece.color;
      ctx.fillRect(-piece.w / 2, -piece.h / 2, piece.w, piece.h);
      ctx.restore();
    });
    if (progress < 1) requestAnimationFrame(draw);
    else ctx.clearRect(0, 0, innerWidth, innerHeight);
  };
  requestAnimationFrame(draw);
}

function toast(title, message, code = "OK") {
  const stack = qs("#toast-stack");
  if (!stack) return;
  const item = document.createElement("div");
  item.className = "toast";
  item.innerHTML = `
    <span class="achievement-icon">${escapeHtml(code)}</span>
    <div>
      <strong>${escapeHtml(title)}</strong>
      <p>${escapeHtml(message)}</p>
    </div>
  `;
  stack.append(item);
  window.setTimeout(() => {
    item.style.animation = "toastIn 260ms ease reverse both";
    item.addEventListener("animationend", () => item.remove(), { once: true });
  }, 3600);
}

return { qs: qs, qsa: qsa, escapeHtml: escapeHtml, formatDate: formatDate, formatTime: formatTime, animateNumber: animateNumber, addRipple: addRipple, setupReveal: setupReveal, setupCursor: setupCursor, setupTilt: setupTilt, setupMagnetic: setupMagnetic, setupParticles: setupParticles, launchConfetti: launchConfetti, toast: toast };
})();

const __audio = (() => {
class ArcadeAudio {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.musicEnabled = false;
    this.musicTimer = null;
    this.step = 0;
    this.notes = [196, 246.94, 293.66, 329.63, 392, 493.88, 440, 329.63];
  }

  configure({ enabled, music }) {
    this.enabled = Boolean(enabled);
    this.musicEnabled = Boolean(music);
    if (this.musicEnabled && this.enabled) this.startMusic();
    else this.stopMusic();
  }

  ensureContext() {
    if (!this.enabled) return null;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return null;
    if (!this.ctx) this.ctx = new AudioContext();
    if (this.ctx.state === "suspended") this.ctx.resume();
    return this.ctx;
  }

  tone(frequency, duration = 0.12, type = "sine", gainLevel = 0.08, delay = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    const start = ctx.currentTime + delay;
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(gainLevel, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain).connect(ctx.destination);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.02);
  }

  click() {
    this.tone(420, 0.06, "triangle", 0.045);
  }

  move() {
    this.tone(260, 0.045, "sine", 0.03);
  }

  score() {
    this.tone(520, 0.08, "triangle", 0.06);
    this.tone(760, 0.1, "sine", 0.045, 0.04);
  }

  wrong() {
    this.tone(180, 0.12, "sawtooth", 0.035);
    this.tone(130, 0.14, "sawtooth", 0.028, 0.07);
  }

  win() {
    [392, 523.25, 659.25, 783.99].forEach((note, index) => {
      this.tone(note, 0.18, "triangle", 0.06, index * 0.08);
    });
  }

  gameOver() {
    [330, 247, 196].forEach((note, index) => {
      this.tone(note, 0.16, "sine", 0.05, index * 0.09);
    });
  }

  startMusic() {
    if (this.musicTimer || !this.enabled || !this.musicEnabled) return;
    this.ensureContext();
    const playStep = () => {
      if (!this.enabled || !this.musicEnabled || document.hidden) return;
      const note = this.notes[this.step % this.notes.length];
      this.tone(note, 0.28, "sine", 0.018);
      this.tone(note * 1.5, 0.16, "triangle", 0.01, 0.12);
      this.step += 1;
    };
    playStep();
    this.musicTimer = window.setInterval(playStep, 520);
  }

  stopMusic() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}

return { ArcadeAudio: ArcadeAudio };
})();

const __memory = (() => {
const SYMBOLS = ["A", "B", "C", "D", "E", "F", "G", "H"];

function createMemoryGame(env) {
  const grid = document.createElement("div");
  grid.className = "memory-grid";
  grid.setAttribute("aria-label", "Memory card grid");
  env.mount.replaceChildren(grid);

  let cards;
  let first;
  let second;
  let lock;
  let matches;
  let moves;
  let paused;
  let score;

  function boot() {
    cards = shuffle([...SYMBOLS, ...SYMBOLS]).map((symbol, index) => ({
      id: index,
      symbol,
      flipped: false,
      matched: false
    }));
    first = null;
    second = null;
    lock = false;
    matches = 0;
    moves = 0;
    paused = false;
    score = 0;
    env.setScore(score);
    render();
  }

  function render() {
    grid.innerHTML = "";
    cards.forEach((card) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = `memory-card ${card.flipped ? "is-flipped" : ""} ${card.matched ? "is-matched" : ""}`;
      button.setAttribute("aria-label", card.matched ? `Matched ${card.symbol}` : "Hidden memory card");
      button.innerHTML = `
        <span class="memory-inner">
          <span class="memory-face memory-front">AH</span>
          <span class="memory-face memory-back">${card.symbol}</span>
        </span>
      `;
      button.addEventListener("click", () => flip(card.id));
      grid.append(button);
    });
  }

  function flip(id) {
    if (paused || lock) return;
    const card = cards.find((item) => item.id === id);
    if (!card || card.flipped || card.matched) return;
    card.flipped = true;
    env.audio.click();
    if (!first) {
      first = card;
      render();
      return;
    }

    second = card;
    moves += 1;
    render();

    if (first.symbol === second.symbol) {
      first.matched = true;
      second.matched = true;
      matches += 1;
      score = Math.max(0, matches * 120 - moves * 7);
      env.setScore(score);
      env.audio.score();
      first = null;
      second = null;
      if (matches === SYMBOLS.length) finish();
    } else {
      lock = true;
      env.audio.wrong();
      grid.classList.add("shake");
      window.setTimeout(() => {
        first.flipped = false;
        second.flipped = false;
        first = null;
        second = null;
        lock = false;
        grid.classList.remove("shake");
        render();
      }, 720);
    }
  }

  function finish() {
    const finalScore = Math.max(220, 1450 - moves * 35);
    score = finalScore;
    env.setScore(score);
    if (moves <= 16) env.unlock("memory-master");
    env.complete({
      title: "All pairs matched",
      message: `Finished in ${moves} moves. That memory board is cleared.`,
      score,
      won: true
    });
  }

  function shuffle(items) {
    for (let i = items.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [items[i], items[j]] = [items[j], items[i]];
    }
    return items;
  }

  boot();

  return {
    instructions: [
      "Flip two cards at a time.",
      "Matched cards stay revealed.",
      "Lower move counts create stronger scores.",
      "Finish in 16 moves or fewer for the Perfect Recall badge."
    ],
    restart: boot,
    pause() {
      paused = true;
    },
    resume() {
      paused = false;
    },
    destroy() {}
  };
}

return { createMemoryGame: createMemoryGame };
})();

const __rps = (() => {
const CHOICES = ["rock", "paper", "scissors"];
const LABELS = {
  rock: "Rock",
  paper: "Paper",
  scissors: "Scissors"
};
const TOKENS = {
  rock: "R",
  paper: "P",
  scissors: "S"
};

function createRpsGame(env) {
  const stage = document.createElement("div");
  stage.className = "rps-stage";
  env.mount.replaceChildren(stage);

  let playerWins;
  let rivalWins;
  let round;
  let streak;
  let score;
  let paused;
  let over;

  function boot() {
    playerWins = 0;
    rivalWins = 0;
    round = 0;
    streak = 0;
    score = 0;
    paused = false;
    over = false;
    env.setScore(score);
    render("Choose your opening move.", "Best of five. First to three wins.");
  }

  function render(title, copy) {
    stage.innerHTML = `
      <div class="rps-scoreline">
        <div><span>You</span><strong>${playerWins}</strong></div>
        <div><span>Round</span><strong>${round}</strong></div>
        <div><span>Rival</span><strong>${rivalWins}</strong></div>
      </div>
      <div class="rps-options">
        ${CHOICES.map((choice) => `
          <button class="rps-choice" type="button" data-choice="${choice}" aria-label="Choose ${LABELS[choice]}">
            <span class="rps-icon">${TOKENS[choice]}</span>
            <strong>${LABELS[choice]}</strong>
          </button>
        `).join("")}
      </div>
      <div class="rps-result">
        <h3>${title}</h3>
        <p>${copy}</p>
      </div>
    `;
    stage.querySelectorAll("[data-choice]").forEach((button) => {
      button.addEventListener("click", () => play(button.dataset.choice));
    });
  }

  function play(choice) {
    if (paused || over) return;
    const rival = CHOICES[Math.floor(Math.random() * CHOICES.length)];
    const outcome = compare(choice, rival);
    round += 1;

    let title = "Clean draw";
    let copy = `You both chose ${LABELS[choice]}.`;
    if (outcome === "win") {
      playerWins += 1;
      streak += 1;
      score += 40 + streak * 10;
      title = "Round won";
      copy = `${LABELS[choice]} beats ${LABELS[rival]}. Streak ${streak}.`;
      env.audio.score();
      if (streak >= 3) env.unlock("rps-streak");
    } else if (outcome === "loss") {
      rivalWins += 1;
      streak = 0;
      score = Math.max(0, score - 5);
      title = "Round lost";
      copy = `${LABELS[rival]} beats ${LABELS[choice]}.`;
      env.audio.wrong();
    } else {
      env.audio.click();
    }

    env.setScore(score);

    if (playerWins === 3 || rivalWins === 3) {
      over = true;
      const won = playerWins === 3;
      env.complete({
        title: won ? "Duel won" : "Duel lost",
        message: won ? "Best of five sealed with style." : "The rival took the set. Run it back.",
        score: Math.max(score, won ? 120 : 20),
        won
      });
    }

    render(title, copy);
  }

  function compare(player, rival) {
    if (player === rival) return "draw";
    if (
      (player === "rock" && rival === "scissors") ||
      (player === "paper" && rival === "rock") ||
      (player === "scissors" && rival === "paper")
    ) {
      return "win";
    }
    return "loss";
  }

  boot();

  return {
    instructions: [
      "Choose Rock, Paper, or Scissors.",
      "First to three round wins takes the match.",
      "Winning streaks add bonus points.",
      "A three-round streak unlocks Hot Hand."
    ],
    restart: boot,
    pause() {
      paused = true;
    },
    resume() {
      paused = false;
    },
    destroy() {}
  };
}

return { createRpsGame: createRpsGame };
})();

const __snake = (() => {
const GRID = 20;
const SIZE = 520;

function createSnakeGame(env) {
  const canvas = document.createElement("canvas");
  canvas.className = "snake-canvas";
  canvas.width = SIZE;
  canvas.height = SIZE;
  canvas.setAttribute("aria-label", "Snake game board");
  env.mount.replaceChildren(canvas);

  const ctx = canvas.getContext("2d");
  let snake;
  let direction;
  let nextDirection;
  let food;
  let score;
  let over;
  let paused;
  let lastTick;
  let loopId;
  let challengeToastShown = false;

  const saved = env.getProgress?.();

  function boot(useSaved = true) {
    if (useSaved && saved?.snake && Array.isArray(saved.snake) && saved.snake.length > 2) {
      snake = saved.snake;
      direction = saved.direction || { x: 1, y: 0 };
      nextDirection = direction;
      food = saved.food || makeFood(saved.snake);
      score = Number(saved.score || 0);
    } else {
      snake = [
        { x: 8, y: 10 },
        { x: 7, y: 10 },
        { x: 6, y: 10 }
      ];
      direction = { x: 1, y: 0 };
      nextDirection = direction;
      food = makeFood(snake);
      score = 0;
    }
    over = false;
    paused = false;
    lastTick = 0;
    env.setScore(score);
    draw();
    cancelAnimationFrame(loopId);
    loopId = requestAnimationFrame(loop);
  }

  function makeFood(body = snake) {
    let candidate;
    do {
      candidate = {
        x: Math.floor(Math.random() * GRID),
        y: Math.floor(Math.random() * GRID)
      };
    } while (body.some((part) => part.x === candidate.x && part.y === candidate.y));
    return candidate;
  }

  function loop(time) {
    if (over) return;
    const interval = Math.max(78, 150 - Math.floor(score / 40) * 8);
    if (!paused && (!lastTick || time - lastTick > interval)) {
      lastTick = time;
      tick();
    }
    loopId = requestAnimationFrame(loop);
  }

  function tick() {
    direction = nextDirection;
    const head = { x: snake[0].x + direction.x, y: snake[0].y + direction.y };
    const hitWall = head.x < 0 || head.x >= GRID || head.y < 0 || head.y >= GRID;
    const hitSelf = snake.some((part) => part.x === head.x && part.y === head.y);
    if (hitWall || hitSelf) {
      endRun();
      return;
    }

    snake.unshift(head);
    if (head.x === food.x && head.y === food.y) {
      score += 10;
      food = makeFood();
      env.setScore(score);
      env.audio.score();
      env.saveProgress?.({ snake, direction, food, score });
      if (score >= 100) env.unlock("snake-hundred");
      if (score >= env.meta.target && !challengeToastShown) {
        challengeToastShown = true;
        env.challengeCleared?.(score);
      }
    } else {
      snake.pop();
    }
    draw();
  }

  function endRun() {
    over = true;
    cancelAnimationFrame(loopId);
    env.clearProgress?.();
    env.audio.gameOver();
    canvas.classList.add("shake");
    canvas.addEventListener("animationend", () => canvas.classList.remove("shake"), { once: true });
    env.complete({
      title: "Snake run ended",
      message: "The grid got tight. Restart and build a longer chain.",
      score,
      won: false
    });
  }

  function draw() {
    const cell = SIZE / GRID;
    ctx.clearRect(0, 0, SIZE, SIZE);
    ctx.fillStyle = getCanvasBackground();
    ctx.fillRect(0, 0, SIZE, SIZE);

    ctx.strokeStyle = getComputedStyle(document.body).getPropertyValue("--line") || "rgba(17,24,39,.1)";
    ctx.lineWidth = 1;
    for (let i = 1; i < GRID; i += 1) {
      ctx.beginPath();
      ctx.moveTo(i * cell, 0);
      ctx.lineTo(i * cell, SIZE);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i * cell);
      ctx.lineTo(SIZE, i * cell);
      ctx.stroke();
    }

    ctx.fillStyle = "#EF4444";
    roundedRect(food.x * cell + 6, food.y * cell + 6, cell - 12, cell - 12, 10);
    ctx.fill();

    snake.forEach((part, index) => {
      const gradient = ctx.createLinearGradient(part.x * cell, part.y * cell, part.x * cell + cell, part.y * cell + cell);
      gradient.addColorStop(0, index === 0 ? "#2563EB" : "#10B981");
      gradient.addColorStop(1, index === 0 ? "#7C3AED" : "#2563EB");
      ctx.fillStyle = gradient;
      roundedRect(part.x * cell + 3, part.y * cell + 3, cell - 6, cell - 6, 9);
      ctx.fill();
    });
  }

  function roundedRect(x, y, width, height, radius) {
    ctx.beginPath();
    if (typeof ctx.roundRect === "function") {
      ctx.roundRect(x, y, width, height, radius);
      return;
    }
    const safeRadius = Math.min(radius, width / 2, height / 2);
    ctx.moveTo(x + safeRadius, y);
    ctx.arcTo(x + width, y, x + width, y + height, safeRadius);
    ctx.arcTo(x + width, y + height, x, y + height, safeRadius);
    ctx.arcTo(x, y + height, x, y, safeRadius);
    ctx.arcTo(x, y, x + width, y, safeRadius);
    ctx.closePath();
  }

  function getCanvasBackground() {
    return document.body.dataset.theme === "dark" ? "rgba(255,255,255,0.06)" : "rgba(255,255,255,0.66)";
  }

  function setDirection(vector) {
    if (paused || over) return;
    if (vector.x + direction.x === 0 && vector.y + direction.y === 0) return;
    nextDirection = vector;
    env.audio.move();
  }

  function onKey(event) {
    const keyMap = {
      ArrowUp: { x: 0, y: -1 },
      w: { x: 0, y: -1 },
      W: { x: 0, y: -1 },
      ArrowDown: { x: 0, y: 1 },
      s: { x: 0, y: 1 },
      S: { x: 0, y: 1 },
      ArrowLeft: { x: -1, y: 0 },
      a: { x: -1, y: 0 },
      A: { x: -1, y: 0 },
      ArrowRight: { x: 1, y: 0 },
      d: { x: 1, y: 0 },
      D: { x: 1, y: 0 }
    };
    if (keyMap[event.key]) {
      event.preventDefault();
      setDirection(keyMap[event.key]);
    }
  }

  let touchStart = null;
  canvas.addEventListener("pointerdown", (event) => {
    touchStart = { x: event.clientX, y: event.clientY };
  });
  canvas.addEventListener("pointerup", (event) => {
    if (!touchStart) return;
    const dx = event.clientX - touchStart.x;
    const dy = event.clientY - touchStart.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return;
    if (Math.abs(dx) > Math.abs(dy)) setDirection({ x: dx > 0 ? 1 : -1, y: 0 });
    else setDirection({ x: 0, y: dy > 0 ? 1 : -1 });
    touchStart = null;
  });

  window.addEventListener("keydown", onKey);
  boot(Boolean(saved));

  return {
    instructions: [
      "Use arrow keys or WASD to steer.",
      "Swipe on touch screens to turn.",
      "Eat red food, avoid walls, and never collide with yourself.",
      "Snake auto-saves after food pickups and clears the save when the run ends."
    ],
    restart() {
      env.clearProgress?.();
      boot(false);
    },
    pause() {
      paused = true;
    },
    resume() {
      paused = false;
      lastTick = performance.now();
    },
    destroy() {
      cancelAnimationFrame(loopId);
      window.removeEventListener("keydown", onKey);
    }
  };
}

return { createSnakeGame: createSnakeGame };
})();

const __tictactoe = (() => {
const WINS = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6]
];

function createTicTacToeGame(env) {
  const boardEl = document.createElement("div");
  boardEl.className = "ttt-board";
  boardEl.setAttribute("role", "grid");
  boardEl.setAttribute("aria-label", "Tic Tac Toe board");
  env.mount.replaceChildren(boardEl);

  let board;
  let over;
  let paused;
  let score;
  let aiPending;

  function boot() {
    board = Array(9).fill("");
    over = false;
    paused = false;
    aiPending = false;
    score = 0;
    env.setScore(score);
    render();
  }

  function render(winLine = []) {
    boardEl.innerHTML = "";
    board.forEach((value, index) => {
      const button = document.createElement("button");
      button.className = `ttt-cell ${value === "O" ? "o" : ""} ${winLine.includes(index) ? "win" : ""}`;
      button.type = "button";
      button.setAttribute("role", "gridcell");
      button.setAttribute("aria-label", value ? `Cell ${index + 1}, ${value}` : `Cell ${index + 1}, empty`);
      button.textContent = value;
      button.addEventListener("click", () => play(index));
      boardEl.append(button);
    });
  }

  function play(index) {
    if (over || paused || board[index]) return;
    board[index] = "X";
    env.audio.click();
    render();
    const result = getResult(board);
    if (result.done) {
      finish(result);
      return;
    }
    aiPending = true;
    window.setTimeout(aiMove, 280);
  }

  function aiMove() {
    if (over) return;
    if (paused) {
      window.setTimeout(aiMove, 180);
      return;
    }
    aiPending = false;
    const move = bestMove(board);
    if (move !== -1) {
      board[move] = "O";
      env.audio.move();
    }
    const result = getResult(board);
    render(result.line || []);
    if (result.done) finish(result);
  }

  function finish(result) {
    over = true;
    let title = "Round drawn";
    let message = "You forced a clean draw. Restart for the win.";
    score = 40;
    let won = false;

    if (result.winner === "X") {
      title = "You won the line";
      message = "A clean ArcadeHub win. The local board has a new entry.";
      score = 100;
      won = true;
      env.unlock("ttt-win");
    } else if (result.winner === "O") {
      title = "Rival claimed it";
      message = "The board closed fast. Try the corners and center next.";
      score = 15;
    }

    env.setScore(score);
    render(result.line || []);
    env.complete({ title, message, score, won });
  }

  function getResult(testBoard) {
    for (const line of WINS) {
      const [a, b, c] = line;
      if (testBoard[a] && testBoard[a] === testBoard[b] && testBoard[a] === testBoard[c]) {
        return { done: true, winner: testBoard[a], line };
      }
    }
    if (testBoard.every(Boolean)) return { done: true, winner: "draw", line: [] };
    return { done: false, winner: "" };
  }

  function bestMove(testBoard) {
    let bestScore = -Infinity;
    let move = -1;
    testBoard.forEach((cell, index) => {
      if (cell) return;
      testBoard[index] = "O";
      const value = minimax(testBoard, false, 0);
      testBoard[index] = "";
      if (value > bestScore) {
        bestScore = value;
        move = index;
      }
    });
    return move;
  }

  function minimax(testBoard, maximizing, depth) {
    const result = getResult(testBoard);
    if (result.done) {
      if (result.winner === "O") return 10 - depth;
      if (result.winner === "X") return depth - 10;
      return 0;
    }

    if (maximizing) {
      let best = -Infinity;
      testBoard.forEach((cell, index) => {
        if (cell) return;
        testBoard[index] = "O";
        best = Math.max(best, minimax(testBoard, false, depth + 1));
        testBoard[index] = "";
      });
      return best;
    }

    let best = Infinity;
    testBoard.forEach((cell, index) => {
      if (cell) return;
      testBoard[index] = "X";
      best = Math.min(best, minimax(testBoard, true, depth + 1));
      testBoard[index] = "";
    });
    return best;
  }

  boot();

  return {
    instructions: [
      "You are X and move first.",
      "Create a line before the local rival blocks your path.",
      "A win scores 100, a draw scores 40, and a loss scores 15.",
      "Use R to restart quickly after a finished round."
    ],
    restart: boot,
    pause() {
      paused = true;
    },
    resume() {
      paused = false;
      if (aiPending) window.setTimeout(aiMove, 80);
    },
    destroy() {}
  };
}

return { createTicTacToeGame: createTicTacToeGame };
})();

const __twenty48 = (() => {
const SIZE = 4;

function createTwenty48Game(env) {
  const boardEl = document.createElement("div");
  boardEl.className = "twenty-board";
  boardEl.setAttribute("aria-label", "2048 board");
  env.mount.replaceChildren(boardEl);

  let board;
  let score;
  let paused;
  let over;
  let won2048;
  let newest = null;

  function boot(useSaved = true) {
    const saved = env.getProgress?.();
    if (useSaved && saved?.board && Array.isArray(saved.board) && saved.board.length === SIZE) {
      board = saved.board;
      score = Number(saved.score || 0);
      won2048 = Boolean(saved.won2048);
    } else {
      board = emptyBoard();
      score = 0;
      won2048 = false;
      addTile();
      addTile();
    }
    paused = false;
    over = false;
    env.setScore(score);
    render();
  }

  function emptyBoard() {
    return Array.from({ length: SIZE }, () => Array(SIZE).fill(0));
  }

  function addTile() {
    const empty = [];
    board.forEach((row, rowIndex) => {
      row.forEach((value, colIndex) => {
        if (!value) empty.push({ row: rowIndex, col: colIndex });
      });
    });
    if (!empty.length) return;
    const spot = empty[Math.floor(Math.random() * empty.length)];
    board[spot.row][spot.col] = Math.random() > 0.9 ? 4 : 2;
    newest = `${spot.row}-${spot.col}`;
  }

  function render(merged = new Set()) {
    boardEl.innerHTML = "";
    board.forEach((row, rowIndex) => {
      row.forEach((value, colIndex) => {
        const tile = document.createElement("div");
        const key = `${rowIndex}-${colIndex}`;
        const capped = value > 2048 ? "super" : value;
        tile.className = `tile ${value ? `tile-${capped}` : ""} ${newest === key ? "tile-new" : ""} ${merged.has(key) ? "tile-merged" : ""}`;
        tile.textContent = value || "";
        boardEl.append(tile);
      });
    });
  }

  function move(direction) {
    if (paused || over) return;
    const previous = stringify(board);
    const merged = new Set();
    let gained = 0;

    if (direction === "left" || direction === "right") {
      board = board.map((row, rowIndex) => {
        const input = direction === "right" ? [...row].reverse() : [...row];
        const result = collapse(input);
        gained += result.gained;
        result.mergedIndexes.forEach((index) => {
          const col = direction === "right" ? SIZE - 1 - index : index;
          merged.add(`${rowIndex}-${col}`);
        });
        return direction === "right" ? result.line.reverse() : result.line;
      });
    } else {
      for (let col = 0; col < SIZE; col += 1) {
        const input = [];
        for (let row = 0; row < SIZE; row += 1) input.push(board[row][col]);
        const ordered = direction === "down" ? input.reverse() : input;
        const result = collapse(ordered);
        gained += result.gained;
        result.mergedIndexes.forEach((index) => {
          const row = direction === "down" ? SIZE - 1 - index : index;
          merged.add(`${row}-${col}`);
        });
        const line = direction === "down" ? result.line.reverse() : result.line;
        for (let row = 0; row < SIZE; row += 1) board[row][col] = line[row];
      }
    }

    if (stringify(board) === previous) {
      env.audio.wrong();
      boardEl.classList.add("shake");
      boardEl.addEventListener("animationend", () => boardEl.classList.remove("shake"), { once: true });
      return;
    }

    score += gained;
    addTile();
    env.setScore(score);
    env.audio.move();
    env.saveProgress?.({ board, score, won2048 });
    render(merged);
    checkMilestones();
  }

  function collapse(line) {
    const values = line.filter(Boolean);
    const output = [];
    const mergedIndexes = [];
    let gained = 0;
    for (let index = 0; index < values.length; index += 1) {
      if (values[index] === values[index + 1]) {
        const mergedValue = values[index] * 2;
        output.push(mergedValue);
        mergedIndexes.push(output.length - 1);
        gained += mergedValue;
        index += 1;
      } else {
        output.push(values[index]);
      }
    }
    while (output.length < SIZE) output.push(0);
    return { line: output, gained, mergedIndexes };
  }

  function checkMilestones() {
    const max = Math.max(...board.flat());
    if (max >= 512) env.unlock("tile-512");
    if (max >= 2048 && !won2048) {
      won2048 = true;
      env.clearProgress?.();
      over = true;
      env.complete({
        title: "2048 reached",
        message: "A brilliant merge chain. You built the target tile.",
        score,
        won: true
      });
      return;
    }
    if (!canMove()) {
      over = true;
      env.clearProgress?.();
      env.audio.gameOver();
      env.complete({
        title: "Board locked",
        message: "No more slides are available. Restart for a cleaner build.",
        score,
        won: false
      });
    }
  }

  function canMove() {
    for (let row = 0; row < SIZE; row += 1) {
      for (let col = 0; col < SIZE; col += 1) {
        if (!board[row][col]) return true;
        if (row < SIZE - 1 && board[row][col] === board[row + 1][col]) return true;
        if (col < SIZE - 1 && board[row][col] === board[row][col + 1]) return true;
      }
    }
    return false;
  }

  function stringify(value) {
    return JSON.stringify(value);
  }

  function onKey(event) {
    const map = {
      ArrowLeft: "left",
      a: "left",
      A: "left",
      ArrowRight: "right",
      d: "right",
      D: "right",
      ArrowUp: "up",
      w: "up",
      W: "up",
      ArrowDown: "down",
      s: "down",
      S: "down"
    };
    if (map[event.key]) {
      event.preventDefault();
      move(map[event.key]);
    }
  }

  let touchStart = null;
  boardEl.addEventListener("pointerdown", (event) => {
    touchStart = { x: event.clientX, y: event.clientY };
  });
  boardEl.addEventListener("pointerup", (event) => {
    if (!touchStart) return;
    const dx = event.clientX - touchStart.x;
    const dy = event.clientY - touchStart.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return;
    if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? "right" : "left");
    else move(dy > 0 ? "down" : "up");
    touchStart = null;
  });

  window.addEventListener("keydown", onKey);
  boot(true);

  return {
    instructions: [
      "Use arrow keys or WASD to slide all tiles.",
      "Matching tiles merge into a larger number.",
      "Reach 2048 to win and launch fireworks.",
      "Progress saves after every successful move."
    ],
    restart() {
      env.clearProgress?.();
      boot(false);
    },
    pause() {
      paused = true;
    },
    resume() {
      paused = false;
    },
    destroy() {
      window.removeEventListener("keydown", onKey);
    }
  };
}

return { createTwenty48Game: createTwenty48Game };
})();

(() => {
const { ArcadeAudio } = __audio;
const { ACHIEVEMENTS, GAMES, getDailyChallenge, getGameById } = __data;
const { addLeaderboard, clearLeaderboard, clearProgress, getBest, getCompletionStats, getProgress, readState, recordGameResult, recordGameStart, resetState, sanitizePlayerName, saveProgress, setSetting, unlockAchievement, updateBest } = __storage;
const { addRipple, animateNumber, escapeHtml, formatDate, formatTime, launchConfetti, qs, qsa, setupCursor, setupMagnetic, setupParticles, setupReveal, setupTilt, toast } = __ui;
const { createMemoryGame } = __memory;
const { createRpsGame } = __rps;
const { createSnakeGame } = __snake;
const { createTicTacToeGame } = __tictactoe;
const { createTwenty48Game } = __twenty48;

const gameFactories = {
  snake: createSnakeGame,
  tictactoe: createTicTacToeGame,
  memory: createMemoryGame,
  rps: createRpsGame,
  "2048": createTwenty48Game
};

const audio = new ArcadeAudio();
const daily = getDailyChallenge();

const elements = {
  loader: qs("#loader"),
  wipe: qs("#page-wipe"),
  gameGrid: qs("#game-grid"),
  statsGrid: qs("#stats-grid"),
  achievementList: qs("#achievement-list"),
  leaderboardPreview: qs("#leaderboard-preview"),
  leaderboardBoard: qs("#leaderboard-board"),
  leaderboardFilter: qs("#leaderboard-filter"),
  gameView: qs("#game-view"),
  gameMount: qs("#game-mount"),
  gamePanel: qs("#game-panel"),
  currentScore: qs("#current-score"),
  bestScore: qs("#best-score"),
  gameTimer: qs("#game-timer"),
  gameTitle: qs("#game-title"),
  gameDescription: qs("#game-description"),
  gameKicker: qs("#game-kicker"),
  sessionTitle: qs("#session-title"),
  sessionCopy: qs("#session-copy"),
  miniLeaderboard: qs("#game-mini-leaderboard"),
  pauseOverlay: qs("#pause-overlay"),
  modalBackdrop: qs("#modal-backdrop"),
  modalContent: qs("#modal-content"),
  modalClose: qs("#modal-close"),
  confetti: qs("#confetti-canvas"),
  themeIcon: qs("#theme-icon"),
  soundButton: qs("#sound-game"),
  pauseButton: qs("#pause-game")
};

let currentController = null;
let currentGameId = "";
let currentScore = 0;
let currentPaused = false;
let currentEnded = false;
let timerId = null;
let elapsedSeconds = 0;
let activeDailyKey = "";

init();

function hideLoader() {
  elements.loader?.classList.add("is-hidden");
}

function init() {
  window.setTimeout(hideLoader, 3000);

  try {
    const state = readState();
    applyTheme(state.settings.theme);
    audio.configure({ enabled: state.settings.sound, music: state.settings.music });
    renderHome();
    renderLeaderboardFilter();
    renderLeaderboard();
    bindEvents();
    setupParticles(qs("#particle-canvas"));
    setupCursor();
    setupReveal();
    setupTilt();
    setupMagnetic();
    route();

    window.setTimeout(hideLoader, 850);

    if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    }
  } catch (error) {
    console.error("ArcadeHub failed to start.", error);
    hideLoader();
  }
}

function bindEvents() {
  window.addEventListener("hashchange", route);
  window.addEventListener("resize", () => setupTilt());

  document.addEventListener("click", (event) => {
    const pressable = event.target.closest("button, .button, .control-button, .icon-button, .back-link");
    if (pressable) addRipple(event);

    const routeLink = event.target.closest("[data-route]");
    if (routeLink) {
      event.preventDefault();
      navigate(routeLink.getAttribute("data-route"));
      return;
    }

    const gameButton = event.target.closest("[data-game]");
    if (gameButton) {
      navigate(`#game/${gameButton.dataset.game}`);
      return;
    }

    const actionButton = event.target.closest("[data-action]");
    if (actionButton) {
      handleAction(actionButton.dataset.action, actionButton);
    }

    const settingToggle = event.target.closest("[data-setting-toggle]");
    if (settingToggle) {
      toggleSetting(settingToggle.dataset.settingToggle, settingToggle);
    }
  });

  elements.modalClose.addEventListener("click", closeModal);
  elements.modalBackdrop.addEventListener("click", (event) => {
    if (event.target === elements.modalBackdrop) closeModal();
  });

  qs("#restart-game").addEventListener("click", restartCurrentGame);
  qs("#pause-game").addEventListener("click", () => togglePause());
  qs("#sound-game").addEventListener("click", toggleSound);
  qs("#fullscreen-game").addEventListener("click", toggleFullscreen);
  qs("#instructions-game").addEventListener("click", showInstructions);

  document.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    const typing = event.target.matches("input, textarea, select");
    if (key === "escape" && !elements.modalBackdrop.hidden) closeModal();
    if (typing || !currentController) return;
    if (key === "r") restartCurrentGame();
    if (key === "p") togglePause();
    if (key === "m") toggleSound();
    if (key === "f") toggleFullscreen();
    if (key === "i") showInstructions();
  });

  window.addEventListener(
    "pointerdown",
    () => {
      const state = readState();
      audio.configure({ enabled: state.settings.sound, music: state.settings.music });
    },
    { once: true }
  );
}

function handleAction(action, button) {
  if (action === "menu") {
    document.body.classList.toggle("menu-open");
    button.setAttribute("aria-expanded", String(document.body.classList.contains("menu-open")));
  }
  if (action === "theme") toggleTheme();
  if (action === "settings") showSettings();
  if (action === "random-game") startRandomGame();
  if (action === "daily-game") {
    activeDailyKey = daily.key;
    unlockAndToast("daily-player");
    navigate(`#game/${daily.game.id}`);
  }
  if (action === "play-again") {
    closeModal();
    restartCurrentGame();
  }
  if (action === "modal-leaderboard") {
    closeModal();
    navigate("#leaderboard");
  }
  if (action === "save-settings") saveSettingsFromModal();
  if (action === "reset-data") resetLocalData();
  if (action === "clear-leaderboard") clearLocalLeaderboard();
}

function navigate(hash) {
  if (location.hash === hash) route();
  else location.hash = hash;
}

function route() {
  const hash = location.hash || "#home";
  const clean = hash.replace(/^#/, "");

  if (clean === "home" || clean === "") {
    showView("home-view");
    window.scrollTo({ top: 0, behavior: "smooth" });
    setActiveNav("home");
    return;
  }

  if (clean === "games") {
    showView("home-view");
    setActiveNav("games");
    window.setTimeout(() => qs("#games")?.scrollIntoView({ behavior: "smooth", block: "start" }), 80);
    return;
  }

  if (clean === "leaderboard") {
    showView("leaderboard-view");
    setActiveNav("leaderboard");
    renderLeaderboard();
    window.scrollTo({ top: 0, behavior: "smooth" });
    return;
  }

  if (clean.startsWith("game/")) {
    startGame(clean.split("/")[1]);
    return;
  }

  showView("not-found-view");
  setActiveNav("");
}

function showView(viewId) {
  const leavingGame = viewId !== "game-view";
  if (leavingGame) destroyCurrentGame();
  elements.wipe.classList.remove("is-active");
  void elements.wipe.offsetWidth;
  elements.wipe.classList.add("is-active");
  qsa(".view").forEach((view) => view.classList.toggle("is-active", view.id === viewId));
  document.body.classList.remove("menu-open");
}

function setActiveNav(active) {
  qsa(".primary-nav a").forEach((link) => {
    const routeName = link.getAttribute("href")?.replace("#", "");
    link.classList.toggle("is-active", routeName === active);
  });
}

function renderHome() {
  renderGameCards();
  renderStats();
  renderAchievements();
  renderLeaderboardPreview();
  renderDaily();
}

function renderGameCards() {
  const state = readState();
  elements.gameGrid.innerHTML = GAMES.map((game) => {
    const saved = state.progress[game.id] ? `<span class="badge hot">Saved run</span>` : "";
    return `
      <article class="game-card reveal" style="--game-accent:${game.accent}">
        <div class="game-thumb">${renderThumb(game.id)}</div>
        <div class="game-card-content">
          <div class="badge-row">
            <span class="badge">${escapeHtml(game.difficulty)}</span>
            <span class="badge">${escapeHtml(game.level)}</span>
            ${saved}
          </div>
          <h3>${escapeHtml(game.title)}</h3>
          <p>${escapeHtml(game.description)}</p>
          <button class="button primary magnetic" type="button" data-game="${game.id}">Play ${escapeHtml(game.title)}</button>
        </div>
      </article>
    `;
  }).join("");
}

function renderThumb(id) {
  if (id === "snake") {
    return `
      <div class="thumb-snake">
        ${Array.from({ length: 36 }, (_, index) => {
          const body = [14, 15, 16, 22, 28].includes(index) ? "snake-body" : "";
          const food = index === 8 ? "food" : "";
          return `<span class="${body} ${food}"></span>`;
        }).join("")}
      </div>
    `;
  }
  if (id === "tictactoe") {
    return `<div class="thumb-ttt">${["X", "O", "X", "", "X", "O", "O", "", "X"].map((cell) => `<span>${cell}</span>`).join("")}</div>`;
  }
  if (id === "memory") {
    return `<div class="thumb-memory">${["A", "H", "B", "C", "A", "D", "H", "C"].map((cell) => `<span>${cell}</span>`).join("")}</div>`;
  }
  if (id === "rps") {
    return `<div class="thumb-rps"><span>R</span><span>P</span><span>S</span></div>`;
  }
  return `<div class="thumb-2048"><span>64</span><span>128</span><span>256</span><span>512</span></div>`;
}

function renderStats() {
  const stats = getCompletionStats();
  const cards = [
    { icon: "GS", label: "Games started", value: stats.gamesStarted, progress: Math.min(100, stats.gamesStarted * 10) },
    { icon: "GW", label: "Games won", value: stats.gamesWon, progress: Math.min(100, stats.gamesWon * 18) },
    { icon: "BS", label: "Best score", value: stats.bestScore, progress: Math.min(100, stats.bestScore / 22) },
    { icon: "AB", label: "Badges", value: `${stats.achievements}/${stats.achievementTotal}`, progress: (stats.achievements / stats.achievementTotal) * 100 }
  ];

  elements.statsGrid.innerHTML = cards.map((card) => `
    <article class="stat-card glass-panel reveal">
      <span class="stat-icon">${card.icon}</span>
      <p>${card.label}</p>
      <strong data-stat-value="${card.value}">${card.value}</strong>
      <div class="progress-track"><span style="width:${card.progress}%"></span></div>
    </article>
  `).join("");

  qsa("[data-stat-value]", elements.statsGrid).forEach((item, index) => {
    const value = cards[index].value;
    if (Number.isFinite(value)) animateNumber(item, value);
  });
}

function renderAchievements() {
  const state = readState();
  elements.achievementList.innerHTML = ACHIEVEMENTS.map((achievement) => {
    const unlocked = state.achievements.includes(achievement.id);
    return `
      <article class="achievement-item ${unlocked ? "" : "is-locked"}">
        <span class="achievement-icon">${escapeHtml(achievement.code)}</span>
        <div>
          <h3>${escapeHtml(achievement.title)}</h3>
          <p>${escapeHtml(achievement.description)}</p>
        </div>
      </article>
    `;
  }).join("");
}

function renderDaily() {
  const state = readState();
  const progress = Math.min(100, Math.round(((state.daily[daily.key] || 0) / daily.target) * 100));
  qs("#daily-title").textContent = daily.title;
  qs("#daily-copy").textContent = daily.copy;
  qs("#daily-percent").textContent = `${progress}%`;
  qs("#daily-progress-bar").style.width = `${progress}%`;
}

function renderLeaderboardFilter() {
  elements.leaderboardFilter.innerHTML = `<option value="all">All games</option>${GAMES.map((game) => `<option value="${game.id}">${game.title}</option>`).join("")}`;
  elements.leaderboardFilter.addEventListener("change", renderLeaderboard);
}

function renderLeaderboardPreview() {
  const entries = readState().leaderboard.slice(0, 5);
  renderLeaderboardList(elements.leaderboardPreview, entries, 5);
}

function renderLeaderboard() {
  const state = readState();
  const filter = elements.leaderboardFilter.value || "all";
  const entries = state.leaderboard.filter((entry) => filter === "all" || entry.gameId === filter);
  renderLeaderboardList(elements.leaderboardBoard, entries, 80);
}

function renderMiniLeaderboard(gameId) {
  const entries = readState().leaderboard.filter((entry) => entry.gameId === gameId).slice(0, 4);
  if (!entries.length) {
    elements.miniLeaderboard.innerHTML = `<div class="empty-state">No scores yet for this game.</div>`;
    return;
  }
  elements.miniLeaderboard.innerHTML = entries.map((entry) => `
    <div class="mini-score">
      <div>
        <strong>${escapeHtml(entry.player)}</strong>
        <p>${formatDate(entry.date)}</p>
      </div>
      <strong>${Number(entry.score).toLocaleString()}</strong>
    </div>
  `).join("");
}

function renderLeaderboardList(container, entries, limit) {
  const list = entries.slice(0, limit);
  if (!list.length) {
    container.innerHTML = `<div class="empty-state">No scores yet. Start a game and become the first name here.</div>`;
    return;
  }
  container.innerHTML = list.map((entry, index) => `
    <article class="leaderboard-item" style="animation-delay:${index * 45}ms">
      <span class="rank-medal">${index + 1}</span>
      <div>
        <h3>${escapeHtml(entry.player)} - ${escapeHtml(entry.gameTitle)}</h3>
        <p>${formatDate(entry.date)}</p>
      </div>
      <strong>${Number(entry.score).toLocaleString()}</strong>
    </article>
  `).join("");
}

function startRandomGame() {
  const game = GAMES[Math.floor(Math.random() * GAMES.length)];
  navigate(`#game/${game.id}`);
}

function startGame(gameId) {
  const meta = getGameById(gameId);
  const factory = gameFactories[gameId];
  if (!meta || !factory) {
    showView("not-found-view");
    return;
  }

  const pendingDailyKey = activeDailyKey;
  destroyCurrentGame();
  activeDailyKey = pendingDailyKey === daily.key && gameId === daily.game.id ? pendingDailyKey : "";
  currentGameId = gameId;
  currentScore = 0;
  currentPaused = false;
  currentEnded = false;
  document.body.classList.remove("menu-open");
  elapsedSeconds = 0;
  updateTimer();
  setActiveNav("games");
  qsa(".view").forEach((view) => view.classList.toggle("is-active", view.id === "game-view"));
  elements.wipe.classList.remove("is-active");
  void elements.wipe.offsetWidth;
  elements.wipe.classList.add("is-active");
  window.scrollTo({ top: 0, behavior: "smooth" });
  elements.pauseOverlay.hidden = true;
  elements.pauseButton.textContent = "Pause";
  elements.gameTitle.textContent = meta.title;
  elements.gameDescription.textContent = meta.description;
  elements.gameKicker.textContent = `Now playing - ${meta.difficulty}`;
  elements.sessionTitle.textContent = `${meta.title} session`;
  elements.sessionCopy.textContent = "Restart, pause, toggle sound, open fullscreen, or tap Help at any time.";
  elements.bestScore.textContent = getBest(gameId).toLocaleString();
  elements.currentScore.textContent = "0";
  updateSoundButton();
  renderMiniLeaderboard(gameId);

  const isDaily = activeDailyKey === daily.key && gameId === daily.game.id;
  recordGameStart(gameId, isDaily, activeDailyKey);
  unlockAndToast("first-game");

  currentController = factory({
    meta,
    mount: elements.gameMount,
    audio,
    setScore(score) {
      currentScore = Math.max(0, Math.round(score || 0));
      animateNumber(elements.currentScore, currentScore);
    },
    complete: completeGame,
    unlock: unlockAndToast,
    saveProgress: (progress) => saveProgress(gameId, progress),
    getProgress: () => getProgress(gameId),
    clearProgress: () => clearProgress(gameId),
    challengeCleared(score) {
      if (activeDailyKey === daily.key && gameId === daily.game.id && score >= daily.target) {
        recordGameResult(gameId, score, false, activeDailyKey);
        unlockAndToast("daily-player");
        launchConfetti(elements.confetti, "confetti");
        toast("Daily challenge cleared", `${meta.title} crossed today's target.`, "DC");
        renderDaily();
      }
    }
  });

  startTimer();
  renderStats();
  renderAchievements();
}

function completeGame(result) {
  if (currentEnded) return;
  currentEnded = true;
  stopTimer();
  if (currentController?.pause) currentController.pause();
  const score = Math.max(0, Math.round(result.score || currentScore || 0));
  const won = Boolean(result.won);
  const meta = getGameById(currentGameId);
  currentScore = score;
  animateNumber(elements.currentScore, score);
  updateBest(currentGameId, score);
  addLeaderboard(currentGameId, score, { seconds: elapsedSeconds, won });
  recordGameResult(currentGameId, score, won, activeDailyKey);
  elements.bestScore.textContent = getBest(currentGameId).toLocaleString();
  renderMiniLeaderboard(currentGameId);
  renderLeaderboardPreview();
  renderLeaderboard();
  renderStats();
  renderAchievements();
  renderDaily();
  renderGameCards();
  setupTilt();
  setupMagnetic();
  setupReveal();

  const postStats = getCompletionStats();
  if (postStats.wonGames >= 3) unlockAndToast("arcade-ace");

  if (won) {
    audio.win();
    launchConfetti(elements.confetti, "fireworks");
  } else {
    audio.gameOver();
  }

  openModal(`
    <h2 id="modal-title">${escapeHtml(result.title || "Game over")}</h2>
    <p>${escapeHtml(result.message || "Your run has finished.")}</p>
    <div class="instruction-list">
      <li><strong>Game:</strong> ${escapeHtml(meta?.title || currentGameId)}</li>
      <li><strong>Score:</strong> ${score.toLocaleString()}</li>
      <li><strong>Time:</strong> ${formatTime(elapsedSeconds)}</li>
      <li><strong>Best:</strong> ${getBest(currentGameId).toLocaleString()}</li>
    </div>
    <div class="modal-actions">
      <button class="button primary magnetic" type="button" data-action="play-again">Play Again</button>
      <button class="button secondary magnetic" type="button" data-action="modal-leaderboard">Leaderboard</button>
    </div>
  `);
}

function destroyCurrentGame() {
  if (currentController?.destroy) currentController.destroy();
  currentController = null;
  currentGameId = "";
  currentScore = 0;
  currentPaused = false;
  currentEnded = false;
  activeDailyKey = "";
  stopTimer();
  if (elements.gameMount) elements.gameMount.innerHTML = "";
  if (elements.pauseOverlay) elements.pauseOverlay.hidden = true;
}

function restartCurrentGame() {
  if (!currentController) return;
  currentEnded = false;
  currentPaused = false;
  elapsedSeconds = 0;
  elements.pauseOverlay.hidden = true;
  elements.pauseButton.textContent = "Pause";
  currentController.restart();
  elements.currentScore.textContent = "0";
  updateTimer();
  startTimer();
  audio.click();
}

function togglePause(force) {
  if (!currentController || currentEnded) return;
  currentPaused = typeof force === "boolean" ? force : !currentPaused;
  elements.pauseOverlay.hidden = !currentPaused;
  elements.pauseButton.textContent = currentPaused ? "Resume" : "Pause";
  if (currentPaused) currentController.pause?.();
  else currentController.resume?.();
  audio.click();
}

function toggleSound() {
  const state = readState();
  const sound = !state.settings.sound;
  setSetting("sound", sound);
  audio.configure({ enabled: sound, music: readState().settings.music });
  updateSoundButton();
  toast(sound ? "Sound on" : "Sound off", sound ? "Effects and music are enabled." : "ArcadeHub is muted.", "S");
}

function updateSoundButton() {
  const state = readState();
  elements.soundButton.textContent = state.settings.sound ? "Sound On" : "Sound Off";
}

function toggleFullscreen() {
  if (!document.fullscreenElement) {
    elements.gamePanel.requestFullscreen?.();
  } else {
    document.exitFullscreen?.();
  }
}

function showInstructions() {
  if (!currentController) return;
  const meta = getGameById(currentGameId);
  const items = currentController.instructions || [];
  openModal(`
    <h2 id="modal-title">${escapeHtml(meta.title)} Help</h2>
    <p>${escapeHtml(meta.description)}</p>
    <ul class="instruction-list">
      ${items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}
    </ul>
  `);
}

function startTimer() {
  stopTimer();
  timerId = window.setInterval(() => {
    if (!currentPaused && currentController && !currentEnded) {
      elapsedSeconds += 1;
      updateTimer();
    }
  }, 1000);
}

function stopTimer() {
  if (timerId) {
    clearInterval(timerId);
    timerId = null;
  }
}

function updateTimer() {
  elements.gameTimer.textContent = formatTime(elapsedSeconds);
}

function applyTheme(theme) {
  document.body.dataset.theme = theme === "dark" ? "dark" : "light";
  elements.themeIcon.textContent = document.body.dataset.theme === "dark" ? "L" : "D";
  document.querySelector("meta[name='theme-color']")?.setAttribute("content", document.body.dataset.theme === "dark" ? "#0D1320" : "#F3F6FB");
}

function toggleTheme() {
  const next = document.body.dataset.theme === "dark" ? "light" : "dark";
  setSetting("theme", next);
  applyTheme(next);
}

function toggleSetting(key, button) {
  const state = readState();
  let enabled;
  if (key === "theme") {
    const nextTheme = state.settings.theme === "dark" ? "light" : "dark";
    setSetting("theme", nextTheme);
    enabled = nextTheme === "dark";
    applyTheme(nextTheme);
  } else {
    enabled = !state.settings[key];
    setSetting(key, enabled);
  }
  button.classList.toggle("is-on", enabled);
  button.setAttribute("aria-pressed", String(enabled));
  const updated = readState();
  audio.configure({ enabled: updated.settings.sound, music: updated.settings.music });
  updateSoundButton();
}

function showSettings() {
  const state = readState();
  openModal(`
    <h2 id="modal-title">Settings</h2>
    <div class="settings-grid">
      <label class="settings-row">
        <div>
          <strong>Player name</strong>
          <span>Used for local leaderboard entries.</span>
        </div>
        <input type="text" id="player-name-input" value="${escapeHtml(state.settings.playerName)}" maxlength="24">
      </label>
      ${renderToggle("sound", "Sound effects", "Clicks, wins, misses, and game feedback.", state.settings.sound)}
      ${renderToggle("music", "Background music", "Procedural arcade loop after your first interaction.", state.settings.music)}
      ${renderToggle("theme", "Dark mode", "Switch between bright glass and deeper dashboard tones.", state.settings.theme === "dark")}
    </div>
    <div class="settings-actions">
      <button class="button primary magnetic" type="button" data-action="save-settings">Save Settings</button>
      <button class="button secondary magnetic" type="button" data-action="reset-data">Clear Local Data</button>
    </div>
  `);
}

function renderToggle(key, title, copy, enabled) {
  return `
    <div class="settings-row">
      <div>
        <strong>${escapeHtml(title)}</strong>
        <span>${escapeHtml(copy)}</span>
      </div>
      <button class="toggle ${enabled ? "is-on" : ""}" type="button" data-setting-toggle="${key}" aria-pressed="${enabled}" aria-label="Toggle ${escapeHtml(title)}"></button>
    </div>
  `;
}

function saveSettingsFromModal() {
  const input = qs("#player-name-input");
  if (input) setSetting("playerName", sanitizePlayerName(input.value));
  const state = readState();
  audio.configure({ enabled: state.settings.sound, music: state.settings.music });
  applyTheme(state.settings.theme);
  updateSoundButton();
  closeModal();
  toast("Settings saved", "Your arcade preferences are updated.", "OK");
}

function resetLocalData() {
  if (!confirm("Clear all ArcadeHub scores, progress, settings, and achievements?")) return;
  resetState();
  audio.configure({ enabled: true, music: false });
  applyTheme("light");
  renderHome();
  renderLeaderboard();
  setupReveal();
  setupTilt();
  setupMagnetic();
  closeModal();
  toast("Local data cleared", "ArcadeHub is back to a fresh profile.", "CL");
}

function clearLocalLeaderboard() {
  if (!confirm("Clear all leaderboard scores?")) return;
  clearLeaderboard();
  renderLeaderboard();
  renderLeaderboardPreview();
  toast("Scores cleared", "The local leaderboard is empty.", "LB");
}

function openModal(html) {
  elements.modalContent.innerHTML = html;
  elements.modalBackdrop.hidden = false;
  document.body.classList.add("modal-open");
  setupMagnetic();
}

function closeModal() {
  elements.modalBackdrop.hidden = true;
  document.body.classList.remove("modal-open");
}

function unlockAndToast(id) {
  const achievement = unlockAchievement(id);
  if (!achievement) return null;
  toast("Achievement unlocked", achievement.title, achievement.code);
  renderAchievements();
  renderStats();
  return achievement;
}

})();

})();
