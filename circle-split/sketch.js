/**
 * Circle Split
 * Balls bounce forever inside a circle.
 * A glowing pad orbits the rim. Hit it and the ball splits into two
 * balls of the next ROYGBIV color: red makes orange, orange makes yellow.
 * At 500 balls the circle pops and the balls fly out.
 *
 * Click / tap inside the circle to drop another ball.
 * R resets.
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
const SPLIT_COOLDOWN = 22;
const POP_AT = 500;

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
const SHARE_URL = "https://moisestrejo.com/circle_split";
const SHARE_LABEL = "moisestrejo.com/circle_split";

function setup() {
  createCanvas(windowWidth, windowHeight);
  layoutArena();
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

function layoutArena() {
  viewScale = constrain(Math.min(width, height) / 820, 0.48, 1.2);
  ballR = BALL_R * viewScale;
  const phone = phoneLayout();
  const scale = phone ? phoneScale() : 1;
  const topSafe = phone ? Math.round(176 * scale) : 96;
  const bottomSafe = phone ? Math.round(108 * scale) : 88;
  const availH = Math.max(160, height - topSafe - bottomSafe);
  arenaR = Math.min(width * 0.42, availH * 0.44);
  cx = width / 2;
  cy = topSafe + availH / 2;
  for (const b of balls) b.r = ballR;
}

function fitCanvas() {
  if (width !== windowWidth || height !== windowHeight) windowResized();
}

function resetGame() {
  balls = [];
  bursts = [];
  sparks = [];
  zoneAngle = -Math.PI / 2;
  splits = 0;
  flash = 0;
  popped = false;
  popRing = 0;
  spawnBall(cx - arenaR * 0.28, cy + arenaR * 0.12, 4.6 * viewScale, -0.55, 0);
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

  if (!popped) {
    zoneAngle += ZONE_SPEED * frameScale;
    if (zoneAngle > Math.PI) zoneAngle -= Math.PI * 2;
  }

  updateBalls();
  if (!popped && balls.length >= POP_AT) popArena();
  updateBursts();
  updateSparks();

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

function drawBackdrop() {
  noStroke();
  for (let i = 7; i >= 1; i--) {
    const a = 10 + i * 3;
    fill(18, 28, 58, a);
    circle(cx, cy, arenaR * 2 + i * 46 * viewScale);
  }
}

function drawArena() {
  noFill();
  stroke(90, 120, 190, 70);
  strokeWeight(10 * viewScale);
  circle(cx, cy, arenaR * 2);
  stroke(210, 226, 255);
  strokeWeight(3 * viewScale);
  circle(cx, cy, arenaR * 2);

  noStroke();
  fill(230, 238, 255, 28);
  circle(cx, cy, 8);
}

function drawZone() {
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

function unlockAudio() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  if (!audioCtx) {
    audioCtx = new Ctx();
    masterGain = audioCtx.createGain();
    masterGain.gain.value = 1;
    audioAnalyser = audioCtx.createAnalyser();
    audioAnalyser.fftSize = 2048;
    masterGain.connect(audioAnalyser);
    audioAnalyser.connect(audioCtx.destination);
  }

  const startPending = () => {
    if (!audioCtx || audioCtx.state !== "running" || !pendingPop) return;
    const kind = pendingPop;
    pendingPop = 0;
    startPop(kind === 2);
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
  const now = millis();
  if (now - lastSplitSound < 45) return;
  lastSplitSound = now;
  playPop(false);
}

function popArena() {
  popped = true;
  flash = 1;
  popRing = arenaR;
  playPop(true);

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
  circle(cx, cy, popRing * 2);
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

function bounceWall(b) {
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

function splitBall(b) {
  splits += 1;
  flash = 1;
  playSplitPop();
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

function drawHud() {
  popLink = null;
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
      text("Press R to start again.", pad, y);
    } else {
      text("Balls  " + balls.length, pad, y);
      y += Math.round(36 * scale);
      fill(206, 218, 242);
      textSize(Math.round(22 * scale));
      text("Hit the highlighted arc", pad, y);
      y += Math.round(30 * scale);
      text("and the ball splits in two.", pad, y);
      y += Math.round(30 * scale);
      text("At " + POP_AT + " balls the circle pops.", pad, y);
      if (!audioCtx || audioCtx.state !== "running") {
        y += Math.round(30 * scale);
        text("Click to turn on sound.", pad, y);
      }
    }
    textAlign(CENTER, BOTTOM);
    fill(196, 210, 236);
    textSize(Math.round(18 * scale));
    text(
      popped ? "R to reset" : "Tap inside the circle to drop a ball",
      width / 2,
      height - Math.round(48 * scale)
    );
    drawShareLinkBottom(Math.round(18 * scale), Math.round(16 * scale));
    return;
  }

  textSize(16);
  fill(236, 242, 255);
  if (popped) {
    text("The circle popped.", pad, 22);
    fill(170, 186, 220);
    textSize(14);
    text("Press R to start again.", pad, 46);
  } else {
    text("Balls  " + balls.length, pad, 22);
    fill(170, 186, 220);
    textSize(14);
    text("Hit the highlighted arc and the ball splits in two.", pad, 48);
    text("At " + POP_AT + " balls the circle pops.", pad, 68);
    if (!audioCtx || audioCtx.state !== "running") {
      text("Click to turn on sound.", pad, 88);
    }
  }

  textAlign(CENTER, BOTTOM);
  fill(150, 166, 200);
  textSize(13);
  text(
    popped ? "R to reset" : "Click inside the circle to drop a ball    ·    R to reset",
    width / 2,
    height - 40
  );
  drawShareLinkBottom(16, 14);
}

let lastDropFrame = -10;

function mousePressed() {
  unlockAudio();
  if (hitShareLink(mouseX, mouseY)) {
    openShareLink();
    return;
  }
  dropBall(mouseX, mouseY);
}

function touchStarted() {
  unlockAudio();
  if (hitShareLink(mouseX, mouseY)) {
    openShareLink();
    return false;
  }
  dropBall(mouseX, mouseY);
  return false;
}

function dropBall(x, y) {
  if (popped) return;
  if (frameCount === lastDropFrame) return;
  lastDropFrame = frameCount;
  const dx = x - cx;
  const dy = y - cy;
  if (Math.hypot(dx, dy) > arenaR - ballR * 2) return;

  const angle = Math.atan2(cy - y, cx - x) + random(-0.8, 0.8);
  spawnBall(x, y, random(MIN_SPEED, MAX_SPEED * 0.8) * viewScale, angle, 0);
}

function keyPressed() {
  unlockAudio();
  if (key === "r" || key === "R") resetGame();
}

window.__circleSplit = function () {
  return {
    balls: balls.length,
    splits: splits,
    popped: popped,
    audio: audioCtx ? audioCtx.state : "locked",
    audioPeak: audioPeak,
    colors: balls.slice(0, 8).map((b) => ROYGBIV[b.colorIndex].name),
    zoneAngle: zoneAngle,
  };
};
