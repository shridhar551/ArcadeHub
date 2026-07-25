export const GAMES = [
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

export const GAME_MAP = Object.fromEntries(GAMES.map((game) => [game.id, game]));

export const ACHIEVEMENTS = [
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

export function getDailyChallenge(date = new Date()) {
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

export function getGameById(id) {
  return GAME_MAP[id] || null;
}
