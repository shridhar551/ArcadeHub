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

export function createTicTacToeGame(env) {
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
