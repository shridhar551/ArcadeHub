const GRID = 20;
const SIZE = 520;

export function createSnakeGame(env) {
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
