import { ArcadeAudio } from "./audio.js?v=2";
import { ACHIEVEMENTS, GAMES, getDailyChallenge, getGameById } from "./data.js?v=2";
import {
  addLeaderboard,
  clearLeaderboard,
  clearProgress,
  getBest,
  getCompletionStats,
  getProgress,
  readState,
  recordGameResult,
  recordGameStart,
  resetState,
  sanitizePlayerName,
  saveProgress,
  setSetting,
  unlockAchievement,
  updateBest
} from "./storage.js?v=2";
import {
  addRipple,
  animateNumber,
  escapeHtml,
  formatDate,
  formatTime,
  launchConfetti,
  qs,
  qsa,
  setupCursor,
  setupMagnetic,
  setupParticles,
  setupReveal,
  setupTilt,
  toast
} from "./ui.js?v=2";
import { createMemoryGame } from "./games/memory.js?v=2";
import { createRpsGame } from "./games/rps.js?v=2";
import { createSnakeGame } from "./games/snake.js?v=2";
import { createTicTacToeGame } from "./games/tictactoe.js?v=2";
import { createTwenty48Game } from "./games/twenty48.js?v=2";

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
