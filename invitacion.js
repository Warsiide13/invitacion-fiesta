const party = window.fiesta;
const get = (id) => document.getElementById(id);
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

document.title = `¡${party.nombre} cumple 7! · Invitación`;
document.querySelectorAll('[data-nombre]').forEach((element) => {
  element.textContent = party.nombre;
});
get('lugar').textContent = party.lugar;
get('direccion').textContent = party.direccion;
get('direccion').hidden = !party.direccion;

const partyDate = new Date(party.fecha);
const dateOptions = { timeZone: party.zonaHoraria };
if (Number.isFinite(partyDate.getTime())) {
  const date = new Intl.DateTimeFormat('es-MX', {
    ...dateOptions, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  }).format(partyDate);
  get('fecha').dateTime = party.horaPorConfirmar ? party.fecha.slice(0, 10) : party.fecha;
  get('fecha').textContent = date.charAt(0).toUpperCase() + date.slice(1);
  get('hora').textContent = party.horaPorConfirmar ? 'Hora por confirmar' : new Intl.DateTimeFormat('es-MX', {
    ...dateOptions, hour: 'numeric', minute: '2-digit', hour12: true,
  }).format(partyDate);
} else {
  get('fecha').textContent = 'Fecha por confirmar';
  get('hora').textContent = '';
}

if (/^https:\/\//i.test(party.mapa)) {
  get('mapa').href = party.mapa;
  get('mapa').hidden = false;
  if (party.mapaDeEjemplo) get('mapa-label').textContent = 'Ver ubicación de ejemplo';
}
if (/^[1-9]\d{7,14}$/.test(party.whatsapp)) {
  const message = encodeURIComponent(`¡Hola! Confirmo mi asistencia al cumpleaños de ${party.nombre}.`);
  const link = get('rsvp-link');
  link.href = `https://wa.me/${party.whatsapp}?text=${message}`;
  link.hidden = false;
}

const clock = get('clock');
const fields = ['days', 'hours', 'minutes', 'seconds'].map(get);
const countdownMessage = get('countdown-message');
if (party.horaPorConfirmar) {
  clock.classList.add('days-only');
  fields.slice(1).forEach((field) => { field.parentElement.hidden = true; });
}
function updateCountdown() {
  const remaining = Math.ceil((partyDate.getTime() - Date.now()) / 1000);
  if (!Number.isFinite(remaining) || remaining <= 0) {
    clock.hidden = true;
    countdownMessage.textContent = Number.isFinite(remaining)
      ? '¡Llegó el día de la fiesta!'
      : 'Pronto tendremos la fecha de la fiesta.';
    countdownMessage.hidden = false;
    return false;
  }
  const values = [
    party.horaPorConfirmar ? Math.ceil(remaining / 86400) : Math.floor(remaining / 86400),
    Math.floor(remaining / 3600) % 24,
    Math.floor(remaining / 60) % 60, remaining % 60,
  ];
  fields.forEach((field, index) => {
    field.textContent = String(values[index]).padStart(2, '0');
  });
  clock.hidden = false;
  return true;
}

if (updateCountdown()) {
  const timer = window.setInterval(() => {
    if (!updateCountdown()) window.clearInterval(timer);
  }, 1000);
}

const melody = get('melodia');
const musicButton = document.querySelector('.music');
const musicFeedback = get('music-feedback');
function syncMusicButton() {
  const playing = !melody.paused;
  musicButton.setAttribute('aria-pressed', String(playing));
  get('music-label').textContent = playing ? 'Pausar música' : 'Activar música';
}
async function playMusic(startAt) {
  try {
    musicFeedback.textContent = '';
    if (startAt !== undefined) melody.currentTime = startAt;
    await melody.play();
  } catch (error) {
    if (error.name !== 'AbortError') {
      musicFeedback.textContent = 'No se pudo reproducir la música. Toca Activar música para reintentar.';
    }
    syncMusicButton();
  }
}
melody.addEventListener('play', syncMusicButton);
melody.addEventListener('pause', syncMusicButton);
melody.addEventListener('error', syncMusicButton);
musicButton.addEventListener('click', () => {
  if (melody.paused) playMusic();
  else melody.pause();
});

if ('IntersectionObserver' in window) {
  const reveal = new IntersectionObserver((entries, observer) => {
    entries.forEach(({ target, isIntersecting }) => {
      if (!isIntersecting) return;
      target.classList.add('visible');
      observer.unobserve(target);
    });
  }, { threshold: .12 });
  document.documentElement.classList.add('reveal-ready');
  document.querySelectorAll('[data-reveal]').forEach((element) => reveal.observe(element));
}

const topbar = document.querySelector('.topbar');
const slideNav = document.querySelector('.slide-nav');
const slideLinks = Array.from(slideNav.querySelectorAll('a'));
const slides = slideLinks.map((link) => get(link.hash.slice(1)));
let activeSlide = 0;
let slideFrame = 0;

function queueSlideNavigation() {
  if (slideFrame) return;
  slideFrame = requestAnimationFrame(() => {
    slideFrame = 0;
    const midpoint = (topbar.getBoundingClientRect().bottom + slideNav.getBoundingClientRect().top) / 2;
    const visibleSlide = slides.findIndex((slide) => slide.getBoundingClientRect().bottom > midpoint);
    if (visibleSlide < 0 || visibleSlide === activeSlide) return;
    slideLinks[activeSlide].removeAttribute('aria-current');
    slideLinks[visibleSlide].setAttribute('aria-current', 'location');
    activeSlide = visibleSlide;
  });
}

function measureSlideControls() {
  const root = document.documentElement;
  root.style.setProperty('--header-height', `${topbar.offsetHeight}px`);
  root.style.setProperty('--nav-height', `${slideNav.offsetHeight}px`);
  queueSlideNavigation();
}

if ('ResizeObserver' in window) {
  const controls = new ResizeObserver(measureSlideControls);
  controls.observe(topbar);
  controls.observe(slideNav);
}
window.addEventListener('scroll', queueSlideNavigation, { passive: true });
window.addEventListener('resize', measureSlideControls);
window.addEventListener('pageshow', measureSlideControls);
measureSlideControls();

const colors = ['#a51852', '#e84583', '#ff8fb9', '#ffd1e3', '#fff', '#df6ca1'];
let confettiFrame = 0;
let activeBurst = null;
function clearBurst() {
  if (!confettiFrame) return;
  cancelAnimationFrame(confettiFrame);
  activeBurst.width = 0;
  activeBurst = null;
  confettiFrame = 0;
}
window.addEventListener('resize', clearBurst);

function celebrate(trigger, starlight = false, canvas = get('confetti')) {
  if (reducedMotion.matches) return;
  const paint = canvas.getContext('2d');
  if (!paint) return;
  clearBurst();
  activeBurst = canvas;
  const width = window.innerWidth;
  const height = window.innerHeight;
  const scale = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = width * scale;
  canvas.height = height * scale;
  paint.setTransform(scale, 0, 0, scale, 0, 0);
  const bounds = trigger.getBoundingClientRect();
  const originX = bounds.left + bounds.width / 2;
  const originY = bounds.top + bounds.height / 2;
  const pieces = Array.from({ length: width < 600 ? 72 : 110 }, (_, index) => ({
    angle: Math.random() * Math.PI * 1.4 - Math.PI * 1.2,
    speed: 130 + Math.random() * 420,
    twist: Math.random() * 10 - 5,
    size: 4 + Math.random() * 8,
    color: starlight && index % 3 === 0 ? '#f4ac65' : colors[index % colors.length],
    shape: index % 3,
  }));
  const start = performance.now();
  function draw(now) {
    const t = (now - start) / 1000;
    paint.clearRect(0, 0, width, height);
    if (t >= 2.2 || reducedMotion.matches) {
      confettiFrame = 0;
      activeBurst = null;
      return;
    }
    paint.globalAlpha = Math.min(1, (2.2 - t) * 1.6);
    pieces.forEach(({ angle, speed, twist, size, color, shape }) => {
      paint.save();
      paint.translate(originX + Math.cos(angle) * speed * t, originY + Math.sin(angle) * speed * t + 255 * t * t);
      paint.rotate(angle + twist * t);
      paint.fillStyle = color;
      if (starlight) {
        paint.beginPath();
        for (let point = 0; point < 8; point++) {
          const direction = point * Math.PI / 4;
          const radius = point % 2 === 0 ? size : size * .28;
          const x = Math.cos(direction) * radius;
          const y = Math.sin(direction) * radius;
          if (point === 0) paint.moveTo(x, y);
          else paint.lineTo(x, y);
        }
        paint.closePath();
        paint.fill();
      } else if (shape === 0) {
        paint.beginPath();
        paint.arc(0, 0, size / 2.3, 0, Math.PI * 2);
        paint.fill();
      } else {
        paint.fillRect(-size / 2, -size / 2, size, size / 2);
      }
      paint.restore();
    });
    confettiFrame = requestAnimationFrame(draw);
  }
  confettiFrame = requestAnimationFrame(draw);
}

const opener = get('open-invitation');
opener.addEventListener('click', () => celebrate(opener));

const ambient = get('ambient-confetti');
const motionToggle = get('motion-toggle');
const palette = ['#a83c68', '#e16d98', '#f3acc8', '#c27853', '#edc088'];
const pieces = document.createDocumentFragment();
for (let index = 0; index < 25; index++) {
  const piece = document.createElement('span');
  const duration = 10 + Math.random() * 8;
  piece.className = index % 4 === 0 ? 'ambient-piece star' : 'ambient-piece';
  piece.style.setProperty('--x', `${(index + Math.random()) * 4}%`);
  piece.style.setProperty('--size', `${4 + Math.random() * 6}px`);
  piece.style.setProperty('--duration', `${duration}s`);
  piece.style.setProperty('--delay', `${-Math.random() * duration}s`);
  piece.style.setProperty('--drift', `${Math.random() * 44 - 22}px`);
  piece.style.setProperty('--spin', `${index % 2 === 0 ? -340 : 360}deg`);
  piece.style.setProperty('--color', palette[index % palette.length]);
  pieces.appendChild(piece);
}
ambient.appendChild(pieces);

const gate = get('envelope-gate');
const envelopeTrigger = get('envelope-trigger');
let gateOpened = false;
let ambientEnabled = true;

function syncAmbient() {
  motionToggle.hidden = reducedMotion.matches;
  motionToggle.setAttribute('aria-pressed', String(ambientEnabled));
  motionToggle.title = ambientEnabled ? 'Pausar lluvia de confeti' : 'Activar lluvia de confeti';
  ambient.hidden = !gateOpened || !ambientEnabled || reducedMotion.matches;
  ambient.toggleAttribute('data-paused', document.hidden);
}

function revealInvitation() {
  if (gateOpened) return;
  gateOpened = true;
  clearBurst();
  document.documentElement.classList.remove('envelope-active', 'envelope-opening');
  document.documentElement.classList.add('invitation-open');
  gate.close();
  const destination = slides.find((slide) => `#${slide.id}` === window.location.hash) ?? slides[0];
  destination.scrollIntoView({ behavior: 'instant' });
  destination.focus({ preventScroll: true });
  syncAmbient();
  queueSlideNavigation();
}

motionToggle.addEventListener('click', () => {
  ambientEnabled = !ambientEnabled;
  syncAmbient();
});
document.addEventListener('visibilitychange', syncAmbient);
reducedMotion.addEventListener('change', () => {
  if (reducedMotion.matches && gate.classList.contains('is-opening')) revealInvitation();
  syncAmbient();
});
gate.addEventListener('cancel', (event) => event.preventDefault());
gate.addEventListener('animationend', (event) => {
  if (event.target === gate && event.animationName === 'gate-exit') revealInvitation();
});
envelopeTrigger.addEventListener('click', () => {
  playMusic(33);
  if (reducedMotion.matches) {
    revealInvitation();
    return;
  }
  celebrate(envelopeTrigger.querySelector('.envelope-seal'), true, get('envelope-sparks'));
  document.documentElement.classList.add('envelope-opening');
  gate.classList.add('is-opening');
}, { once: true });
syncAmbient();
gate.showModal();
envelopeTrigger.focus({ preventScroll: true });
window.addEventListener('load', () => {
  if (gate.open && !gate.classList.contains('is-opening')) {
    envelopeTrigger.focus({ preventScroll: true });
  }
}, { once: true });

const wishButton = get('wish-button');
const wishScene = get('wish-scene');
const wishMessage = get('wish-message');
const wishLabel = get('wish-label');
wishButton.hidden = false;
wishButton.addEventListener('click', () => {
  const madeWish = wishScene.toggleAttribute('data-wish');
  wishLabel.textContent = madeWish ? 'Volver a encender' : 'Pide un deseo';
  wishMessage.textContent = madeWish ? '¡Que tu deseo se cumpla!' : '';
  if (madeWish) celebrate(wishButton, true);
});

const activityButtons = Array.from(document.querySelectorAll('.activities button'));
const activityImages = Array.from(get('activity-images').querySelectorAll('img'));
let selectedActivity = 0;
activityButtons.forEach((button, index) => {
  button.addEventListener('click', () => {
    if (index === selectedActivity) return;
    activityButtons[selectedActivity].setAttribute('aria-pressed', 'false');
    activityImages[selectedActivity].classList.remove('is-selected');
    button.setAttribute('aria-pressed', 'true');
    activityImages[index].classList.add('is-selected');
    selectedActivity = index;
  });
});

const confettiButton = get('confetti-button');
confettiButton.addEventListener('click', () => {
  const feedback = get('confetti-feedback');
  if (reducedMotion.matches) {
    feedback.classList.remove('sr-only');
    feedback.textContent = '¡Que viva la cumpleañera!';
    return;
  }
  celebrate(confettiButton);
  confettiButton.classList.add('confetti-pulse');
});
confettiButton.addEventListener('animationend', () => confettiButton.classList.remove('confetti-pulse'));
