/* Mathematical AI — Landing Page JS */

// ── Floating Math Constellation Canvas ──────────────────────────────────────
const canvas = document.getElementById('mathCanvas');
const ctx = canvas.getContext('2d');

const SYMBOLS = [
  '∫', '∑', '∂', 'π', '√', '∞', 'Δ', '∇', 'λ', 'θ', 'σ', 'μ',
  'α', 'β', 'γ', 'Φ', 'ψ', 'Ω', 'ε', 'ℝ', 'ℕ', 'ℤ', '⊕', '×',
  'dx', 'dy', 'lim', '∈', '∀', '∃', '⟨x⟩', 'f\'', 'e^x', '∮',
  'x²', 'n!', '⌊x⌋', '∩', '∪', '≤', '≥', '≠', '≡',
];

let particles = [];

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}

function createParticle() {
  return {
    x: Math.random() * canvas.width,
    y: canvas.height + 30,
    symbol: SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)],
    size: Math.random() * 12 + 8,
    speed: Math.random() * 0.4 + 0.15,
    opacity: Math.random() * 0.08 + 0.03,
    drift: (Math.random() - 0.5) * 0.3,
    rotation: Math.random() * Math.PI * 2,
    rotSpeed: (Math.random() - 0.5) * 0.005,
  };
}

function initParticles() {
  particles = [];
  const count = Math.floor((canvas.width * canvas.height) / 22000);
  for (let i = 0; i < count; i++) {
    const p = createParticle();
    p.y = Math.random() * canvas.height; // start spread
    particles.push(p);
  }
}

function drawFrame() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  particles.forEach((p, i) => {
    p.y -= p.speed;
    p.x += p.drift;
    p.rotation += p.rotSpeed;

    if (p.y < -40) {
      particles[i] = createParticle();
      return;
    }

    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rotation);
    ctx.globalAlpha = p.opacity;
    ctx.fillStyle = '#6366F1';
    ctx.font = `${p.size}px 'JetBrains Mono', monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(p.symbol, 0, 0);
    ctx.restore();
  });

  requestAnimationFrame(drawFrame);
}

window.addEventListener('resize', () => { resize(); initParticles(); });
resize();
initParticles();
drawFrame();

// ── Sticky nav on scroll ──────────────────────────────────────────────────
const nav = document.getElementById('nav');
window.addEventListener('scroll', () => {
  nav.classList.toggle('scrolled', window.scrollY > 20);
}, { passive: true });

// ── Mobile nav toggle ─────────────────────────────────────────────────────
const navToggle = document.getElementById('navToggle');
const mobileMenu = document.getElementById('mobileMenu');
navToggle?.addEventListener('click', () => {
  mobileMenu.classList.toggle('open');
  navToggle.innerHTML = mobileMenu.classList.contains('open')
    ? '<i class="fa-solid fa-xmark"></i>'
    : '<i class="fa-solid fa-bars"></i>';
});

// ── Level card click ──────────────────────────────────────────────────────
document.querySelectorAll('.level-card').forEach(card => {
  card.addEventListener('click', () => {
    document.querySelectorAll('.level-card').forEach(c => c.classList.remove('active'));
    card.classList.add('active');
  });
});

// ── Scroll-triggered entrance animations ─────────────────────────────────
const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      observer.unobserve(entry.target);
    }
  });
}, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

document.querySelectorAll(
  '.feature-card, .level-card, .how-step, .demo-frame, .topic-pill, .cta-box'
).forEach(el => {
  el.style.opacity = '0';
  el.style.transform = 'translateY(24px)';
  el.style.transition = 'opacity 0.5s ease, transform 0.5s ease';
  observer.observe(el);
});

// Add .visible handler
document.head.insertAdjacentHTML('beforeend', `
<style>
.feature-card.visible, .level-card.visible, .how-step.visible,
.demo-frame.visible, .topic-pill.visible, .cta-box.visible {
  opacity: 1 !important;
  transform: translateY(0) !important;
}
.feature-card:nth-child(2) { transition-delay: 0.08s !important; }
.feature-card:nth-child(3) { transition-delay: 0.16s !important; }
.feature-card:nth-child(4) { transition-delay: 0.24s !important; }
.feature-card:nth-child(5) { transition-delay: 0.32s !important; }
.level-card:nth-child(2) { transition-delay: 0.06s !important; }
.level-card:nth-child(3) { transition-delay: 0.12s !important; }
.level-card:nth-child(4) { transition-delay: 0.18s !important; }
.level-card:nth-child(5) { transition-delay: 0.24s !important; }
.topic-pill:nth-child(2n) { transition-delay: 0.05s !important; }
.topic-pill:nth-child(3n) { transition-delay: 0.1s !important; }
</style>
`);

// ── Animate chat preview typing ───────────────────────────────────────────
function typeWriterEffect() {
  const inputEl = document.querySelector('.preview-input-area');
  if (!inputEl) return;
  const phrases = [
    'Solve ∫x²eˣ dx step by step…',
    'What is the eigenvalue decomposition of A?',
    'Explain the binomial theorem with examples…',
    'Find all critical points of f(x) = x³ − 6x…',
  ];
  let pi = 0, ci = 0, deleting = false;

  function type() {
    const phrase = phrases[pi];
    if (!deleting) {
      ci++;
      inputEl.textContent = phrase.slice(0, ci);
      if (ci === phrase.length) {
        deleting = true;
        setTimeout(type, 2200);
        return;
      }
      setTimeout(type, 55);
    } else {
      ci--;
      inputEl.textContent = phrase.slice(0, ci);
      if (ci === 0) {
        deleting = false;
        pi = (pi + 1) % phrases.length;
        setTimeout(type, 400);
        return;
      }
      setTimeout(type, 28);
    }
  }
  setTimeout(type, 1500);
}
typeWriterEffect();
