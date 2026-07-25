const SIZE = 4;

export function createTwenty48Game(env) {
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
