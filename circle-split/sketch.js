/**
 * Circle Split
 * Balls bounce forever inside a circle or polygon.
 * A glowing pad sits on the rim. Hit it and the ball splits into two
 * balls of the next ROYGBIV color: red makes orange, orange makes yellow.
 * Before Start, choose the shape and how the pad moves.
 * At 500 balls the circle pops and the balls fly out.
 * Press Start to begin. That press also turns sound on.
 * In random and step, the first ball is aimed so its first bounce hits the pad.
 * After the pop, Save video downloads the run with sound.
 *
 * R returns to the start screen.
 */

const ROYGBIV = [
  { name: "Red", rgb: [255, 48, 48] },
  { name: "Orange", rgb: [255, 140, 28] },
  { name: "Yellow", rgb: [255, 220, 48] },
  { name: "Green", rgb: [46, 210, 84] },
  { name: "Blue", rgb: [48, 124, 255] },
  { name: "Indigo", rgb: [88, 62, 196] },
  { name: "Violet", rgb: [176, 78, 230] },
];

const BALL_R = 11;
const MIN_SPEED = 3.4;
const MAX_SPEED = 8.2;
const ZONE_HALF = 0.34;
const ZONE_SPEED = 0.018;
const STEP_ANGLE = ZONE_HALF * 2;
const SPLIT_COOLDOWN = 22;
const POP_AT = 500;

const ARC_CHOICES = [
  { id: "random", name: "Random" },
  { id: "continuous", name: "Continuous" },
  { id: "step", name: "Step" },
];

const SIDE_CHOICES = [
  { id: "sideRandom", name: "Side Random" },
  { id: "sideOrder", name: "Side Order" },
];

const SHAPE_CHOICES = [
  { id: "circle", name: "Circle", sides: 0 },
  { id: "triangle", name: "Triangle", sides: 3 },
  { id: "square", name: "Square", sides: 4 },
  { id: "pentagon", name: "Pentagon", sides: 5 },
  { id: "hexagon", name: "Hexagon", sides: 6 },
  { id: "heptagon", name: "Heptagon", sides: 7 },
  { id: "octagon", name: "Octagon", sides: 8 },
  { id: "nonagon", name: "Nonagon", sides: 9 },
  { id: "decagon", name: "Decagon", sides: 10 },
];

const SOUND_CHOICES = [
  { id: "pops", name: "Pops" },
  {
    id: "jingle",
    name: "Jingle Bells",
    notes: [
      329.63, 329.63, 329.63, 329.63, 329.63, 329.63, 329.63, 392.0, 261.63, 293.66, 329.63,
      349.23, 349.23, 349.23, 349.23, 349.23, 329.63, 329.63, 329.63, 329.63, 293.66, 293.66, 329.63, 293.66, 392.0,
    ],
  },
  {
    id: "twinkle",
    name: "Twinkle Twinkle Little Star",
    notes: [
      261.63, 261.63, 392.0, 392.0, 440.0, 440.0, 392.0,
      349.23, 349.23, 329.63, 329.63, 293.66, 293.66, 261.63,
      392.0, 392.0, 349.23, 349.23, 329.63, 329.63, 293.66,
      392.0, 392.0, 349.23, 349.23, 329.63, 329.63, 293.66,
      261.63, 261.63, 392.0, 392.0, 440.0, 440.0, 392.0,
      349.23, 349.23, 329.63, 329.63, 293.66, 293.66, 261.63,
    ],
  },
  {
    id: "fifth",
    name: "Symphony No. 5",
    notes: [
      392.0, 392.0, 392.0, 311.13, 0, 392.0, 392.0, 392.0, 311.13, 0,
      349.23, 349.23, 349.23, 293.66, 0, 329.63, 329.63, 329.63, 261.63,
    ],
  },
  {
    id: "elise",
    name: "Für Elise",
    notes: [
      659.25, 622.25, 659.25, 622.25, 659.25, 493.88, 587.33, 523.25, 440.0, 0,
      261.63, 329.63, 440.0, 493.88, 0, 329.63, 415.3, 493.88, 523.25, 0,
      329.63, 659.25, 622.25,
    ],
  },
  {
    id: "ode",
    name: "Ode to Joy",
    notes: [
      329.63, 329.63, 349.23, 392.0, 392.0, 349.23, 329.63, 293.66,
      261.63, 261.63, 293.66, 329.63, 329.63, 293.66, 293.66,
    ],
  },
  {
    id: "mary",
    name: "Mary Had a Little Lamb",
    notes: [
      329.63, 293.66, 261.63, 293.66, 329.63, 329.63, 329.63,
      293.66, 293.66, 293.66, 329.63, 392.0, 392.0,
      329.63, 293.66, 261.63, 293.66, 329.63, 329.63, 329.63, 329.63,
      293.66, 293.66, 329.63, 293.66, 261.63,
    ],
  },
];

let cx;
let cy;
let arenaR;
let viewScale = 1;
let ballR = BALL_R;
let balls = [];
let bursts = [];
let sparks = [];
let zoneAngle = -Math.PI / 2;
let splits = 0;
let flash = 0;
let popped = false;
let popRing = 0;
let frameScale = 1;
let audioCtx = null;
let masterGain = null;
let audioAnalyser = null;
let audioPeak = 0;
let pendingPop = 0;
let lastSplitSound = 0;
let popLink = null;
let saveHit = null;
let saveNote = "";
let saveLock = 0;
let recordingState = "idle";
let mediaRecorder = null;
let recordChunks = [];
let recordedBlob = null;
let recordMime = "";
let recordDest = null;
let recordKeep = null;
let poppedAt = 0;
let started = false;
let startHit = null;
let startLock = 0;
let soundChoice = 0;
let songStep = 0;
let songPlayAt = 0;
let soundPrevHit = null;
let soundNextHit = null;
let arcChoice = 1;
let arcPrevHit = null;
let arcNextHit = null;
let shapeChoice = 0;
let shapePrevHit = null;
let shapeNextHit = null;
let zoneS = 0;
let zoneSide = 0;
let radiusT = null;
let radiusHit = null;
let radiusDrag = false;
const SHARE_URL = "https://moisestrejo.com/circle_split";
const SHARE_LABEL = "moisestrejo.com/circle_split";
const POP_TAIL_MS = 3200;

function setup() {
  createCanvas(windowWidth, windowHeight);
  layoutArena();
  ensureAudio();
  resetGame();
}

function windowResized() {
  const prevCx = cx;
  const prevCy = cy;
  const prevR = arenaR;
  const prevScale = viewScale;
  resizeCanvas(windowWidth, windowHeight);
  layoutArena();
  if (prevR > 0) {
    const scale = arenaR / prevR;
    const speedScale = viewScale / prevScale;
    zoneS *= scale;
    for (const b of balls) {
      b.x = cx + (b.x - prevCx) * scale;
      b.y = cy + (b.y - prevCy) * scale;
      b.vx *= speedScale;
      b.vy *= speedScale;
      b.r = ballR;
      b.trail = [];
    }
  }
}

function phoneLayout() {
  return width < 560 || height >= width * 1.55;
}

function phoneScale() {
  return constrain(width / 390, 1.05, 3);
}

function startButtonHeight(phone, scale) {
  const size = phone ? Math.round(26 * scale) : 20;
  const padY = Math.round((phone ? 12 : 10) * scale);
  return size + padY * 2;
}

function controlsTop(phone, scale) {
  const shareSize = phone ? Math.round(18 * scale) : 16;
  const shareBottom = phone ? Math.round(16 * scale) : 14;
  const btn = phone ? Math.round(40 * scale) : 32;
  const gap = Math.round((phone ? 14 : 12) * scale);
  const sliderH = phone ? Math.round(36 * scale) : 28;
  const sliderGap = Math.round(10 * scale);
  return (
    height -
    shareBottom -
    shareSize -
    gap -
    startButtonHeight(phone, scale) -
    gap -
    (btn + gap) * 3 -
    sliderGap -
    sliderH
  );
}

function arenaFit() {
  const phone = phoneLayout();
  const scale = phone ? phoneScale() : 1;
  const topSafe = phone ? Math.round(132 * scale) : 100;
  const bottomSafe = Math.round(height - controlsTop(phone, scale) + Math.round(16 * scale));
  const sidePad = phone ? Math.round(14 * scale) : 28;
  const availH = Math.max(160, height - topSafe - bottomSafe);
  const maxR = Math.max(64, Math.min(width / 2 - sidePad, availH / 2 - Math.round(8 * scale)));
  const minR = Math.max(52, maxR * 0.52);
  return { phone, scale, topSafe, bottomSafe, availH, maxR, minR };
}

function layoutArena() {
  const fit = arenaFit();
  viewScale = constrain(Math.min(width, height) / 820, 0.48, 1.2);
  ballR = BALL_R * viewScale;
  if (radiusT == null) {
    const previous = Math.min(width * 0.42, fit.availH * 0.44);
    radiusT = constrain((previous - fit.minR) / Math.max(1, fit.maxR - fit.minR), 0, 1);
  }
  arenaR = fit.minR + (fit.maxR - fit.minR) * radiusT;
  cx = width / 2;
  cy = fit.topSafe + fit.availH / 2;
  for (const b of balls) b.r = ballR;
}

function applyRadiusT(next) {
  const t = constrain(next, 0, 1);
  if (radiusT != null && Math.abs(t - radiusT) < 0.0001) return;
  const prevCx = cx;
  const prevCy = cy;
  const prevR = arenaR;
  radiusT = t;
  layoutArena();
  if (prevR > 0) {
    const scale = arenaR / prevR;
    zoneS *= scale;
    for (const b of balls) {
      b.x = cx + (b.x - prevCx) * scale;
      b.y = cy + (b.y - prevCy) * scale;
      b.trail = [];
    }
  }
}

function setRadiusFromX(x) {
  if (!radiusHit) return;
  applyRadiusT((x - radiusHit.x) / radiusHit.w);
}

function hitRadiusSlider(x, y) {
  if (!radiusHit || started) return false;
  const pad = 16;
  return (
    x >= radiusHit.x - pad &&
    x <= radiusHit.x + radiusHit.w + pad &&
    y >= radiusHit.y - pad &&
    y <= radiusHit.y + radiusHit.h + pad
  );
}

function fitCanvas() {
  if (width !== windowWidth || height !== windowHeight) windowResized();
}

function resetGame() {
  discardRecording();
  balls = [];
  bursts = [];
  sparks = [];
  zoneAngle = -Math.PI / 2;
  placeZoneAtTop();
  splits = 0;
  flash = 0;
  popped = false;
  popRing = 0;
  poppedAt = 0;
  started = false;
  startHit = null;
  songStep = 0;
  songPlayAt = 0;
  spawnBall(cx - arenaR * 0.28, cy + arenaR * 0.12, 4.6 * viewScale, -0.55, 0);
}

function shapeSides() {
  return SHAPE_CHOICES[shapeChoice].sides;
}

function isPolygon() {
  return shapeSides() >= 3;
}

function arcChoices() {
  return isPolygon() ? ARC_CHOICES.concat(SIDE_CHOICES) : ARC_CHOICES;
}

function arcMode() {
  const choices = arcChoices();
  return choices[constrain(arcChoice, 0, choices.length - 1)].id;
}

function sideMode() {
  const mode = arcMode();
  return mode === "sideRandom" || mode === "sideOrder";
}

function polyStartAngle(n) {
  return n % 2 === 0 ? -Math.PI / 2 + Math.PI / n : -Math.PI / 2;
}

function polySideLength() {
  return 2 * arenaR * Math.sin(Math.PI / shapeSides());
}

function polyPerimeter() {
  return polySideLength() * shapeSides();
}

function zoneHalfLength() {
  return ZONE_HALF * arenaR;
}

function polyVertex(i, radius) {
  const n = shapeSides();
  const angle = polyStartAngle(n) + ((i % n) + n) % n * ((Math.PI * 2) / n);
  return {
    x: cx + Math.cos(angle) * radius,
    y: cy + Math.sin(angle) * radius,
  };
}

function polyNormal(edge) {
  const n = shapeSides();
  const angle = polyStartAngle(n) + (edge + 0.5) * ((Math.PI * 2) / n);
  return { x: Math.cos(angle), y: Math.sin(angle) };
}

function insetRadius(radiusPad) {
  const n = shapeSides();
  return (arenaR * Math.cos(Math.PI / n) - radiusPad) / Math.cos(Math.PI / n);
}

function periDelta(a, b, peri) {
  let d = Math.abs(a - b) % peri;
  if (d > peri * 0.5) d = peri - d;
  return d;
}

function pointOnPerimeter(s) {
  const side = polySideLength();
  const peri = side * shapeSides();
  let wrapped = s % peri;
  if (wrapped < 0) wrapped += peri;
  const edge = Math.floor(wrapped / side) % shapeSides();
  const t = (wrapped - edge * side) / side;
  const a = polyVertex(edge, arenaR);
  const b = polyVertex(edge + 1, arenaR);
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    edge,
    normal: polyNormal(edge),
  };
}

function perimeterOfHit(edge, x, y, radius) {
  const a = polyVertex(edge, radius);
  const b = polyVertex(edge + 1, radius);
  const abx = b.x - a.x;
  const aby = b.y - a.y;
  const len2 = abx * abx + aby * aby || 1;
  const t = constrain(((x - a.x) * abx + (y - a.y) * aby) / len2, 0, 1);
  return edge * polySideLength() + t * polySideLength();
}

function placeZoneAtTop() {
  zoneAngle = -Math.PI / 2;
  if (!isPolygon()) {
    zoneS = 0;
    zoneSide = 0;
    return;
  }
  const top = pointOnPerimeter(0);
  let bestS = 0;
  let bestY = top.y;
  const peri = polyPerimeter();
  for (let i = 0; i <= 48; i++) {
    const s = (peri * i) / 48;
    const p = pointOnPerimeter(s);
    if (p.y < bestY) {
      bestY = p.y;
      bestS = s;
    }
  }
  zoneS = bestS;
  zoneSide = pointOnPerimeter(bestS).edge;
}

function zoneContainsPoly(edge, x, y, radius) {
  if (sideMode()) return edge === zoneSide;
  const peri = polyPerimeter();
  return periDelta(perimeterOfHit(edge, x, y, radius), zoneS, peri) <= zoneHalfLength();
}

function firstWallHit(x, y, vx, vy) {
  const speed = Math.hypot(vx, vy) || 1;
  const dx = vx / speed;
  const dy = vy / speed;
  const ox = x - cx;
  const oy = y - cy;
  const limit = arenaR - ballR;
  const b = ox * dx + oy * dy;
  const c = ox * ox + oy * oy - limit * limit;
  const dist = -b + Math.sqrt(Math.max(0, b * b - c));
  const hx = x + dx * dist;
  const hy = y + dy * dist;
  return {
    dist,
    speed,
    angle: Math.atan2(hy - cy, hx - cx),
    edge: -1,
    s: 0,
  };
}

function firstPolyHit(x, y, vx, vy) {
  const speed = Math.hypot(vx, vy) || 1;
  const dx = vx / speed;
  const dy = vy / speed;
  const n = shapeSides();
  const apo = arenaR * Math.cos(Math.PI / n) - ballR;
  const radius = insetRadius(ballR);
  let best = null;
  for (let edge = 0; edge < n; edge++) {
    const normal = polyNormal(edge);
    const denom = dx * normal.x + dy * normal.y;
    if (denom <= 0.000001) continue;
    const dist = (apo - ((x - cx) * normal.x + (y - cy) * normal.y)) / denom;
    if (dist < 0) continue;
    const hx = x + dx * dist;
    const hy = y + dy * dist;
    const a = polyVertex(edge, radius);
    const b = polyVertex(edge + 1, radius);
    const abx = b.x - a.x;
    const aby = b.y - a.y;
    const len2 = abx * abx + aby * aby || 1;
    const t = ((hx - a.x) * abx + (hy - a.y) * aby) / len2;
    if (t < -0.02 || t > 1.02) continue;
    if (!best || dist < best.dist) {
      best = {
        dist,
        speed,
        edge,
        s: perimeterOfHit(edge, hx, hy, radius),
        angle: Math.atan2(hy - cy, hx - cx),
      };
    }
  }
  if (best) return best;
  return firstWallHit(x, y, vx, vy);
}

function predictFirstHit(x, y, vx, vy) {
  return isPolygon() ? firstPolyHit(x, y, vx, vy) : firstWallHit(x, y, vx, vy);
}

function aimFirstBounce() {
  const b = balls[0];
  if (!b) return;
  let hit = predictFirstHit(b.x, b.y, b.vx, b.vy);
  let frames = hit.dist / hit.speed;
  if (frames < SPLIT_COOLDOWN + 10) {
    b.x = cx - arenaR * 0.42;
    b.y = cy;
    const speed = 4.6 * viewScale;
    b.vx = speed;
    b.vy = 0;
    keepSpeed(b);
    hit = predictFirstHit(b.x, b.y, b.vx, b.vy);
    frames = hit.dist / hit.speed;
  }
  // Random, step, and side modes keep the pad still until a split.
  if (isPolygon()) {
    zoneS = hit.s;
    zoneSide = hit.edge;
  } else {
    zoneAngle = hit.angle;
  }
  b.cooldown = SPLIT_COOLDOWN;
  b.pendingSplit = false;
  b.trail = [];
}

function startRun() {
  if (started) return;
  started = true;
  songStep = 0;
  songPlayAt = 0;
  if (arcMode() !== "continuous") aimFirstBounce();
}

function requestStart() {
  if (started || millis() - startLock < 400) return;
  startLock = millis();
  ensureAudio();

  const begin = () => {
    if (started || popped) return;
    startRun();
  };

  if (!audioCtx) {
    begin();
    return;
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume().then(begin).catch(begin);
  } else {
    begin();
  }
}

function nextColorIndex(colorIndex) {
  return (colorIndex + 1) % ROYGBIV.length;
}

function spawnBall(x, y, speed, angle, colorIndex) {
  balls.push({
    x,
    y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    r: ballR,
    colorIndex,
    cooldown: SPLIT_COOLDOWN,
    trail: [],
  });
}

function draw() {
  fitCanvas();
  frameScale = constrain(deltaTime / (1000 / 60), 0.25, 3);
  background(7, 9, 20);
  drawBackdrop();

  if (started && !popped && arcMode() === "continuous") {
    if (isPolygon()) {
      const peri = polyPerimeter();
      zoneS = (zoneS + ZONE_SPEED * arenaR * frameScale) % peri;
    } else {
      zoneAngle += ZONE_SPEED * frameScale;
      if (zoneAngle > Math.PI) zoneAngle -= Math.PI * 2;
    }
  }

  if (started) updateBalls();
  if (started && !popped && balls.length >= POP_AT) popArena();
  if (started) {
    updateBursts();
    updateSparks();
  }

  if (!popped) {
    drawArena();
    drawZone();
  } else {
    drawPopRing();
  }
  drawBalls();
  drawBursts();
  drawSparks();
  drawHud();
  updateRecording();

  if (flash > 0) flash *= Math.pow(0.86, frameScale);
  if (popRing > 0) popRing += 14 * frameScale;
  sampleAudioPeak();
}

function sampleAudioPeak() {
  if (!audioAnalyser) return;
  const data = new Uint8Array(audioAnalyser.fftSize);
  audioAnalyser.getByteTimeDomainData(data);
  let peak = 0;
  for (let i = 0; i < data.length; i++) {
    peak = Math.max(peak, Math.abs(data[i] - 128));
  }
  audioPeak = Math.max(audioPeak * 0.9, peak);
}

function drawPolyPath(radius) {
  const n = shapeSides();
  beginShape();
  for (let i = 0; i < n; i++) {
    const v = polyVertex(i, radius);
    vertex(v.x, v.y);
  }
  endShape(CLOSE);
}

function drawBackdrop() {
  noStroke();
  for (let i = 7; i >= 1; i--) {
    const a = 10 + i * 3;
    fill(18, 28, 58, a);
    if (isPolygon()) drawPolyPath(arenaR + i * 23 * viewScale);
    else circle(cx, cy, arenaR * 2 + i * 46 * viewScale);
  }
}

function drawArena() {
  noFill();
  stroke(90, 120, 190, 70);
  strokeWeight(10 * viewScale);
  if (isPolygon()) drawPolyPath(arenaR);
  else circle(cx, cy, arenaR * 2);
  stroke(210, 226, 255);
  strokeWeight(3 * viewScale);
  if (isPolygon()) drawPolyPath(arenaR);
  else circle(cx, cy, arenaR * 2);

  noStroke();
  fill(230, 238, 255, 28);
  circle(cx, cy, 8);
}

function strokePolyInterval(s0, s1) {
  const peri = polyPerimeter();
  let start = s0;
  let end = s1;
  if (end < start) end += peri;
  const steps = Math.max(2, Math.ceil((end - start) / Math.max(4, arenaR * 0.04)));
  beginShape();
  for (let i = 0; i <= steps; i++) {
    const p = pointOnPerimeter(start + ((end - start) * i) / steps);
    vertex(p.x, p.y);
  }
  endShape();
}

function drawPolyZone() {
  noFill();
  const peri = polyPerimeter();
  const half = sideMode() ? polySideLength() * 0.5 : zoneHalfLength();
  const center = sideMode()
    ? zoneSide * polySideLength() + polySideLength() * 0.5
    : zoneS;
  stroke(255, 255, 255, 70);
  strokeWeight(26 * viewScale);
  strokePolyInterval(center - half, center + half);
  stroke(255, 255, 255);
  strokeWeight(12 * viewScale);
  strokePolyInterval(center - half, center + half);
  stroke(255, 255, 255, 200);
  strokeWeight(3 * viewScale);
  strokePolyInterval(center - half * 0.45, center + half * 0.45);

  const tip = pointOnPerimeter(center);
  const tipX = tip.x + tip.normal.x * 22 * viewScale;
  const tipY = tip.y + tip.normal.y * 22 * viewScale;
  noStroke();
  fill(255);
  circle(tipX, tipY, 10 * viewScale);
}

function drawZone() {
  if (isPolygon()) {
    drawPolyZone();
    return;
  }
  noFill();
  stroke(255, 255, 255, 70);
  strokeWeight(26 * viewScale);
  arc(cx, cy, arenaR * 2, arenaR * 2, zoneAngle - ZONE_HALF, zoneAngle + ZONE_HALF);

  stroke(255, 255, 255);
  strokeWeight(12 * viewScale);
  arc(cx, cy, arenaR * 2, arenaR * 2, zoneAngle - ZONE_HALF, zoneAngle + ZONE_HALF);

  stroke(255, 255, 255, 200);
  strokeWeight(3 * viewScale);
  arc(cx, cy, arenaR * 2, arenaR * 2, zoneAngle - ZONE_HALF * 0.45, zoneAngle + ZONE_HALF * 0.45);

  const tipX = cx + Math.cos(zoneAngle) * (arenaR + 22 * viewScale);
  const tipY = cy + Math.sin(zoneAngle) * (arenaR + 22 * viewScale);
  noStroke();
  fill(255);
  circle(tipX, tipY, 10 * viewScale);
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
  if (!audioCtx) return;

  const startPending = () => {
    if (!audioCtx || audioCtx.state !== "running" || !pendingPop) return;
    const kind = pendingPop;
    pendingPop = 0;
    playChosenSound(kind === 2);
  };

  if (audioCtx.state === "suspended") {
    audioCtx.resume().then(startPending).catch(() => {});
  } else {
    startPending();
  }
}

function playPop(big) {
  if (!audioCtx || audioCtx.state !== "running") {
    pendingPop = big ? 2 : Math.max(pendingPop, 1);
    unlockAudio();
    return;
  }
  startPop(big);
}

function playChosenSound(big) {
  const choice = SOUND_CHOICES[soundChoice];
  if (!choice.notes) {
    playPop(big);
    return;
  }
  if (!audioCtx || audioCtx.state !== "running") {
    pendingPop = big ? 2 : Math.max(pendingPop, 1);
    unlockAudio();
    return;
  }
  playSongNote(big);
}

function playSongNote(big) {
  const choice = SOUND_CHOICES[soundChoice];
  const note = choice.notes[songStep % choice.notes.length];
  songStep += 1;
  if (!note) return;
  const now = audioCtx.currentTime;
  const when = Math.max(now, songPlayAt);
  songPlayAt = when + (big ? 0.09 : 0.05);
  startNote(note, when, big);
}

function startNote(freq, when, big) {
  const dur = big ? 0.42 : 0.22;
  const osc = audioCtx.createOscillator();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(freq, when);
  const gain = audioCtx.createGain();
  gain.gain.setValueAtTime(0.0001, when);
  gain.gain.exponentialRampToValueAtTime(big ? 0.7 : 0.42, when + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, when + dur);
  osc.connect(gain);
  gain.connect(masterGain);
  osc.start(when);
  osc.stop(when + dur + 0.02);
}

function cycleSound(step) {
  soundChoice = (soundChoice + step + SOUND_CHOICES.length) % SOUND_CHOICES.length;
  songStep = 0;
  songPlayAt = 0;
  previewSound();
}

function previewSound() {
  ensureAudio();
  if (!audioCtx) return;
  const play = () => {
    if (!audioCtx || audioCtx.state !== "running" || started) return;
    const choice = SOUND_CHOICES[soundChoice];
    if (!choice.notes) {
      startPop(false);
      return;
    }
    const note = choice.notes[0];
    if (note) startNote(note, audioCtx.currentTime, false);
  };
  if (audioCtx.state === "suspended") audioCtx.resume().then(play).catch(() => {});
  else play();
}

function startPop(big) {
  const now = audioCtx.currentTime;
  const dur = big ? 0.38 : 0.16;
  const length = Math.floor(audioCtx.sampleRate * dur);
  const buffer = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    const t = i / length;
    data[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, 2.2);
  }

  const noise = audioCtx.createBufferSource();
  noise.buffer = buffer;
  const filter = audioCtx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(big ? 1800 : 2400, now);
  filter.frequency.exponentialRampToValueAtTime(big ? 180 : 420, now + dur * 0.8);
  filter.Q.value = 0.7;
  const noiseGain = audioCtx.createGain();
  noiseGain.gain.setValueAtTime(big ? 1 : 0.7, now);
  noiseGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
  noise.connect(filter);
  filter.connect(noiseGain);
  noiseGain.connect(masterGain);
  noise.start(now);

  const thump = audioCtx.createOscillator();
  thump.type = "sine";
  thump.frequency.setValueAtTime(big ? 220 : 520, now);
  thump.frequency.exponentialRampToValueAtTime(big ? 36 : 90, now + dur);
  const thumpGain = audioCtx.createGain();
  thumpGain.gain.setValueAtTime(big ? 0.95 : 0.55, now);
  thumpGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
  thump.connect(thumpGain);
  thumpGain.connect(masterGain);
  thump.start(now);
  thump.stop(now + dur + 0.02);
}

function playSplitPop() {
  if (SOUND_CHOICES[soundChoice].notes) {
    playChosenSound(false);
    return;
  }
  const now = millis();
  if (now - lastSplitSound < 45) return;
  lastSplitSound = now;
  playPop(false);
}

function popArena() {
  popped = true;
  poppedAt = millis();
  flash = 1;
  popRing = arenaR;
  playChosenSound(true);

  for (let i = 0; i < 80; i++) {
    const angle = (Math.PI * 2 * i) / 80;
    const speed = random(3, 9);
    sparks.push({
      x: cx + Math.cos(angle) * arenaR,
      y: cy + Math.sin(angle) * arenaR,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: random(22, 40),
      maxLife: 40,
      color: [230, 240, 255],
      size: random(3, 7),
    });
  }

  for (const b of balls) {
    let dx = b.x - cx;
    let dy = b.y - cy;
    let dist = Math.hypot(dx, dy);
    if (dist < 1) {
      const angle = random(Math.PI * 2);
      dx = Math.cos(angle);
      dy = Math.sin(angle);
      dist = 1;
    }
    b.vx += (dx / dist) * random(8, 14);
    b.vy += (dy / dist) * random(8, 14);
    b.cooldown = 9999;
    b.pendingSplit = false;
  }
}

function drawPopRing() {
  if (popRing <= 0 || popRing > arenaR + 220) return;
  const alpha = map(popRing, arenaR, arenaR + 220, 220, 0);
  noFill();
  stroke(230, 240, 255, alpha);
  strokeWeight(4);
  if (isPolygon()) drawPolyPath(popRing);
  else circle(cx, cy, popRing * 2);
}

function updateBalls() {
  const steps = popped ? Math.max(1, Math.ceil(frameScale)) : Math.max(3, Math.ceil(3 * frameScale));
  for (let s = 0; s < steps; s++) {
    for (const b of balls) {
      b.x += (b.vx * frameScale) / steps;
      b.y += (b.vy * frameScale) / steps;
      if (!popped) bounceWall(b);
    }
    if (!popped) resolveBallHits();
  }

  if (popped) {
    balls = balls.filter(
      (b) => b.x > -60 && b.x < width + 60 && b.y > -60 && b.y < height + 60
    );
  }

  for (const b of balls) {
    if (b.cooldown > 0) b.cooldown -= frameScale;
    if (!popped) keepSpeed(b);
    b.trail.push({ x: b.x, y: b.y });
    if (b.trail.length > 14) b.trail.shift();
  }
}

function bouncePolygon(b) {
  const n = shapeSides();
  const apo = arenaR * Math.cos(Math.PI / n) - b.r;
  let hitEdge = -1;
  for (let pass = 0; pass < 3; pass++) {
    let worst = 0.01;
    let edge = -1;
    for (let i = 0; i < n; i++) {
      const normal = polyNormal(i);
      const pen = (b.x - cx) * normal.x + (b.y - cy) * normal.y - apo;
      if (pen > worst) {
        worst = pen;
        edge = i;
      }
    }
    if (edge < 0) break;
    const normal = polyNormal(edge);
    b.x -= normal.x * worst;
    b.y -= normal.y * worst;
    const vn = b.vx * normal.x + b.vy * normal.y;
    if (vn > 0) {
      b.vx -= 2 * vn * normal.x;
      b.vy -= 2 * vn * normal.y;
    }
    if (hitEdge < 0) hitEdge = edge;
  }
  if (hitEdge < 0) return;
  if (b.cooldown <= 0 && zoneContainsPoly(hitEdge, b.x, b.y, insetRadius(b.r))) {
    b.pendingSplit = true;
  }
}

function bounceWall(b) {
  if (isPolygon()) {
    bouncePolygon(b);
    return;
  }
  const dx = b.x - cx;
  const dy = b.y - cy;
  const dist = Math.hypot(dx, dy);
  const limit = arenaR - b.r;
  if (dist <= limit || dist === 0) return;

  const nx = dx / dist;
  const ny = dy / dist;
  b.x = cx + nx * limit;
  b.y = cy + ny * limit;

  const vn = b.vx * nx + b.vy * ny;
  if (vn > 0) {
    b.vx -= 2 * vn * nx;
    b.vy -= 2 * vn * ny;
  }

  const hitAngle = Math.atan2(ny, nx);
  if (b.cooldown <= 0 && Math.abs(angleDelta(hitAngle, zoneAngle)) <= ZONE_HALF) {
    b.pendingSplit = true;
  }
}

function resolveBallHits() {
  collideNearbyBalls();

  const born = [];
  const keep = [];
  for (const b of balls) {
    if (b.pendingSplit) {
      b.pendingSplit = false;
      born.push(...splitBall(b));
      continue;
    }
    keep.push(b);
  }
  balls = keep.concat(born);
}

function collideNearbyBalls() {
  const cell = ballR * 2.4;
  const grid = new Map();
  for (let i = 0; i < balls.length; i++) {
    const key = cellKey(balls[i].x, balls[i].y, cell);
    if (!grid.has(key)) grid.set(key, []);
    grid.get(key).push(i);
  }

  for (let i = 0; i < balls.length; i++) {
    const gx = Math.floor(balls[i].x / cell);
    const gy = Math.floor(balls[i].y / cell);
    for (let ox = -1; ox <= 1; ox++) {
      for (let oy = -1; oy <= 1; oy++) {
        const bucket = grid.get(gx + ox + "," + (gy + oy));
        if (!bucket) continue;
        for (const j of bucket) {
          if (j > i) collideBalls(balls[i], balls[j]);
        }
      }
    }
  }
}

function cellKey(x, y, cell) {
  return Math.floor(x / cell) + "," + Math.floor(y / cell);
}

function hopPad() {
  if (isPolygon()) {
    const previous = zoneS;
    const peri = polyPerimeter();
    let next = random(peri);
    for (let i = 0; i < 8 && periDelta(next, previous, peri) < zoneHalfLength() * 2; i++) {
      next = random(peri);
    }
    zoneS = next;
    return;
  }
  const previous = zoneAngle;
  let next = random(-Math.PI, Math.PI);
  for (let i = 0; i < 8 && Math.abs(angleDelta(next, previous)) < ZONE_HALF * 2; i++) {
    next = random(-Math.PI, Math.PI);
  }
  zoneAngle = next;
}

function stepPad() {
  if (isPolygon()) {
    const peri = polyPerimeter();
    zoneS = (zoneS + zoneHalfLength() * 2) % peri;
    return;
  }
  zoneAngle += STEP_ANGLE;
  if (zoneAngle > Math.PI) zoneAngle -= Math.PI * 2;
}

function hopSide() {
  const n = shapeSides();
  let next = zoneSide;
  for (let i = 0; i < 8 && next === zoneSide; i++) next = Math.floor(random(n));
  if (next === zoneSide) next = (zoneSide + 1) % n;
  zoneSide = next;
}

function movePadOnHit() {
  const mode = arcMode();
  if (mode === "random") hopPad();
  else if (mode === "step") stepPad();
  else if (mode === "sideRandom") hopSide();
  else if (mode === "sideOrder") zoneSide = (zoneSide + 1) % shapeSides();
}

function splitBall(b) {
  splits += 1;
  flash = 1;
  playSplitPop();
  movePadOnHit();
  const color = ROYGBIV[b.colorIndex].rgb;
  burstAt(b.x, b.y, color, 18);
  ringBurst(b.x, b.y, color);

  const speed = Math.hypot(b.vx, b.vy) * 1.06;
  const heading = Math.atan2(b.vy, b.vx);
  const spread = 0.55;
  const inwardX = cx - b.x;
  const inwardY = cy - b.y;
  const inwardLen = Math.hypot(inwardX, inwardY) || 1;

  const kids = [];
  const childColor = nextColorIndex(b.colorIndex);
  for (const sign of [-1, 1]) {
    const angle = heading + sign * spread;
    const kid = {
      x: b.x + (inwardX / inwardLen) * 6,
      y: b.y + (inwardY / inwardLen) * 6,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      r: ballR,
      colorIndex: childColor,
      cooldown: SPLIT_COOLDOWN,
      trail: [],
    };
    keepSpeed(kid);
    kids.push(kid);
  }
  return kids;
}

function collideBalls(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy);
  const minDist = a.r + b.r;
  if (dist === 0 || dist >= minDist) return;

  const nx = dx / dist;
  const ny = dy / dist;
  const overlap = (minDist - dist) / 2;
  a.x -= nx * overlap;
  a.y -= ny * overlap;
  b.x += nx * overlap;
  b.y += ny * overlap;

  const rvx = b.vx - a.vx;
  const rvy = b.vy - a.vy;
  const velAlongNormal = rvx * nx + rvy * ny;
  if (velAlongNormal > 0) return;

  const impulse = -velAlongNormal;
  a.vx -= impulse * nx;
  a.vy -= impulse * ny;
  b.vx += impulse * nx;
  b.vy += impulse * ny;
}

function keepSpeed(b) {
  const speed = Math.hypot(b.vx, b.vy);
  if (speed < 0.001) {
    const angle = random(Math.PI * 2);
    b.vx = Math.cos(angle) * MIN_SPEED * viewScale;
    b.vy = Math.sin(angle) * MIN_SPEED * viewScale;
    return;
  }
  const target = constrain(speed, MIN_SPEED * viewScale, MAX_SPEED * viewScale);
  b.vx *= target / speed;
  b.vy *= target / speed;
}

function angleDelta(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

function drawBalls() {
  const showTrails = balls.length < 280;
  for (const b of balls) {
    const color = ROYGBIV[b.colorIndex].rgb;
    noStroke();
    if (showTrails) {
      for (let i = 0; i < b.trail.length; i++) {
        const t = b.trail[i];
        const alpha = map(i, 0, b.trail.length - 1, 0, 90);
        fill(color[0], color[1], color[2], alpha);
        circle(t.x, t.y, b.r * map(i, 0, b.trail.length, 0.4, 1.5));
      }
    }

    fill(color[0], color[1], color[2], 50);
    circle(b.x, b.y, b.r * 3.2);
    fill(color[0], color[1], color[2]);
    circle(b.x, b.y, b.r * 2);
    fill(255, 255, 255, 170);
    circle(b.x - b.r * 0.28, b.y - b.r * 0.32, b.r * 0.55);
  }
}

function burstAt(x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const angle = random(Math.PI * 2);
    const speed = random(1.4, 5.2);
    sparks.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: random(18, 34),
      maxLife: 34,
      color,
      size: random(2, 5),
    });
  }
}

function ringBurst(x, y, color) {
  bursts.push({ x, y, r: 8, life: 22, color });
}

function updateBursts() {
  for (const burst of bursts) {
    burst.r += 3.4 * frameScale;
    burst.life -= frameScale;
  }
  bursts = bursts.filter((burst) => burst.life > 0);
}

function updateSparks() {
  for (const spark of sparks) {
    spark.x += spark.vx * frameScale;
    spark.y += spark.vy * frameScale;
    spark.vx *= Math.pow(0.96, frameScale);
    spark.vy *= Math.pow(0.96, frameScale);
    spark.life -= frameScale;
  }
  sparks = sparks.filter((spark) => spark.life > 0);
}

function drawBursts() {
  noFill();
  for (const burst of bursts) {
    const alpha = map(burst.life, 0, 22, 0, 200);
    stroke(burst.color[0], burst.color[1], burst.color[2], alpha);
    strokeWeight(3);
    circle(burst.x, burst.y, burst.r * 2);
  }
}

function drawSparks() {
  noStroke();
  for (const spark of sparks) {
    const alpha = map(spark.life, 0, spark.maxLife, 0, 230);
    fill(spark.color[0], spark.color[1], spark.color[2], alpha);
    circle(spark.x, spark.y, spark.size);
  }
}

function pickRecordMime() {
  if (!window.MediaRecorder) return "";
  const types = [
    "video/mp4;codecs=avc1.42E01E,mp4a.40.2",
    "video/mp4;codecs=avc1.4D401E,mp4a.40.2",
    "video/mp4;codecs=avc1,mp4a.40.2",
    "video/mp4",
    "video/webm;codecs=vp9,opus",
    "video/webm;codecs=vp8,opus",
    "video/webm",
  ];
  for (const type of types) {
    if (MediaRecorder.isTypeSupported(type)) return type;
  }
  return "";
}

function discardRecording() {
  if (mediaRecorder && mediaRecorder.state !== "inactive") {
    mediaRecorder.ondataavailable = null;
    mediaRecorder.onstop = null;
    mediaRecorder.onerror = null;
    try {
      mediaRecorder.stop();
    } catch (err) {}
  }
  mediaRecorder = null;
  recordChunks = [];
  recordedBlob = null;
  recordingState = "idle";
  saveHit = null;
  saveNote = "";
}

function startRunRecording() {
  if (recordingState !== "idle") return;
  const canvas = document.querySelector("canvas");
  if (!canvas || !canvas.captureStream || !window.MediaRecorder) {
    recordingState = "failed";
    return;
  }

  ensureAudio();
  ensureRecordAudio();
  recordMime = pickRecordMime();

  let stream;
  try {
    stream = canvas.captureStream(30);
  } catch (err) {
    recordingState = "failed";
    return;
  }
  if (recordDest) {
    recordDest.stream.getAudioTracks().forEach((track) => stream.addTrack(track));
  }

  const options = {
    videoBitsPerSecond: 8000000,
    audioBitsPerSecond: 160000,
  };
  if (recordMime) options.mimeType = recordMime;

  try {
    mediaRecorder = new MediaRecorder(stream, options);
  } catch (err) {
    try {
      mediaRecorder = new MediaRecorder(stream);
    } catch (err2) {
      recordingState = "failed";
      return;
    }
  }

  recordChunks = [];
  recordedBlob = null;
  mediaRecorder.ondataavailable = (event) => {
    if (event.data && event.data.size) recordChunks.push(event.data);
  };
  mediaRecorder.onerror = () => {
    recordingState = "failed";
  };
  mediaRecorder.onstop = () => {
    if (recordingState !== "finishing") return;
    const type = mediaRecorder && mediaRecorder.mimeType ? mediaRecorder.mimeType : recordMime || "video/webm";
    recordedBlob = new Blob(recordChunks, { type });
    recordingState = recordedBlob.size > 0 ? "ready" : "failed";
  };

  try {
    mediaRecorder.start(1000);
    recordingState = "recording";
  } catch (err) {
    recordingState = "failed";
  }
}

function finishRecording() {
  if (recordingState !== "recording" || !mediaRecorder) return;
  recordingState = "finishing";
  try {
    if (mediaRecorder.state === "recording") mediaRecorder.requestData();
    mediaRecorder.stop();
  } catch (err) {
    recordingState = "failed";
  }
}

function updateRecording() {
  if (!started) return;
  if (recordingState === "idle") startRunRecording();
  if (popped && recordingState === "recording" && poppedAt && millis() - poppedAt >= POP_TAIL_MS) {
    finishRecording();
  }
}

async function saveRecording() {
  if (recordingState !== "ready" || !recordedBlob) return;
  const ext = recordedBlob.type.includes("mp4") ? "mp4" : "webm";
  const file = new File([recordedBlob], "circle-split." + ext, { type: recordedBlob.type });

  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: "Circle Split" });
      saveNote = "Saved";
      return;
    } catch (err) {
      if (err && err.name === "AbortError") return;
    }
  }

  const url = URL.createObjectURL(recordedBlob);
  const link = document.createElement("a");
  link.href = url;
  link.download = file.name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  saveNote = "Saved";
}

function requestSave() {
  if (millis() - saveLock < 800) return;
  saveLock = millis();
  saveRecording();
}

function hitSaveButton(x, y) {
  if (!saveHit) return false;
  return x >= saveHit.x && x <= saveHit.x + saveHit.w && y >= saveHit.y && y <= saveHit.y + saveHit.h;
}

function hitStartButton(x, y) {
  if (!startHit) return false;
  return x >= startHit.x && x <= startHit.x + startHit.w && y >= startHit.y && y <= startHit.y + startHit.h;
}

function hitRect(hit, x, y) {
  if (!hit) return false;
  return x >= hit.x && x <= hit.x + hit.w && y >= hit.y && y <= hit.y + hit.h;
}

function cycleArc(step) {
  const choices = arcChoices();
  arcChoice = (arcChoice + step + choices.length) % choices.length;
  placeZoneAtTop();
}

function cycleShape(step) {
  shapeChoice = (shapeChoice + step + SHAPE_CHOICES.length) % SHAPE_CHOICES.length;
  if (arcChoice >= arcChoices().length) arcChoice = 1;
  placeZoneAtTop();
  if (!started) {
    balls = [];
    spawnBall(cx - arenaR * 0.28, cy + arenaR * 0.12, 4.6 * viewScale, -0.55, 0);
  }
}

function drawArcPicker(phone, scale) {
  arcPrevHit = null;
  arcNextHit = null;
  if (started) return;

  let size = phone ? Math.round(20 * scale) : 16;
  const btn = phone ? Math.round(40 * scale) : 32;
  const anchor = soundPrevHit ? soundPrevHit.y : startHit ? startHit.y : cy + arenaR;
  const y = anchor - btn - Math.round(12 * scale);
  const choices = arcChoices();
  const label = choices[constrain(arcChoice, 0, choices.length - 1)].name;
  textSize(size);
  const maxLabelW = width - btn * 2 - Math.round(48 * scale);
  while (textWidth(label) > maxLabelW && size > 11) {
    size -= 1;
    textSize(size);
  }
  const labelW = Math.min(Math.max(textWidth(label), 120 * scale), maxLabelW);
  const gap = Math.round(10 * scale);
  const total = btn + gap + labelW + gap + btn;
  const left = width / 2 - total / 2;

  arcPrevHit = { x: left, y, w: btn, h: btn };
  arcNextHit = { x: left + btn + gap + labelW + gap, y, w: btn, h: btn };

  noStroke();
  fill(36, 52, 88);
  rect(arcPrevHit.x, arcPrevHit.y, btn, btn, btn / 2);
  rect(arcNextHit.x, arcNextHit.y, btn, btn, btn / 2);
  fill(236, 242, 255);
  textAlign(CENTER, CENTER);
  textSize(phone ? Math.round(22 * scale) : 18);
  text("‹", arcPrevHit.x + btn / 2, arcPrevHit.y + btn / 2);
  text("›", arcNextHit.x + btn / 2, arcNextHit.y + btn / 2);
  textSize(size);
  textAlign(CENTER, CENTER);
  text(label, width / 2, y + btn / 2);
}

function drawRadiusSlider(phone, scale) {
  radiusHit = null;
  if (started) return;

  const size = phone ? Math.round(20 * scale) : 16;
  const rowH = phone ? Math.round(36 * scale) : 28;
  const knob = phone ? Math.round(22 * scale) : 16;
  const anchor = shapePrevHit ? shapePrevHit.y : startHit ? startHit.y : cy + arenaR;
  const y = anchor - rowH - Math.round(10 * scale);
  const label = "Width";
  textSize(size);
  const labelW = textWidth(label);
  const gap = Math.round(12 * scale);
  const trackW = Math.min(width - labelW - gap - Math.round(36 * scale), Math.round((phone ? 220 : 200) * scale));
  const total = labelW + gap + trackW;
  const left = width / 2 - total / 2;
  const trackX = left + labelW + gap;
  const trackY = y + rowH / 2;
  radiusHit = { x: trackX, y, w: trackW, h: rowH };

  noStroke();
  fill(236, 242, 255);
  textAlign(LEFT, CENTER);
  textSize(size);
  text(label, left, trackY);

  const trackH = phone ? Math.round(8 * scale) : 6;
  fill(36, 52, 88);
  rect(trackX, trackY - trackH / 2, trackW, trackH, trackH / 2);
  const t = radiusT == null ? 0 : radiusT;
  fill(156, 206, 255);
  rect(trackX, trackY - trackH / 2, Math.max(trackH, trackW * t), trackH, trackH / 2);
  fill(236, 242, 255);
  circle(trackX + trackW * t, trackY, knob);
}

function drawShapePicker(phone, scale) {
  shapePrevHit = null;
  shapeNextHit = null;
  if (started) return;

  let size = phone ? Math.round(20 * scale) : 16;
  const btn = phone ? Math.round(40 * scale) : 32;
  const anchor = arcPrevHit ? arcPrevHit.y : startHit ? startHit.y : cy + arenaR;
  const y = anchor - btn - Math.round(12 * scale);
  const label = SHAPE_CHOICES[shapeChoice].name;
  textSize(size);
  const maxLabelW = width - btn * 2 - Math.round(48 * scale);
  while (textWidth(label) > maxLabelW && size > 11) {
    size -= 1;
    textSize(size);
  }
  const labelW = Math.min(Math.max(textWidth(label), 120 * scale), maxLabelW);
  const gap = Math.round(10 * scale);
  const total = btn + gap + labelW + gap + btn;
  const left = width / 2 - total / 2;

  shapePrevHit = { x: left, y, w: btn, h: btn };
  shapeNextHit = { x: left + btn + gap + labelW + gap, y, w: btn, h: btn };

  noStroke();
  fill(36, 52, 88);
  rect(shapePrevHit.x, shapePrevHit.y, btn, btn, btn / 2);
  rect(shapeNextHit.x, shapeNextHit.y, btn, btn, btn / 2);
  fill(236, 242, 255);
  textAlign(CENTER, CENTER);
  textSize(phone ? Math.round(22 * scale) : 18);
  text("‹", shapePrevHit.x + btn / 2, shapePrevHit.y + btn / 2);
  text("›", shapeNextHit.x + btn / 2, shapeNextHit.y + btn / 2);
  textSize(size);
  textAlign(CENTER, CENTER);
  text(label, width / 2, y + btn / 2);
}

function drawSoundPicker(phone, scale) {
  soundPrevHit = null;
  soundNextHit = null;
  if (started) return;

  let size = phone ? Math.round(20 * scale) : 16;
  const btn = phone ? Math.round(40 * scale) : 32;
  const y = startHit ? startHit.y - btn - Math.round(12 * scale) : cy + arenaR;
  const label = SOUND_CHOICES[soundChoice].name;
  textSize(size);
  const maxLabelW = width - btn * 2 - Math.round(48 * scale);
  while (textWidth(label) > maxLabelW && size > 11) {
    size -= 1;
    textSize(size);
  }
  const labelW = Math.min(Math.max(textWidth(label), 120 * scale), maxLabelW);
  const gap = Math.round(10 * scale);
  const total = btn + gap + labelW + gap + btn;
  const left = width / 2 - total / 2;

  soundPrevHit = { x: left, y, w: btn, h: btn };
  soundNextHit = { x: left + btn + gap + labelW + gap, y, w: btn, h: btn };

  noStroke();
  fill(36, 52, 88);
  rect(soundPrevHit.x, soundPrevHit.y, btn, btn, btn / 2);
  rect(soundNextHit.x, soundNextHit.y, btn, btn, btn / 2);
  fill(236, 242, 255);
  textAlign(CENTER, CENTER);
  textSize(phone ? Math.round(22 * scale) : 18);
  text("‹", soundPrevHit.x + btn / 2, soundPrevHit.y + btn / 2);
  text("›", soundNextHit.x + btn / 2, soundNextHit.y + btn / 2);
  textSize(size);
  textAlign(CENTER, CENTER);
  text(label, width / 2, y + btn / 2);
}

function drawStartControl(phone, scale) {
  startHit = null;
  if (started) return;

  const size = phone ? Math.round(26 * scale) : 20;
  const label = "Start";
  textSize(size);
  const padX = Math.round((phone ? 28 : 22) * scale);
  const padY = Math.round((phone ? 12 : 10) * scale);
  const w = textWidth(label) + padX * 2;
  const h = size + padY * 2;
  const shareSize = phone ? Math.round(18 * scale) : 16;
  const shareBottom = phone ? Math.round(16 * scale) : 14;
  const gap = Math.round((phone ? 14 : 12) * scale);
  const x = cx - w / 2;
  const y = height - shareBottom - shareSize - gap - h;
  startHit = { x, y, w, h };

  noStroke();
  fill(236, 242, 255);
  rect(x, y, w, h, h / 2);
  fill(12, 18, 36);
  textAlign(CENTER, CENTER);
  text(label, cx, y + h / 2 + 1);
}

function drawSaveControl(phone, scale) {
  saveHit = null;
  if (!popped) return null;

  const size = phone ? Math.round(22 * scale) : 16;
  const shareSize = phone ? Math.round(18 * scale) : 16;
  const shareBottom = phone ? Math.round(16 * scale) : 14;
  let label = "";
  if (recordingState === "ready") label = saveNote || "Save video";
  else if (recordingState === "failed") label = "Video unavailable";
  else label = "Preparing video…";

  textSize(size);
  const padX = Math.round((phone ? 18 : 14) * scale);
  const padY = Math.round((phone ? 10 : 8) * scale);
  const w = textWidth(label) + padX * 2;
  const h = size + padY * 2;
  const gap = Math.round((phone ? 16 : 12) * scale);
  const y = height - shareBottom - shareSize - gap - h;
  const x = width / 2 - w / 2;

  if (recordingState === "ready") {
    saveHit = { x, y, w, h };
    noStroke();
    fill(236, 242, 255);
    rect(x, y, w, h, h / 2);
    fill(12, 18, 36);
    textAlign(CENTER, CENTER);
    text(label, width / 2, y + h / 2 + 1);
  } else {
    noStroke();
    fill(176, 196, 226);
    textAlign(CENTER, CENTER);
    text(label, width / 2, y + h / 2);
  }

  return y - Math.round((phone ? 14 : 10) * scale);
}

function drawShareLinkBottom(size, bottom) {
  textAlign(CENTER, TOP);
  textSize(size);
  const w = textWidth(SHARE_LABEL);
  const x = width / 2 - w / 2;
  const y = height - bottom - size;
  popLink = { x, y, w, h: size * 1.6 };
  noStroke();
  fill(156, 206, 255);
  text(SHARE_LABEL, width / 2, y);
  stroke(156, 206, 255);
  strokeWeight(Math.max(1, size * 0.06));
  line(x, y + size + 2, x + w, y + size + 2);
  noStroke();
}

function hitShareLink(x, y) {
  if (!popLink) return false;
  return (
    x >= popLink.x &&
    x <= popLink.x + popLink.w &&
    y >= popLink.y &&
    y <= popLink.y + popLink.h
  );
}

function openShareLink() {
  window.open(SHARE_URL, "_blank", "noopener,noreferrer");
}

function drawSoundModeHeader(x, y, maxW, size) {
  const label = "Sound Mode: " + SOUND_CHOICES[soundChoice].name;
  textAlign(LEFT, TOP);
  textSize(size);
  while (textWidth(label) > maxW && size > 12) {
    size -= 1;
    textSize(size);
  }
  fill(236, 242, 255);
  text(label, x, y);
}

function drawHud() {
  popLink = null;
  saveHit = null;
  startHit = null;
  soundPrevHit = null;
  soundNextHit = null;
  arcPrevHit = null;
  arcNextHit = null;
  shapePrevHit = null;
  shapeNextHit = null;
  radiusHit = null;
  if (flash > 0.04) {
    noStroke();
    fill(255, 255, 255, flash * 28);
    rect(0, 0, width, height);
  }

  noStroke();
  fill(236, 242, 255);
  const phone = phoneLayout();
  const scale = phone ? phoneScale() : 1;
  const pad = phone ? Math.round(18 * scale) : 24;
  textAlign(LEFT, TOP);

  if (phone) {
    let y = Math.round(16 * scale);
    fill(236, 242, 255);
    textSize(Math.round(26 * scale));
    if (popped) {
      text("The circle popped.", pad, y);
      y += Math.round(34 * scale);
      fill(206, 218, 242);
      textSize(Math.round(22 * scale));
      text("Press R, then Start.", pad, y);
      y += Math.round(30 * scale);
    } else {
      text("Balls: " + balls.length, pad, y);
      y += Math.round(36 * scale);
      drawSoundModeHeader(pad, y, width - pad * 2, Math.round(24 * scale));
      y += Math.round(34 * scale);
      fill(206, 218, 242);
      textSize(Math.round(22 * scale));
      text("At " + POP_AT + " balls the circle pops.", pad, y);
    }
    const resetY = drawSaveControl(true, scale);
    if (popped) {
      textAlign(CENTER, BOTTOM);
      fill(196, 210, 236);
      textSize(Math.round(18 * scale));
      text("R to reset", width / 2, resetY || height - Math.round(48 * scale));
    }
    drawStartControl(true, scale);
    drawSoundPicker(true, scale);
    drawArcPicker(true, scale);
    drawShapePicker(true, scale);
    drawRadiusSlider(true, scale);
    drawShareLinkBottom(Math.round(18 * scale), Math.round(16 * scale));
    return;
  }

  textSize(16);
  fill(236, 242, 255);
  let deskY = 22;
  if (popped) {
    text("The circle popped.", pad, deskY);
    fill(170, 186, 220);
    textSize(14);
    text("Press R, then Start.", pad, deskY + 24);
    deskY += 48;
  } else {
    text("Balls: " + balls.length, pad, deskY);
    drawSoundModeHeader(pad, deskY + 24, width - pad * 2, 16);
    fill(170, 186, 220);
    textSize(14);
    text("At " + POP_AT + " balls the circle pops.", pad, deskY + 48);
  }

  const resetY = drawSaveControl(false, 1);
  if (popped) {
    textAlign(CENTER, BOTTOM);
    fill(150, 166, 200);
    textSize(13);
    text("R to reset", width / 2, resetY || height - 40);
  }
  drawStartControl(false, 1);
  drawSoundPicker(false, 1);
  drawArcPicker(false, 1);
  drawShapePicker(false, 1);
  drawRadiusSlider(false, 1);
  drawShareLinkBottom(16, 14);
}

function mousePressed() {
  if (!started) {
    if (hitRadiusSlider(mouseX, mouseY)) {
      radiusDrag = true;
      setRadiusFromX(mouseX);
    } else if (hitRect(shapePrevHit, mouseX, mouseY)) cycleShape(-1);
    else if (hitRect(shapeNextHit, mouseX, mouseY)) cycleShape(1);
    else if (hitRect(arcPrevHit, mouseX, mouseY)) cycleArc(-1);
    else if (hitRect(arcNextHit, mouseX, mouseY)) cycleArc(1);
    else if (hitRect(soundPrevHit, mouseX, mouseY)) cycleSound(-1);
    else if (hitRect(soundNextHit, mouseX, mouseY)) cycleSound(1);
    else if (hitStartButton(mouseX, mouseY)) requestStart();
    else if (hitShareLink(mouseX, mouseY)) openShareLink();
    return;
  }
  unlockAudio();
  if (hitSaveButton(mouseX, mouseY)) {
    requestSave();
    return;
  }
  if (hitShareLink(mouseX, mouseY)) {
    openShareLink();
  }
}

function mouseDragged() {
  if (radiusDrag) {
    setRadiusFromX(mouseX);
    return false;
  }
}

function mouseReleased() {
  radiusDrag = false;
}

function touchStarted() {
  if (!started) {
    if (hitRadiusSlider(mouseX, mouseY)) {
      radiusDrag = true;
      setRadiusFromX(mouseX);
    } else if (hitRect(shapePrevHit, mouseX, mouseY)) cycleShape(-1);
    else if (hitRect(shapeNextHit, mouseX, mouseY)) cycleShape(1);
    else if (hitRect(arcPrevHit, mouseX, mouseY)) cycleArc(-1);
    else if (hitRect(arcNextHit, mouseX, mouseY)) cycleArc(1);
    else if (hitRect(soundPrevHit, mouseX, mouseY)) cycleSound(-1);
    else if (hitRect(soundNextHit, mouseX, mouseY)) cycleSound(1);
    else if (hitStartButton(mouseX, mouseY)) requestStart();
    else if (hitShareLink(mouseX, mouseY)) openShareLink();
    return false;
  }
  unlockAudio();
  if (hitSaveButton(mouseX, mouseY)) {
    requestSave();
    return false;
  }
  if (hitShareLink(mouseX, mouseY)) {
    openShareLink();
  }
  return false;
}

function touchMoved() {
  if (radiusDrag) {
    setRadiusFromX(mouseX);
    return false;
  }
}

function touchEnded() {
  radiusDrag = false;
  return false;
}

function keyPressed() {
  if (key === "r" || key === "R") resetGame();
}

window.__circleSplit = function () {
  return {
    balls: balls.length,
    splits: splits,
    popped: popped,
    started: started,
    sound: SOUND_CHOICES[soundChoice].name,
    arc: arcChoices()[constrain(arcChoice, 0, arcChoices().length - 1)].name,
    shape: SHAPE_CHOICES[shapeChoice].name,
    zoneSide: zoneSide,
    zoneS: zoneS,
    startHit: startHit,
    shapePrevHit: shapePrevHit,
    shapeNextHit: shapeNextHit,
    arcPrevHit: arcPrevHit,
    arcNextHit: arcNextHit,
    startReady: !!startHit,
    ball: balls[0] ? { x: balls[0].x, y: balls[0].y } : null,
    arena: { cx: cx, cy: cy, r: arenaR },
    radiusT: radiusT,
    radiusHit: radiusHit,
    songStep: songStep,
    audio: audioCtx ? audioCtx.state : "locked",
    audioPeak: audioPeak,
    colors: balls.slice(0, 8).map((b) => ROYGBIV[b.colorIndex].name),
    zoneAngle: zoneAngle,
    recording: recordingState,
    videoBytes: recordedBlob ? recordedBlob.size : 0,
    videoType: recordedBlob ? recordedBlob.type : recordMime,
    saveNote: saveNote,
    tracks: mediaRecorder ? mediaRecorder.stream.getTracks().map((track) => track.kind) : [],
  };
};
