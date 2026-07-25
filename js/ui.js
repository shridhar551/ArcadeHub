export function qs(selector, root = document) {
  return root.querySelector(selector);
}

export function qsa(selector, root = document) {
  return [...root.querySelectorAll(selector)];
}

export function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

export function formatDate(value) {
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric" }).format(new Date(value));
}

export function formatTime(seconds) {
  const mins = Math.floor(seconds / 60).toString().padStart(2, "0");
  const secs = Math.floor(seconds % 60).toString().padStart(2, "0");
  return `${mins}:${secs}`;
}

export function animateNumber(element, toValue) {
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

export function addRipple(event) {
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

export function setupReveal() {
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

export function setupCursor() {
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

export function setupTilt() {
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

export function setupMagnetic() {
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

export function setupParticles(canvas) {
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

export function launchConfetti(canvas, variant = "confetti") {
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

export function toast(title, message, code = "OK") {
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
