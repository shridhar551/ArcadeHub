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

export function createRpsGame(env) {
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
