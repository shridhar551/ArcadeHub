const SYMBOLS = ["A", "B", "C", "D", "E", "F", "G", "H"];

export function createMemoryGame(env) {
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
