let ball;
const SOUND_CHOICES = [
  {
    id: "twinkle",
    name: "Twinkle Twinkle Little Star",
    notes: ["C4", "C4", "G4", "G4", "A4", "A4", "G4", "F4", "E4", "D4", "C4", "C4", "G4", "G4", "A4", "A4", "G4", "F4", "E4", "D4", "C4", "C4", "G4", "G4", "A4", "A4", "G4", "F4", "E4", "D4", "C4"]
  },
  {
    id: "jingle",
    name: "Jingle Bells",
    notes: ["E4", "E4", "E4", "E4", "E4", "E4", "E4", "G4", "C4", "D4", "E4", "F4", "F4", "F4", "F4", "F4", "E4", "E4", "E4", "E4", "D4", "D4", "E4", "D4", "G4"]
  },
  {
    id: "fifth",
    name: "Symphony No. 5",
    notes: ["G4", "G4", "G4", "D#4", null, "G4", "G4", "G4", "D#4", null, "F4", "F4", "F4", "D4", null, "E4", "E4", "E4", "C4"]
  },
  {
    id: "elise",
    name: "Für Elise",
    notes: ["E5", "D#5", "E5", "D#5", "E5", "B4", "D5", "C5", "A4", null, "C4", "E4", "A4", "B4", null, "E4", "G#4", "B4", "C5", null, "E4", "E5", "D#5"]
  },
  {
    id: "ode",
    name: "Ode to Joy",
    notes: ["E4", "E4", "F4", "G4", "G4", "F4", "E4", "D4", "C4", "C4", "D4", "E4", "E4", "D4", "D4"]
  },
  {
    id: "mary",
    name: "Mary Had a Little Lamb",
    notes: ["E4", "D4", "C4", "D4", "E4", "E4", "E4", "D4", "D4", "D4", "E4", "G4", "G4", "E4", "D4", "C4", "D4", "E4", "E4", "E4", "E4", "D4", "D4", "E4", "D4", "C4"]
  },
  {
    id: "chona",
    name: "La Chona",
    notes: [
      "G4", "B4", "F5",
      "G4", "B4", "D5", "E5", "D5", "E5", "D5", "E5", "D5", "E5", "D5", "E5", "D5",
      "G4", "B4", "D5", "E5", "D5", "E5", "D5", "E5", "D5", "E5", "D5", "E5", "D5",
      "G4", "B4", "F5"
    ]
  },
  {
    id: "resaka",
    name: "La Resaka",
    notes: ["C5", "D5", "B4", "C5", "C5", "D5", "B4", "C5", "C5", "D5", "B4", "C5", "C5", "D5", "B4", "C5"]
  },
  {
    id: "imagine",
    name: "Imagine",
    notes: [
      "G4", "G4", "G4", "G4", "B4", "B4", "A4",
      "G4", "G4", "G4", "G4", "B4", "B4", "A4",
      "G4", "G4", "B4", "B4", "A4",
      "G4", "G4", "G4", "B4", "B4", "A4",
      "A4", "C5", "A4", "C5", "E5", "E5", "D5", "C5", "A4",
      "B4", "B4", "B4", "C5", "D5", "E5", "G5", "E5", "D5", "C5",
      "A4", "C5", "B4", "C5", "B4", "A4", "A4", "B4", "C5", "C5",
      "A4", "C5", "B4", "B4", "A4", "A4", "E4",
      "A4", "A4", "C5", "B4", "C5", "B4", "A4", "B4", "C5", "C5", "A4", "G4",
      "C5", "C5", "D5", "E5", "D5", "C5", "D5", "E5", "C5", "C5"
    ]
  },
  {
    id: "amorfoda",
    name: "Amorfoda",
    notes: [
      "E5", "D5", "C5", "D5", "E5", "D5", "C5", "D5", "E5",
      "G5", "E5", "D5",
      "E5", "D5", "E5", "G4",
      "E5", "D5", "E5", "D5", "E5", "D5", "E5", "C5",
      "E5", "D5", "E5", "D5",
      "E5", "D5", "E5", "C5",
      "D5", "D5", "C5",
      "E5", "D5", "C5", "D5", "E5", "D5", "C5", "D5", "E5",
      "G5", "E5", "D5",
      "E5", "D5", "E5", "G4",
      "E5", "D5", "E5", "D5",
      "E5", "D5", "E5", "C5",
      "E5", "D5", "E5", "D5", "E5", "D5", "E5", "C5",
      "E5", "E5", "E5", "E5", "E5", "E5", "G5", "E5", "E5", "E5", "E5", "E5", "E5",
      "E5", "G5", "E5", "E5", "D5", "E5", "D5", "E5", "D5", "E5", "D5", "E5", "D5", "E5", "D5", "E5", "D5",
      "E5", "E5", "E5", "G5", "E5", "D5", "D5", "D5", "D5", "D5", "D5", "D5", "D5", "G5", "E5",
      "D5", "D5", "D5", "D5", "D5", "D5", "D5", "D5", "D5", "D5", "D5", "D5", "D5", "G5", "E5",
      "E4", "C5", "A4", "C5", "A4", "C5", "A4",
      "C5", "A4", "C5", "A4", "E5", "C5",
      "A4", "A4", "C5", "A4", "C5", "A4", "C5", "A4",
      "C5", "A4", "E5", "C5",
      "E5", "G5", "E5", "D5", "D5", "C5",
      "D5", "C5", "D5", "C5", "E5", "C5",
      "E5", "G5", "E5", "D5", "D5", "C5",
      "D5", "C5", "D5", "C5", "E5", "C5",
      "A4", "C5", "A4", "C5", "A4", "C5", "C5",
      "A4", "A4", "A4", "A4", "A4", "A4", "A4", "A4",
      "C5", "A4", "C5", "A4", "C5", "A4",
      "C5", "A4", "C5", "A4", "A4", "A4",
      "A4", "A4", "A4", "G4", "A4", "G4", "A4",
      "A4", "A4", "A4", "A4", "A4", "A4", "A4",
      "A4", "A4", "A4", "A4", "A4", "A4", "A4", "A4", "A4", "A4",
      "A4", "A4", "A4", "A4", "A4",
      "E5", "D5", "C5", "D5", "C5", "D5", "C5", "E5", "C5",
      "A4", "A4", "A4", "A4", "A4", "A4", "A4", "A4", "A4", "A4",
      "E5", "D5", "D5", "C5", "E5", "C5",
      "A4", "D5", "C5", "D5", "C5", "D5", "C5", "E5", "C5",
      "A4", "A4", "A4", "A4", "A4", "A4", "A4", "A4", "A4",
      "A4", "A4", "A4", "E5", "D5",
      "C5", "D5", "C5", "D5", "C5", "D5", "G5", "E5",
      "E5", "D5", "D5", "C5", "D5", "C5",
      "A4", "A4", "A4", "A4", "A4", "A4", "A4", "A4", "A4", "A4",
      "E5", "D5", "D5", "C5", "D5", "C5",
      "D5", "C5", "D5", "D5", "C5", "D5", "D5", "C5",
      "D5", "C5", "E5", "D5",
      "C5", "C5", "C5", "C5", "C5",
      "C5", "B4", "C5", "B4", "C5", "B4", "C5", "B4",
      "C5", "B4", "C5", "B4", "C5",
      "E5", "D5", "C5", "D5", "E5", "D5", "C5", "D5", "E5",
      "G5", "E5", "D5",
      "E5", "D5", "E5", "G4",
      "E5", "D5", "E5", "D5", "E5", "D5", "E5", "C5",
      "E5", "D5", "E5", "D5", "E5", "D5", "E5", "C5",
      "D5", "D5", "C5"
    ]
  },
  {
    id: "dtmf",
    name: "DtMF",
    notes: [
      "E4", "G4", "E4", "F#4", "E4", "E4", "G4", "E4", "F#4", "E4", "E4", "G4", "E4", "F#4", "E4", "F#4", "G4",
      "B3", "F#4", "B3", "E4", "B3", "B3", "F#4", "B3", "E4", "B3", "B3", "F#4", "B3", "E4", "B3", "E4", "B3", "F#4", "G4",
      "E4", "G4", "E4", "F#4", "E4", "E4", "G4", "E4", "F#4", "E4", "E4", "G4", "E4", "F#4", "E4", "F#4", "G4",
      "B3", "F#4", "B3", "E4", "B3", "B3", "F#4", "B3", "E4", "B3", "B3", "F#4", "B3", "E4", "B3", "E4", "B3", "F#4", "G4"
    ]
  },
  {
    id: "lacancion",
    name: "LA CANCIÓN",
    notes: [
      "G4", "G4", "D5", "B4", "A4", "A4", "G4",
      "G4", "G4", "D5", "B4", "A4", "A4", "G4",
      "G4", "G4", "D5", "B4", "A4", "A4", "G4",
      "G4", "G4", "D5", "B4", "A4", "A4", "G4"
    ]
  },
  {
    id: "yoperreo",
    name: "Yo Perreo Sola",
    notes: [
      "B4", "E5", "B5", "C5", "B4", "G4", "A4", "F#4",
      "B4", "E5", "B5", "C5", "B4", "G4", "A4", "F#4",
      "B4", "E5", "B5", "C5", "B4", "G4", "A4", "F#4",
      "B4", "E5", "B5", "C5", "B4", "G4", "A4", "F#4"
    ]
  },
  {
    id: "sonidito",
    name: "El Sonidito",
    notes: [
      "C6", "C6", "C6", "G5", "A#5", "G5",
      "C6", "C6", "C6", "G5", "A#5", "G5",
      "C6", "C6", "C6", "G5", "A#5", "G5",
      "C6", "C6", "C6", "G5", "A#5", "G5"
    ]
  }
];
let soundChoice = 0;
let sequenceIndex = 0;
const RAINBOW = [
  [255, 0, 0],
  [255, 140, 0],
  [255, 230, 0],
  [0, 190, 70],
  [0, 90, 255],
  [75, 0, 160],
  [160, 40, 220]
];
const BOUNCE_COLORS = [];
for (let i = 0; i < RAINBOW.length; i++) {
  const current = RAINBOW[i];
  const next = RAINBOW[(i + 1) % RAINBOW.length];
  BOUNCE_COLORS.push(current);
  BOUNCE_COLORS.push([
    Math.round((current[0] + next[0]) / 2),
    Math.round((current[1] + next[1]) / 2),
    Math.round((current[2] + next[2]) / 2)
  ]);
}
let colorIndex = 0;
let circleRadius;
let circleX;
let circleY;
let radiusT = 0.78;
let radiusHit = null;
let draggingRadius = false;
let soundPrevHit = null;
let soundNextHit = null;
let started = false;
let clearFrame = false;
let audioCtx = null;
let masterGain = null;
let audioAnalyser = null;
let recordDest = null;
let recordKeep = null;

const BASE_SPEED = 20;
const MIN_SPEED = 16;
const MAX_SPEED = 24;
const MAX_ANGLE_JITTER = 0.18;

function phoneLayout() {
  return width < 560 || height >= width * 1.55;
}

function uiScale() {
  return phoneLayout() ? constrain(width / 390, 1.05, 2.4) : 1;
}

function getFrequency(note) {
  let notes = ["A", "A#", "B", "C", "C#", "D", "D#", "E", "F", "F#", "G", "G#"];
  let baseFrequencies = [440, 466.1638, 493.8833, 261.6256, 277.1826, 293.6648, 311.127, 329.6276, 349.2282, 369.9944, 391.9954, 415.3047];
  let octave = parseInt(note.slice(-1));
  let noteIndex = notes.indexOf(note.slice(0, -1));
  if (noteIndex === -1) return 440;
  let baseFrequency = baseFrequencies[noteIndex];
  return baseFrequency * Math.pow(2, (octave - 4) / 12);
}

function currentNotes() {
  return SOUND_CHOICES[soundChoice].notes;
}

function setup() {
  createCanvas(window.innerWidth, window.innerHeight);
  ClipRecorder.configure({
    fileBase: "circle-bounce-music",
    title: "Circle Bounce Music",
    light: false,
    outlineControls: true,
    iconStop: true,
    attachAudio: attachRecordAudio
  });
  ensureAudio();
  layoutCircle();
  ball = {
    x: circleX,
    y: circleY + Math.min(150, circleRadius * 0.35),
    radius: ballRadius(),
    speedX: BASE_SPEED,
    speedY: 0,
    color: BOUNCE_COLORS[0]
  };
}

function ballRadius() {
  return constrain(circleRadius * 0.055, 10, 22);
}

function controlReserve() {
  const s = uiScale();
  const link = phoneLayout() ? Math.round(36 * s) : 34;
  const start = phoneLayout() ? Math.round(56 * s) : 48;
  const picker = phoneLayout() ? Math.round(52 * s) : 44;
  const slider = phoneLayout() ? Math.round(42 * s) : 34;
  return link + start + picker + slider + Math.round(28 * s);
}

function songLabelGap() {
  const s = uiScale();
  return phoneLayout() ? Math.round(42 * s) : 34;
}

function radiusBounds() {
  const reserve = controlReserve() + songLabelGap();
  const topSafe = phoneLayout() ? Math.round(64 * uiScale()) : 56;
  const playH = Math.max(160, height - reserve - topSafe);
  const maxR = Math.max(52, Math.min(width / 2 - 28, playH / 2 - 8));
  const minR = Math.max(48, Math.min(maxR - 8, maxR * 0.42));
  return { reserve: reserve, topSafe: topSafe, playH: playH, maxR: maxR, minR: minR };
}

function layoutCircle() {
  const fit = radiusBounds();
  circleRadius = fit.minR + (fit.maxR - fit.minR) * radiusT;
  circleX = width / 2;
  circleY = fit.topSafe + fit.playH / 2;
  if (ball) ball.radius = ballRadius();
}

function applyRadiusT(next) {
  const t = constrain(next, 0, 1);
  if (Math.abs(t - radiusT) < 0.0001) return;
  const prevX = circleX;
  const prevY = circleY;
  const prevR = circleRadius;
  radiusT = t;
  layoutCircle();
  clearFrame = true;
  if (ball && prevR > 0) {
    const scale = circleRadius / prevR;
    ball.x = circleX + (ball.x - prevX) * scale;
    ball.y = circleY + (ball.y - prevY) * scale;
    ball.radius = ballRadius();
  }
  keepBallInCircle();
}

function setRadiusFromX(x) {
  if (!radiusHit) return;
  applyRadiusT((x - radiusHit.x) / radiusHit.w);
}

function hitRadiusSlider(x, y) {
  if (!radiusHit || started) return false;
  const pad = 8;
  return x >= radiusHit.x - pad && x <= radiusHit.x + radiusHit.w + pad && y >= radiusHit.y && y <= radiusHit.y + radiusHit.h;
}

function hitRect(hit, x, y) {
  if (!hit) return false;
  return x >= hit.x && x <= hit.x + hit.w && y >= hit.y && y <= hit.y + hit.h;
}

function fitCanvas() {
  const nextW = Math.max(1, window.innerWidth || windowWidth);
  const nextH = Math.max(1, window.innerHeight || windowHeight);
  if (width !== nextW || height !== nextH) {
    resizeCanvas(nextW, nextH);
    layoutCircle();
    keepBallInCircle();
  }
}

function keepBallInCircle() {
  if (!ball) return;
  const dx = ball.x - circleX;
  const dy = ball.y - circleY;
  const distance = sqrt(dx * dx + dy * dy);
  const maxDist = Math.max(1, circleRadius - ball.radius);
  if (distance > maxDist && distance > 0) {
    ball.x = circleX + (dx / distance) * maxDist;
    ball.y = circleY + (dy / distance) * maxDist;
  }
}

function ensureAudio() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx || audioCtx) return;
  try {
    audioCtx = new Ctx();
  } catch (err) {
    audioCtx = null;
    return;
  }
  masterGain = audioCtx.createGain();
  masterGain.gain.value = 1;
  audioAnalyser = audioCtx.createAnalyser();
  audioAnalyser.fftSize = 2048;
  masterGain.connect(audioAnalyser);
  audioAnalyser.connect(audioCtx.destination);
  ensureRecordAudio();
}

function ensureRecordAudio() {
  if (!audioCtx || !masterGain || recordDest) return;
  recordDest = audioCtx.createMediaStreamDestination();
  masterGain.connect(recordDest);
  recordKeep = audioCtx.createConstantSource();
  const silent = audioCtx.createGain();
  silent.gain.value = 0;
  recordKeep.connect(silent);
  silent.connect(recordDest);
  recordKeep.start();
}

function unlockAudio() {
  ensureAudio();
  if (audioCtx && audioCtx.state === "suspended") {
    audioCtx.resume().catch(function () {});
  }
}

function attachRecordAudio(stream) {
  unlockAudio();
  ensureRecordAudio();
  if (!recordDest) return;
  recordDest.stream.getAudioTracks().forEach(function (track) {
    stream.addTrack(track);
  });
}

function startBounce() {
  unlockAudio();
  started = true;
  draggingRadius = false;
}

function cycleSound(step) {
  soundChoice = (soundChoice + step + SOUND_CHOICES.length) % SOUND_CHOICES.length;
  sequenceIndex = 0;
  previewSound();
}

function previewSound() {
  unlockAudio();
  if (!audioCtx) return;
  const play = function () {
    if (!audioCtx || audioCtx.state !== "running" || started) return;
    const note = currentNotes()[0];
    if (note) playNote(note);
  };
  if (audioCtx.state === "suspended") audioCtx.resume().then(play).catch(function () {});
  else play();
}

function currentSpeed() {
  return sqrt(ball.speedX * ball.speedX + ball.speedY * ball.speedY);
}

function setSpeed(speed) {
  let mag = currentSpeed();
  if (mag < 0.0001) {
    ball.speedX = speed;
    ball.speedY = 0;
    return;
  }
  let scale = speed / mag;
  ball.speedX *= scale;
  ball.speedY *= scale;
}

function applyBounceRandomness() {
  let speed = currentSpeed();
  let angle = atan2(ball.speedY, ball.speedX);
  angle += random(-MAX_ANGLE_JITTER, MAX_ANGLE_JITTER);
  speed *= random(0.94, 1.06);
  speed = constrain(speed, MIN_SPEED, MAX_SPEED);
  ball.speedX = cos(angle) * speed;
  ball.speedY = sin(angle) * speed;
}

function keepBallInside(nx, ny) {
  let maxDist = circleRadius - ball.radius;
  ball.x = circleX + nx * maxDist;
  ball.y = circleY + ny * maxDist;

  let outward = ball.speedX * nx + ball.speedY * ny;
  if (outward > 0) {
    ball.speedX -= 2 * outward * nx;
    ball.speedY -= 2 * outward * ny;
  }

  let inward = -(ball.speedX * nx + ball.speedY * ny);
  if (inward < 3) {
    ball.speedX -= nx * (3 - inward);
    ball.speedY -= ny * (3 - inward);
  }

  setSpeed(constrain(currentSpeed(), MIN_SPEED, MAX_SPEED));
}

function drawRadiusSlider() {
  radiusHit = null;
  if (started) return;

  const phone = phoneLayout();
  const s = uiScale();
  const size = phone ? Math.round(20 * s) : 16;
  const rowH = phone ? Math.round(36 * s) : 28;
  const knob = phone ? Math.round(22 * s) : 16;
  const anchor = soundPrevHit ? soundPrevHit.y : height - controlReserve();
  const y = anchor - rowH - Math.round(8 * s);
  const label = "Radius";
  textSize(size);
  const labelW = textWidth(label);
  const gap = Math.round(12 * s);
  const trackW = Math.min(width - labelW - gap - Math.round(36 * s), Math.round((phone ? 220 : 200) * s));
  const total = labelW + gap + trackW;
  const left = width / 2 - total / 2;
  const trackX = left + labelW + gap;
  const trackY = y + rowH / 2;
  radiusHit = { x: trackX, y: y, w: trackW, h: rowH };

  noStroke();
  fill(255);
  textAlign(LEFT, CENTER);
  textSize(size);
  text(label, left, trackY);

  const trackH = phone ? Math.round(8 * s) : 6;
  noFill();
  stroke(255);
  strokeWeight(2);
  rect(trackX, trackY - trackH / 2, trackW, trackH, trackH / 2);
  noStroke();
  fill(255);
  rect(trackX, trackY - trackH / 2, Math.max(trackH, trackW * radiusT), trackH, trackH / 2);
  circle(trackX + trackW * radiusT, trackY, knob);
}

function drawSongName() {
  const phone = phoneLayout();
  const s = uiScale();
  let size = phone ? Math.round(22 * s) : 18;
  const label = SOUND_CHOICES[soundChoice].name;
  textSize(size);
  const maxW = width - Math.round(28 * s);
  while (textWidth(label) > maxW && size > 12) {
    size -= 1;
    textSize(size);
  }
  const y = Math.min(circleY + circleRadius + Math.round(10 * s), height - controlReserve() - size - 4);
  noStroke();
  fill(255);
  textAlign(CENTER, TOP);
  text(label, width / 2, y);
}

function drawSoundPicker() {
  soundPrevHit = null;
  soundNextHit = null;
  if (started) return;

  const phone = phoneLayout();
  const s = uiScale();
  let size = phone ? Math.round(20 * s) : 16;
  const btn = phone ? Math.round(40 * s) : 32;
  const snap = ClipRecorder.snapshot();
  const anchor = snap.startHit ? snap.startHit.y : height - Math.round(90 * s);
  const y = anchor - btn - Math.round(12 * s);
  const label = SOUND_CHOICES[soundChoice].name;
  textSize(size);
  const maxLabelW = width - btn * 2 - Math.round(48 * s);
  while (textWidth(label) > maxLabelW && size > 11) {
    size -= 1;
    textSize(size);
  }
  const labelW = Math.min(Math.max(textWidth(label), 120 * s), maxLabelW);
  const gap = Math.round(10 * s);
  const total = btn + gap + labelW + gap + btn;
  const left = width / 2 - total / 2;

  soundPrevHit = { x: left, y: y, w: btn, h: btn };
  soundNextHit = { x: left + btn + gap + labelW + gap, y: y, w: btn, h: btn };

  noFill();
  stroke(255);
  strokeWeight(2);
  rect(soundPrevHit.x, soundPrevHit.y, btn, btn, btn / 2);
  rect(soundNextHit.x, soundNextHit.y, btn, btn, btn / 2);
  noStroke();
  fill(255);
  textAlign(CENTER, CENTER);
  textSize(phone ? Math.round(22 * s) : 18);
  text("‹", soundPrevHit.x + btn / 2, soundPrevHit.y + btn / 2);
  text("›", soundNextHit.x + btn / 2, soundNextHit.y + btn / 2);
  textSize(size);
  text(label, width / 2, y + btn / 2);
}

function draw() {
  fitCanvas();
  if (ClipRecorder.isLive() && !started) startBounce();
  if (clearFrame) {
    background(0);
    clearFrame = false;
  } else {
    background(0, 10);
  }
  if (started) {
    noStroke();
    fill(0);
    rect(0, height - controlReserve(), width, controlReserve());
  }

  noFill();
  stroke(255);
  strokeWeight(Math.max(8, circleRadius * 0.045));
  ellipse(circleX, circleY, circleRadius * 2);

  if (started) {
    ball.x += ball.speedX;
    ball.y += ball.speedY;

    let dx = ball.x - circleX;
    let dy = ball.y - circleY;
    let distance = sqrt(dx * dx + dy * dy);

    if (distance + ball.radius > circleRadius) {
      let nx = dx / distance;
      let ny = dy / distance;
      let dotProduct = ball.speedX * nx + ball.speedY * ny;

      ball.speedX = ball.speedX - 2 * dotProduct * nx;
      ball.speedY = ball.speedY - 2 * dotProduct * ny;

      applyBounceRandomness();
      keepBallInside(nx, ny);
      colorIndex = (colorIndex + 1) % BOUNCE_COLORS.length;
      ball.color = BOUNCE_COLORS[colorIndex];

      let currentNote = playNextNote();
      if (currentNote) {
        fill(255);
        noStroke();
        textAlign(CENTER, CENTER);
        textSize(16);
        let textX = circleX + (circleRadius + 20) * cos(atan2(dy, dx));
        let textY = circleY + (circleRadius + 20) * sin(atan2(dy, dx));
        textX = constrain(textX, 16, width - 16);
        textY = constrain(textY, 16, circleY + circleRadius - 4);
        text(currentNote, textX, textY);
      }
    }
  }

  fill(ball.color[0], ball.color[1], ball.color[2]);
  noStroke();
  ellipse(ball.x, ball.y, ball.radius * 2);
  ClipRecorder.draw();
  drawSongName();
  drawSoundPicker();
  drawRadiusSlider();
}

function pressControls(x, y) {
  unlockAudio();
  if (!started) {
    if (hitRect(soundPrevHit, x, y)) {
      cycleSound(-1);
      return true;
    }
    if (hitRect(soundNextHit, x, y)) {
      cycleSound(1);
      return true;
    }
    if (hitRadiusSlider(x, y)) {
      draggingRadius = true;
      setRadiusFromX(x);
      return true;
    }
  }
  return ClipRecorder.press(x, y);
}

function mousePressed() {
  pressControls(mouseX, mouseY);
}

function mouseDragged() {
  if (draggingRadius) setRadiusFromX(mouseX);
}

function mouseReleased() {
  draggingRadius = false;
}

function touchStarted() {
  pressControls(mouseX, mouseY);
  return false;
}

function touchMoved() {
  if (draggingRadius) {
    setRadiusFromX(mouseX);
    return false;
  }
  return false;
}

function touchEnded() {
  draggingRadius = false;
  return false;
}

function windowResized() {
  resizeCanvas(window.innerWidth, window.innerHeight);
  layoutCircle();
  keepBallInCircle();
}

function playNote(note) {
  if (!note || !audioCtx || audioCtx.state !== "running") return;
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  osc.type = "sine";
  osc.frequency.setValueAtTime(getFrequency(note), now);
  const gain = audioCtx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.42, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
  osc.connect(gain);
  gain.connect(masterGain);
  osc.start(now);
  osc.stop(now + 0.48);
}

function playNextNote() {
  const notes = currentNotes();
  const note = notes[sequenceIndex % notes.length];
  sequenceIndex++;
  if (!note) return "";
  if (!audioCtx || audioCtx.state !== "running") {
    unlockAudio();
    return note;
  }
  playNote(note);
  return note;
}

window.__musicBounce = function () {
  let peak = 0;
  if (audioAnalyser) {
    const data = new Float32Array(audioAnalyser.fftSize);
    audioAnalyser.getFloatTimeDomainData(data);
    for (let i = 0; i < data.length; i++) peak = Math.max(peak, Math.abs(data[i]));
  }
  const snap = ClipRecorder.snapshot();
  return {
    audio: audioCtx ? audioCtx.state : "locked",
    peak: peak,
    started: started,
    width: width,
    height: height,
    radius: circleRadius,
    radiusT: radiusT,
    sound: SOUND_CHOICES[soundChoice].name,
    sequenceIndex: sequenceIndex,
    phase: snap.phase,
    startHit: snap.startHit,
    stopHit: snap.stopHit,
    saveHit: snap.saveHit,
    radiusHit: radiusHit,
    soundPrevHit: soundPrevHit,
    soundNextHit: soundNextHit
  };
};
