const adventureStatus = get('adventure-status');
const roomButton = get('room-button');
const roomDialog = get('room-dialog');
const roomLight = get('room-light');

roomButton.addEventListener('click', () => roomDialog.showModal());
roomDialog.addEventListener('close', () => roomButton.focus({ preventScroll: true }));
roomLight.addEventListener('click', () => {
  const isNight = document.documentElement.toggleAttribute('data-night');
  roomLight.setAttribute('aria-pressed', String(isNight));
  roomLight.textContent = isNight ? 'Modo día' : 'Modo noche';
  adventureStatus.textContent = isNight ? 'Modo noche activado' : 'Modo día activado';
});

document.querySelectorAll('[data-turntable]').forEach((table) => {
  const limit = table.dataset.turntable === 'cake' ? Infinity : 34;
  const step = limit === Infinity ? 45 : 17;
  const controls = table.nextElementSibling;
  let angle = 0;
  let gesture = null;
  let suppressClick = false;

  function turn(value) {
    angle = Math.min(limit, Math.max(-limit, value));
    table.style.setProperty('--turn', `${angle}deg`);
    table.style.setProperty('--counter-turn', `${-angle}deg`);
  }

  table.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    suppressClick = false;
    gesture = { id: event.pointerId, start: event.clientX, angle };
  });
  table.addEventListener('pointermove', (event) => {
    if (gesture?.id !== event.pointerId) return;
    const distance = event.clientX - gesture.start;
    if (Math.abs(distance) < 7 && !suppressClick) return;
    if (!suppressClick) {
      suppressClick = true;
      table.setPointerCapture(event.pointerId);
      table.classList.add('is-dragging');
    }
    turn(gesture.angle + distance * .57);
  });
  function finishTurn(event) {
    if (gesture?.id !== event.pointerId || (event.type === 'lostpointercapture' && event.target !== table)) return;
    table.classList.remove('is-dragging');
    gesture = null;
  }
  table.addEventListener('pointerup', finishTurn);
  table.addEventListener('pointercancel', finishTurn);
  table.addEventListener('lostpointercapture', finishTurn);
  table.addEventListener('click', (event) => {
    if (!suppressClick || event.detail === 0) return;
    event.preventDefault();
    event.stopPropagation();
    suppressClick = false;
  }, true);
  controls.querySelectorAll('[data-turn]').forEach((button) => {
    button.addEventListener('click', () => turn(angle + step * Number(button.dataset.turn)));
  });
});

const cakeSides = document.querySelector('.cake-sides');
const sprinkleColors = ['#be2a40', '#3077b8', '#e7a616', '#3d8857'];
for (let face = 0; face < 18; face++) {
  const panel = document.createElement('span');
  panel.className = 'cake-panel';
  panel.style.setProperty('--face', `${face * 20}deg`);
  panel.style.setProperty('--sprinkle', sprinkleColors[face % sprinkleColors.length]);
  cakeSides.appendChild(panel);
}

let soundContext;
const soundNotes = {
  launch: [190, 320, 690],
  box: [425, 275, 510],
  star: [660, 880, 1175],
};
async function playAdventureSound(effect) {
  if (melody.paused || melody.muted) return;
  const AudioEngine = window.AudioContext || window.webkitAudioContext;
  if (!AudioEngine) return;
  try {
    soundContext ??= new AudioEngine();
    if (soundContext.state === 'suspended') await soundContext.resume();
    if (melody.paused) return;
    soundNotes[effect].forEach((frequency, index) => {
      const note = soundContext.createOscillator();
      const volume = soundContext.createGain();
      const start = soundContext.currentTime + index * .073;
      note.type = 'sine';
      note.frequency.value = frequency;
      volume.gain.setValueAtTime(.0001, start);
      volume.gain.exponentialRampToValueAtTime(.085, start + .016);
      volume.gain.exponentialRampToValueAtTime(.0001, start + .16);
      note.connect(volume).connect(soundContext.destination);
      note.start(start);
      note.stop(start + .17);
    });
  } catch {
    // Web Audio can be unavailable or blocked while HTML audio still works.
  }
}
boxButton.addEventListener('click', () => playAdventureSound('box'));
collectibleStars.forEach((star) => star.addEventListener('click', () => playAdventureSound('star'), { once: true }));

const launchButton = get('launch-buzz');
const mapLink = get('mapa');
launchButton.hidden = mapLink.hidden;
launchButton.addEventListener('click', async () => {
  playAdventureSound('launch');
  if (!reducedMotion.matches) {
    launchButton.disabled = true;
    const figure = launchButton.closest('figure');
    const pilot = figure.querySelector('.scene-character');
    const launch = pilot.getBoundingClientRect();
    const destination = mapLink.getBoundingClientRect();
    const rocket = document.createElement('div');
    const image = pilot.cloneNode();
    image.className = '';
    image.alt = '';
    rocket.className = 'rocket-effect';
    rocket.setAttribute('aria-hidden', 'true');
    rocket.appendChild(image);
    rocket.style.left = `${launch.left}px`;
    rocket.style.top = `${launch.top}px`;
    rocket.style.width = `${Math.min(76, launch.width)}px`;
    document.body.appendChild(rocket);
    const x = destination.left + destination.width / 2 - launch.left - rocket.offsetWidth / 2;
    const y = destination.top - launch.top;
    try {
      await rocket.animate([
        { transform: 'translate(0, 0) rotate(0)', opacity: 1 },
        { transform: `translate(${x * .37}px, -58px) rotate(18deg)`, offset: .43 },
        { transform: `translate(${x}px, ${y}px) rotate(-8deg) scale(.63)`, opacity: .28 },
      ], { duration: 850, easing: 'cubic-bezier(.22,.61,.32,1)' }).finished;
    } finally {
      rocket.remove();
      launchButton.disabled = false;
    }
  }
  if (document.documentElement.dataset.station !== 'fiesta') return;
  mapLink.scrollIntoView({ behavior: 'instant', block: 'nearest' });
  mapLink.focus({ preventScroll: true });
  adventureStatus.textContent = 'Buzz llegó al botón Cómo llegar.';
  celebrate(mapLink, true);
});

const rsvpDialog = get('rsvp-dialog');
const rsvpForm = get('rsvp-form');
const rsvpLink = get('rsvp-link');
const guestName = get('guest-name');
const guestCount = get('guest-count');
rsvpLink.addEventListener('click', (event) => {
  event.preventDefault();
  rsvpDialog.showModal();
  guestName.focus();
});
rsvpDialog.addEventListener('close', () => rsvpLink.focus({ preventScroll: true }));
rsvpForm.addEventListener('submit', (event) => {
  const name = guestName.value.trim();
  if (!name) {
    event.preventDefault();
    guestName.setCustomValidity('Escribe tu nombre.');
    guestName.reportValidity();
    return;
  }
  const count = guestCount.valueAsNumber;
  const detail = count === 0 ? 'Iré sin acompañantes.' : `Iré con ${count} acompañante${count === 1 ? '' : 's'}.`;
  const destination = new URL(rsvpLink.href);
  rsvpForm.action = destination.origin + destination.pathname;
  get('guest-message').value = `¡Hola! Soy ${name}. Confirmo mi asistencia al cumpleaños de ${party.nombre}. ${detail}`;
});
guestName.addEventListener('input', () => guestName.setCustomValidity(''));

function createDownloadCanvas(width, height) {
  const surface = document.createElement('canvas');
  surface.width = width;
  surface.height = height;
  return surface;
}

function canvasStar(context, x, y, size) {
  context.beginPath();
  for (let point = 0; point < 10; point++) {
    const angle = point * Math.PI / 5 - Math.PI / 2;
    const radius = point % 2 === 0 ? size : size * .48;
    context.lineTo(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
  }
  context.closePath();
}

function downloadImage(blob, name) {
  if (!blob) {
    adventureStatus.textContent = 'No se pudo preparar la imagen. Intenta de nuevo.';
    return;
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30000);
}

get('coloring-download').addEventListener('click', () => {
  const page = createDownloadCanvas(1240, 1754);
  const pen = page.getContext('2d');
  pen.fillStyle = '#fff';
  pen.fillRect(0, 0, page.width, page.height);
  pen.strokeStyle = '#111';
  pen.lineWidth = 9;
  pen.lineJoin = 'round';
  pen.lineCap = 'round';
  pen.textAlign = 'center';
  pen.beginPath();
  pen.roundRect(64, 64, 1112, 1626, 42);
  pen.stroke();
  pen.font = '900 76px sans-serif';
  pen.lineWidth = 3;
  pen.strokeText(party.nombre, 620, 227, 1000);
  pen.font = '900 520px sans-serif';
  pen.lineWidth = 10;
  pen.strokeText('7', 620, 897);
  [[320, 415, 77], [936, 399, 74], [224, 700, 70], [1000, 700, 69], [385, 1000, 54], [855, 1000, 54]].forEach(([x, y, size]) => {
    canvasStar(pen, x, y, size);
    pen.stroke();
  });
  pen.beginPath();
  pen.moveTo(397, 1263);
  pen.quadraticCurveTo(416, 1109, 503, 1064);
  pen.quadraticCurveTo(593, 1107, 609, 1263);
  pen.lineTo(581, 1390);
  pen.lineTo(425, 1390);
  pen.closePath();
  pen.moveTo(406, 1280);
  pen.quadraticCurveTo(346, 1319, 354, 1434);
  pen.lineTo(429, 1384);
  pen.moveTo(602, 1280);
  pen.quadraticCurveTo(660, 1319, 652, 1434);
  pen.lineTo(578, 1384);
  pen.moveTo(458, 1420);
  pen.quadraticCurveTo(478, 1525, 503, 1569);
  pen.quadraticCurveTo(528, 1525, 550, 1420);
  pen.stroke();
  pen.beginPath();
  pen.arc(503, 1219, 43, 0, Math.PI * 2);
  pen.stroke();
  [[780, 1160], [910, 1320], [743, 1470]].forEach(([x, y], index) => {
    pen.beginPath();
    pen.roundRect(x, y, 126, 126, 16);
    pen.stroke();
    pen.font = '900 76px sans-serif';
    pen.lineWidth = 3;
    pen.strokeText('TOY'[index], x + 63, y + 90);
    pen.lineWidth = 9;
  });
  page.toBlob((blob) => downloadImage(blob, 'idnara-lamina-para-colorear.png'), 'image/png');
});

get('memory-download').addEventListener('click', () => {
  const encoded = window.idnaraMemoryCard;
  if (!encoded) {
    adventureStatus.textContent = 'El recuerdo no está disponible.';
    return;
  }
  const bytes = Uint8Array.from(atob(encoded), (character) => character.charCodeAt(0));
  downloadImage(new Blob([bytes], { type: 'image/jpeg' }), 'idnara-insignia-amigo-fiel.jpg');
});

