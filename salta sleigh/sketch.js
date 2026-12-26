/**
 * Salta Sleigh
 * Hold W / Up / mouse / touch to fly.
 * Space shoots. Eat cookies, grab bullets, dodge or blast obstacles.
 * Touch the ground and the round ends. Spend money in the workshop.
 */

const GROUND_H = 78;
const PLAYER_X_RATIO = 0.2;
const GRAVITY = 0.24;
const THRUST = 0.42;
const MAX_FALL = 7.2;
const MAX_RISE = -5.4;
const BASE_TANK = 100;
const BASE_DRAIN = 0.26;
const BASE_PAY = 2.2;
const COOKIE_CASH = 9;
const COOKIE_FUEL = 14;
const HIT_RADIUS = 16;
const MAX_AMMO = 12;
const START_AMMO = 4;
const BULLET_SPEED = 11;
const SHOOT_COOLDOWN = 12;
const START_LIVES = 3;
const MAX_LIVES = 5;
const HIT_INVULN = 42;
const HURT_FLASH = 16;
const SNOW_GRAVITY = 0.18;

const UPGRADES = [
  {
    id: "flight",
    name: "Longer Flight",
    blurb: "Thrust burns fuel more slowly",
    max: 8,
    cost: (lv) => 18 + lv * 16,
  },
  {
    id: "tank",
    name: "Bigger Tank",
    blurb: "Carry more flight fuel",
    max: 8,
    cost: (lv) => 16 + lv * 14,
  },
  {
    id: "payday",
    name: "Cookie Payday",
    blurb: "Earn more money every second",
    max: 8,
    cost: (lv) => 20 + lv * 18,
  },
  {
    id: "magnet",
    name: "Cookie Magnet",
    blurb: "Cookies pull toward the sleigh",
    max: 6,
    cost: (lv) => 22 + lv * 20,
  },
];

let state = "title";
let player;
let cookies = [];
let ammoPacks = [];
let lifePickups = [];
let shots = [];
let snowballs = [];
let obstacles = [];
let particles = [];
let stars = [];
let hills = [];
let houses = [];
let keys = {};
let pointerDown = false;
let money = 0;
let round = 1;
let fuel = BASE_TANK;
let ammo = START_AMMO;
let lives = START_LIVES;
let invuln = 0;
let hurtFlash = 0;
let hazardLock = false;
let distance = 0;
let roundCash = 0;
let scrollX = 0;
let spawnCookieIn = 36;
let spawnAmmoIn = 80;
let spawnLifeIn = 900;
let spawnCatapultIn = 240;
let spawnObstacleIn = 70;
let shootWait = 0;
let crashReason = "";
let shopHover = -1;
let nextHover = false;
let levels = { flight: 0, tank: 0, payday: 0, magnet: 0 };

function setup() {
  pixelDensity(1);
  createCanvas(windowWidth, windowHeight);
  textFont("Comic Sans MS");
  drawingContext.font = '20px "Comic Sans MS"';
  noStroke();
  makeSky();
  resetPlayer();
}

function windowResized() {
  pixelDensity(1);
  resizeCanvas(windowWidth, windowHeight);
  makeSky();
}

function frameScale() {
  return constrain(deltaTime / (1000 / 60), 0.25, 2.5);
}

function makeSky() {
  stars = [];
  for (let i = 0; i < 70; i++) {
    stars.push({
      x: random(width),
      y: random(height * 0.72),
      s: random(1, 2.2),
    });
  }
  hills = [];
  for (let i = 0; i < 8; i++) {
    hills.push({ x: i * 280, w: random(220, 360), h: random(36, 90) });
  }
  houses = [];
  for (let i = 0; i < 7; i++) {
    houses.push({
      x: i * 340 + random(40),
      w: random(46, 78),
      h: random(40, 70),
    });
  }
}

function tankMax() {
  return BASE_TANK + levels.tank * 22;
}

function drainRate() {
  return BASE_DRAIN * (1 - levels.flight * 0.08);
}

function payRate() {
  return BASE_PAY + levels.payday * 1.4;
}

function magnetRange() {
  return levels.magnet === 0 ? 0 : 48 + levels.magnet * 28;
}

function scrollSpeed() {
  return 3.15 + (round - 1) * 0.32;
}

function groundY() {
  return height - GROUND_H;
}

function playerX() {
  return width * PLAYER_X_RATIO;
}

function sleighBob() {
  return player ? sin(player.bob) * 1.6 : 0;
}

function reindeerPoints() {
  const scale = 0.92;
  const y = player.y + sleighBob();
  return [
    { x: playerX() + 40 * scale, y: y + 8 * scale, r: 16 },
    { x: playerX() + 74 * scale, y: y - 8 * scale, r: 16 },
  ];
}

function pickupHits(x, y, r) {
  if (dist(playerX(), player.y, x, y) < HIT_RADIUS + r) return true;
  for (const deer of reindeerPoints()) {
    if (dist(deer.x, deer.y, x, y) < deer.r + r) return true;
  }
  return false;
}

function cookieGap() {
  const scarcity = distance * 0.045 + (round - 1) * 14;
  return min(150, 46 + scarcity) + random(-6, 8);
}

function resetPlayer() {
  player = {
    y: height * 0.38,
    vy: 0,
    bob: 0,
  };
}

function startRound() {
  state = "fly";
  cookies = [];
  ammoPacks = [];
  lifePickups = [];
  shots = [];
  snowballs = [];
  obstacles = [];
  particles = [];
  distance = 0;
  roundCash = 0;
  fuel = tankMax();
  ammo = START_AMMO;
  lives = START_LIVES;
  invuln = 0;
  hurtFlash = 0;
  hazardLock = false;
  scrollX = 0;
  spawnCookieIn = 24;
  spawnAmmoIn = 70;
  spawnLifeIn = 780 + floor(random(240));
  spawnCatapultIn = 220 + floor(random(80));
  spawnObstacleIn = 70;
  shootWait = 18;
  crashReason = "";
  resetPlayer();
}

function endRound(reason) {
  if (state !== "fly") return;
  state = "shop";
  crashReason = reason;
  pointerDown = false;
}

function thrusting() {
  return (
    pointerDown ||
    keys[87] ||
    keys[UP_ARROW] ||
    keyIsDown(87) ||
    keyIsDown(UP_ARROW)
  );
}

function jetting() {
  return state === "fly" && fuel > 0 && (keys[UP_ARROW] || keyIsDown(UP_ARROW));
}

function tryShoot() {
  if (state !== "fly" || ammo <= 0 || shootWait > 0) return;
  ammo -= 1;
  shootWait = SHOOT_COOLDOWN;
  shots.push({
    x: playerX() + 52,
    y: player.y - 2,
    vx: BULLET_SPEED,
  });
}

function spawnCookie() {
  cookies.push({
    x: width + 30,
    y: random(90, groundY() - 70),
    r: 11,
  });
}

function spawnAmmo() {
  ammoPacks.push({
    x: width + 30,
    y: random(100, groundY() - 80),
    r: 10,
  });
}

function spawnLife() {
  lifePickups.push({
    x: width + 30,
    y: random(110, groundY() - 90),
    r: 12,
  });
}

function loseLife(reason) {
  if (invuln > 0 || state !== "fly") return;
  lives -= 1;
  invuln = HIT_INVULN;
  hurtFlash = HURT_FLASH;
  player.vy = min(player.vy, -3.4);
  player.y = max(28, player.y - 12);
  burst(playerX(), player.y, color(255, 90, 80), 10);
  if (lives <= 0) {
    lives = 0;
    endRound(reason);
  }
}

function obstacleHitsPlayer(o) {
  if (circleRectHit(playerX(), player.y, HIT_RADIUS - 2, o.x, o.y, o.w, o.h)) {
    return true;
  }
  if (o.type === "chimney") {
    const house = chimneyHouse(o);
    if (circleRectHit(playerX(), player.y, HIT_RADIUS - 2, house.x, house.y, house.w, house.h)) {
      return true;
    }
  }
  return false;
}

function chimneyHouse(o) {
  return {
    x: o.x - 24,
    y: groundY() - 46,
    w: 76,
    h: 46,
  };
}

function spawnCatapult() {
  obstacles.push({
    type: "catapult",
    x: width + 30,
    y: groundY() - 30,
    w: 44,
    h: 30,
    thrown: false,
    warned: false,
    warnIn: 0,
  });
}

function throwSnowball(o) {
  const sx = o.x + o.w * 0.72;
  const sy = o.y + 2;
  const dx = playerX() - sx;
  const dy = player.y - sy;
  const t = constrain(abs(dx) / 4.4, 26, 64);
  snowballs.push({
    x: sx,
    y: sy,
    vx: dx / t,
    vy: dy / t - 0.11 * t,
    r: 8,
  });
}

function spawnObstacle() {
  const kindRoll = random();
  if (kindRoll < 0.24) {
    const houseH = 46;
    const chimH = random(36, 92 + min(round, 8) * 4);
    obstacles.push({
      type: "chimney",
      x: width + 54,
      y: groundY() - houseH - chimH,
      w: 22,
      h: chimH,
    });
  } else if (kindRoll < 0.44) {
    const h = random(80, 150);
    obstacles.push({
      type: "tree",
      x: width + 30,
      y: groundY() - h,
      w: 36,
      h,
    });
  } else if (kindRoll < 0.70) {
    obstacles.push({
      type: "snowman",
      x: width + 30,
      y: groundY() - 62,
      w: 32,
      h: 62,
    });
  } else {
    obstacles.push({
      type: "bat",
      x: width + 30,
      y: random(100, groundY() - 120),
      w: 36,
      h: 20,
      flap: random(TWO_PI),
    });
  }
}

function circleRectHit(cx, cy, cr, rx, ry, rw, rh) {
  const nx = constrain(cx, rx, rx + rw);
  const ny = constrain(cy, ry, ry + rh);
  const dx = cx - nx;
  const dy = cy - ny;
  return dx * dx + dy * dy < cr * cr;
}

function burst(x, y, col, n) {
  for (let i = 0; i < n; i++) {
    particles.push({
      x,
      y,
      vx: random(-3.2, 3.2),
      vy: random(-3.6, 1.4),
      life: random(8, 16),
      col,
      s: random(2, 5),
    });
  }
}

function updateParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 0.08 * dt;
    p.life -= dt;
    if (p.life <= 0) particles.splice(i, 1);
  }
}

function updateFlight() {
  const dt = frameScale();
  const speed = scrollSpeed() * dt;
  scrollX += speed;
  distance += speed * 0.08;

  const pay = (payRate() / 60) * dt;
  money += pay;
  roundCash += pay;

  player.bob += 0.18 * dt;
  player.vy += GRAVITY * dt;
  if (thrusting() && fuel > 0) {
    player.vy -= THRUST * dt;
    fuel = max(0, fuel - drainRate() * dt);
  }
  if (jetting()) {
    particles.push({
      x: playerX() - 8 + random(-3, 3),
      y: player.y + 14,
      vx: random(-0.6, 0.6),
      vy: random(1.6, 3.4),
      life: random(8, 16),
      col: color(255, random(140, 220), 60, 210),
      s: random(3, 6),
    });
  }
  player.vy = constrain(player.vy, MAX_RISE, MAX_FALL);
  player.y += player.vy * dt;
  if (player.y < 28) {
    player.y = 28;
    player.vy = 0;
  }

  if (shootWait > 0) shootWait -= dt;
  if (invuln > 0) invuln -= dt;
  if (hurtFlash > 0) hurtFlash -= dt;
  if (keys[32] || keyIsDown(32)) tryShoot();

  spawnCookieIn -= dt;
  if (spawnCookieIn <= 0) {
    spawnCookie();
    spawnCookieIn = cookieGap();
  }

  spawnAmmoIn -= dt;
  if (spawnAmmoIn <= 0) {
    spawnAmmo();
    spawnAmmoIn = 78 + random(-10, 18);
  }

  spawnLifeIn -= dt;
  if (spawnLifeIn <= 0) {
    spawnLife();
    spawnLifeIn = 1100 + floor(random(500));
  }

  spawnObstacleIn -= dt;
  if (spawnObstacleIn <= 0) {
    spawnObstacle();
    spawnObstacleIn = max(42, 88 - round * 4 + random(-10, 16));
  }

  spawnCatapultIn -= dt;
  if (spawnCatapultIn <= 0) {
    spawnCatapult();
    spawnCatapultIn = 420 + floor(random(180));
  }

  const magnet = magnetRange();
  for (let i = cookies.length - 1; i >= 0; i--) {
    const c = cookies[i];
    c.x -= speed;
    if (magnet > 0) {
      const dx = playerX() - c.x;
      const dy = player.y - c.y;
      const d = sqrt(dx * dx + dy * dy);
      if (d < magnet && d > 1) {
        c.x += (dx / d) * 3.4 * dt;
        c.y += (dy / d) * 3.4 * dt;
      }
    }
    if (pickupHits(c.x, c.y, c.r)) {
      money += COOKIE_CASH;
      roundCash += COOKIE_CASH;
      fuel = min(tankMax(), fuel + COOKIE_FUEL);
      burst(c.x, c.y, color(232, 176, 84), 8);
      cookies.splice(i, 1);
      continue;
    }
    if (c.x < -30) cookies.splice(i, 1);
  }

  for (let i = ammoPacks.length - 1; i >= 0; i--) {
    const a = ammoPacks[i];
    a.x -= speed;
    if (pickupHits(a.x, a.y, a.r)) {
      ammo = min(MAX_AMMO, ammo + 3);
      burst(a.x, a.y, color(120, 210, 255), 8);
      ammoPacks.splice(i, 1);
      continue;
    }
    if (a.x < -30) ammoPacks.splice(i, 1);
  }

  for (let i = lifePickups.length - 1; i >= 0; i--) {
    const heart = lifePickups[i];
    heart.x -= speed;
    if (pickupHits(heart.x, heart.y, heart.r)) {
      lives = min(MAX_LIVES, lives + 1);
      burst(heart.x, heart.y, color(255, 90, 120), 10);
      lifePickups.splice(i, 1);
      continue;
    }
    if (heart.x < -30) lifePickups.splice(i, 1);
  }

  for (let i = shots.length - 1; i >= 0; i--) {
    const b = shots[i];
    b.x += (b.vx - scrollSpeed() * 0.15) * dt;
    let hit = false;
    for (let j = obstacles.length - 1; j >= 0; j--) {
      const o = obstacles[j];
      const house = o.type === "chimney" ? chimneyHouse(o) : null;
      if (
        circleRectHit(b.x, b.y, 4, o.x, o.y, o.w, o.h) ||
        (house && circleRectHit(b.x, b.y, 4, house.x, house.y, house.w, house.h))
      ) {
        burst(o.x + o.w / 2, o.y + o.h / 2, color(255, 220, 120), 10);
        obstacles.splice(j, 1);
        hit = true;
        break;
      }
    }
    if (!hit) {
      for (let j = snowballs.length - 1; j >= 0; j--) {
        const s = snowballs[j];
        if (dist(b.x, b.y, s.x, s.y) < 4 + s.r) {
          burst(s.x, s.y, color(230, 240, 255), 8);
          snowballs.splice(j, 1);
          hit = true;
          break;
        }
      }
    }
    if (hit || b.x > width + 20) shots.splice(i, 1);
  }

  for (let i = obstacles.length - 1; i >= 0; i--) {
    const o = obstacles[i];
    o.x -= speed;
    if (o.type === "bat") {
      o.flap += 0.25 * dt;
      o.y += sin(o.flap) * 0.6 * dt;
    }
    if (o.type === "catapult" && !o.thrown) {
      if (!o.warned && o.x < width - 8) {
        o.warned = true;
        o.warnIn = 34;
      }
      if (o.warned) {
        o.warnIn -= dt;
        if (o.warnIn <= 0) {
          throwSnowball(o);
          o.thrown = true;
        }
      }
    }
    if (obstacleHitsPlayer(o)) {
      if (!hazardLock) loseLife("You hit a " + o.type + "!");
      hazardLock = true;
      if (state !== "fly") return;
    }
    const cullX = o.type === "chimney" ? chimneyHouse(o).x : o.x;
    if (cullX + (o.type === "chimney" ? 76 : o.w) < -20) obstacles.splice(i, 1);
  }

  for (let i = snowballs.length - 1; i >= 0; i--) {
    const s = snowballs[i];
    s.x += (s.vx - scrollSpeed()) * dt;
    s.vy += SNOW_GRAVITY * dt;
    s.y += s.vy * dt;
    if (pickupHits(s.x, s.y, s.r)) {
      if (!hazardLock) loseLife("A snowball hit you!");
      hazardLock = true;
      snowballs.splice(i, 1);
      if (state !== "fly") return;
      continue;
    }
    if (s.x < -30 || s.y > height + 20) snowballs.splice(i, 1);
  }

  if (player.y + HIT_RADIUS >= groundY()) {
    player.y = groundY() - HIT_RADIUS - 8;
    player.vy = -4.5;
    if (!hazardLock) loseLife("You touched the ground!");
    hazardLock = true;
  } else if (!obstacles.some(obstacleHitsPlayer)) {
    hazardLock = false;
  }
}

function drawSky() {
  const ctx = drawingContext;
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, "#08102a");
  sky.addColorStop(1, "#1c305c");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);
  noStroke();
  fill(255, 244, 200);
  circle(width * 0.82, 92, 56);

  fill(255);
  for (const s of stars) circle(s.x, s.y, s.s);

  fill(18, 32, 64);
  for (const h of hills) {
    const x = ((h.x - scrollX * 0.25) % (width + 400)) - 120;
    ellipse(x + h.w / 2, groundY() + 8, h.w, h.h * 2);
  }

  for (const house of houses) {
    const x = ((house.x - scrollX * 0.45) % (width + 420)) - 140;
    fill(22, 28, 48);
    rect(x, groundY() - house.h, house.w, house.h);
    fill(180, 70, 70);
    triangle(
      x - 6,
      groundY() - house.h,
      x + house.w / 2,
      groundY() - house.h - 18,
      x + house.w + 6,
      groundY() - house.h
    );
    fill(255, 210, 90, 180);
    rect(x + 10, groundY() - house.h + 14, 10, 10);
  }

  fill(236, 242, 255);
  rect(0, groundY(), width, GROUND_H);
  fill(210, 222, 240);
  rect(0, groundY(), width, 8);
}

function drawReindeer(x, y, shade) {
  fill(shade);
  ellipse(x, y, 26, 11);
  ellipse(x + 13, y - 4, 11, 9);
  stroke(shade);
  strokeWeight(2);
  line(x - 7, y + 4, x - 9, y + 12);
  line(x + 5, y + 4, x + 7, y + 12);
  stroke(210, 186, 130);
  strokeWeight(1.5);
  line(x + 13, y - 8, x + 10, y - 15);
  line(x + 15, y - 8, x + 18, y - 15);
  noStroke();
  fill(220, 42, 48);
  circle(x + 18, y - 3, 4);
}

function drawJet() {
  if (!jetting()) return;
  const x = playerX();
  const y = player.y + sin(player.bob) * 1.6;
  const flicker = 0.75 + 0.25 * sin(frameCount * 0.9);
  const len = 16 + 8 * flicker;
  push();
  translate(x - 4, y + 10);
  noStroke();
  fill(255, 120, 40, 180);
  triangle(-7, 0, 7, 0, 0, len);
  fill(255, 210, 70, 220);
  triangle(-4, 0, 4, 0, 0, len * 0.62);
  fill(255, 250, 210, 230);
  triangle(-2, 0, 2, 0, 0, len * 0.32);
  pop();
}

function drawSleigh() {
  if (hurtFlash > 0 && floor(hurtFlash / 3) % 2 === 0) return;
  const x = playerX();
  const y = player.y + sin(player.bob) * 1.6;
  push();
  translate(x, y);
  scale(0.92);

  stroke(120, 48, 36);
  strokeWeight(1.5);
  line(10, 0, 28, 1);
  line(10, 2, 26, 10);
  noStroke();

  drawReindeer(30, 12, color(104, 64, 36));
  drawReindeer(64, -6, color(146, 92, 50));

  fill(176, 32, 46);
  rect(-22, -6, 34, 16, 4);
  fill(222, 178, 72);
  rect(-20, 8, 30, 3, 1);

  fill(196, 38, 50);
  ellipse(-6, -12, 16, 16);
  fill(255, 226, 198);
  circle(-5, -22, 9);
  fill(250);
  ellipse(-5, -18, 11, 6);
  fill(196, 38, 50);
  triangle(-11, -25, -4, -34, 3, -24);
  fill(250);
  circle(3, -24, 4);

  pop();
}

function drawCookie(c) {
  fill(214, 154, 72);
  circle(c.x, c.y, c.r * 2);
  fill(120, 72, 32);
  circle(c.x - 3, c.y - 2, 3);
  circle(c.x + 3, c.y + 2, 2.5);
}

function drawAmmo(a) {
  fill(90, 190, 230);
  rect(a.x - 8, a.y - 6, 16, 12, 3);
  fill(240, 250, 255);
  rect(a.x - 2, a.y - 8, 4, 16, 1);
}

function drawLife(heart) {
  fill(230, 50, 80);
  circle(heart.x - 5, heart.y - 3, 11);
  circle(heart.x + 5, heart.y - 3, 11);
  triangle(heart.x - 10, heart.y - 1, heart.x + 10, heart.y - 1, heart.x, heart.y + 11);
}

function drawSnowball(s) {
  fill(245, 250, 255);
  circle(s.x, s.y, s.r * 2);
  fill(210, 224, 240);
  circle(s.x + 2, s.y + 2, 5);
}

function drawShot(b) {
  fill(255, 230, 120);
  ellipse(b.x, b.y, 10, 4);
}

function drawObstacle(o) {
  if (o.type === "chimney") {
    const house = chimneyHouse(o);
    fill(168, 92, 62);
    rect(house.x, house.y, house.w, house.h);
    fill(140, 48, 48);
    triangle(house.x - 6, house.y, house.x + house.w / 2, house.y - 22, house.x + house.w + 6, house.y);
    fill(255, 214, 110);
    rect(house.x + 12, house.y + 16, 12, 12);
    rect(house.x + 50, house.y + 16, 12, 12);
    fill(92, 48, 42);
    rect(o.x, o.y, o.w, o.h);
    fill(70, 36, 32);
    rect(o.x - 3, o.y, o.w + 6, 8);
  } else if (o.type === "tree") {
    fill(92, 58, 32);
    rect(o.x + o.w / 2 - 4, o.y + o.h - 20, 8, 20);
    fill(28, 110, 58);
    triangle(o.x, o.y + o.h - 16, o.x + o.w / 2, o.y, o.x + o.w, o.y + o.h - 16);
  } else if (o.type === "snowman") {
    fill(245);
    circle(o.x + 16, o.y + 46, 28);
    circle(o.x + 16, o.y + 24, 20);
    circle(o.x + 16, o.y + 8, 14);
    fill(20);
    circle(o.x + 12, o.y + 6, 3);
    circle(o.x + 20, o.y + 6, 3);
    fill(240, 130, 36);
    triangle(o.x + 16, o.y + 9, o.x + 30, o.y + 11, o.x + 16, o.y + 13);
  } else if (o.type === "catapult") {
    fill(110, 72, 40);
    rect(o.x + 4, o.y + 16, 36, 12, 3);
    fill(70, 46, 28);
    circle(o.x + 12, o.y + 28, 10);
    circle(o.x + 32, o.y + 28, 10);
    stroke(90, 58, 32);
    strokeWeight(4);
    line(o.x + 10, o.y + 16, o.x + 34, o.y + 2);
    noStroke();
    fill(235, 242, 250);
    circle(o.x + 36, o.y + 1, 10);
    if (o.warned && !o.thrown) {
      fill(255, 220, 70);
      textAlign(CENTER, CENTER);
      textSize(28);
      text("!", o.x + o.w / 2, o.y - 22);
    }
  } else {
    push();
    translate(o.x + o.w / 2, o.y + o.h / 2);
    const wing = 6 + sin(o.flap) * 6;
    fill(70, 90, 150);
    ellipse(0, 0, 14, 10);
    triangle(-4, 0, -20, -wing, -6, 4);
    triangle(4, 0, 20, -wing, 6, 4);
    pop();
  }
}

function drawBar(x, y, w, pct, fillCol, label) {
  fill(30, 40, 60);
  rect(x, y, w, 14, 6);
  fill(fillCol);
  rect(x, y, w * constrain(pct, 0, 1), 14, 6);
  fill(255);
  textAlign(RIGHT, TOP);
  textSize(13);
  text(label, x + w, y + 18);
}

function drawHud() {
  fill(0, 0, 0, 90);
  rect(16, 16, 250, 104, 10);
  fill(255);
  textAlign(LEFT, TOP);
  textSize(15);
  text("Round " + round, 28, 24);
  text("Money  $" + floor(money), 28, 44);
  text("Distance  " + floor(distance) + " m", 28, 64);
  text("Lives  " + lives, 28, 84);

  const barW = 180;
  drawBar(
    width - barW - 24,
    22,
    barW,
    fuel / tankMax(),
    fuel / tankMax() > 0.25 ? color(255, 196, 80) : color(230, 80, 70),
    "Fuel"
  );
  drawBar(
    width - barW - 24,
    58,
    barW,
    ammo / MAX_AMMO,
    color(110, 200, 240),
    "Bullets  " + ammo
  );

  if (fuel <= 0) {
    fill(255, 180, 90);
    textAlign(CENTER, TOP);
    textSize(16);
    text("Tank empty — glide and fall!", width / 2, 18);
  }
}

function shopLayout() {
  const cards = [];
  const cardW = min(280, width * 0.42);
  const cardH = 118;
  const gap = 16;
  const totalW = cardW * 2 + gap;
  const startX = width / 2 - totalW / 2;
  const startY = height * 0.34;
  for (let i = 0; i < UPGRADES.length; i++) {
    const col = i % 2;
    const row = floor(i / 2);
    cards.push({
      x: startX + col * (cardW + gap),
      y: startY + row * (cardH + gap),
      w: cardW,
      h: cardH,
      upgrade: UPGRADES[i],
    });
  }
  const next = {
    x: width / 2 - 110,
    y: startY + 2 * (cardH + gap) + 8,
    w: 220,
    h: 48,
  };
  return { cards, next };
}

function pointIn(px, py, r) {
  return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
}

function tryBuy(upgrade) {
  const lv = levels[upgrade.id];
  if (lv >= upgrade.max) return;
  const cost = upgrade.cost(lv);
  if (money < cost) return;
  money -= cost;
  levels[upgrade.id] += 1;
}

function drawTitle() {
  drawSky();
  drawSleigh();
  fill(0, 0, 0, 120);
  rect(width / 2 - 270, height * 0.16, 540, 230, 16);
  fill(255);
  textAlign(CENTER, CENTER);
  textSize(44);
  text("Salta Sleigh", width / 2, height * 0.16 + 52);
  textSize(17);
  text("Dodge catapult snowballs. You have 3 lives.", width / 2, height * 0.16 + 100);
  text("Hold W, Up, click, or tap to fly. Space shoots.", width / 2, height * 0.16 + 128);
  text("Rare hearts add a life. Cookies get scarcer.", width / 2, height * 0.16 + 154);
  fill(255, 214, 90);
  textSize(20);
  text("Click or press Space to start", width / 2, height * 0.16 + 196);
}

function drawShop() {
  drawSky();
  fill(6, 10, 24, 150);
  rect(0, 0, width, height);

  fill(255);
  textAlign(CENTER, TOP);
  textSize(34);
  text("Workshop", width / 2, 36);
  textSize(18);
  fill(255, 190, 160);
  text(crashReason, width / 2, 80);
  fill(255);
  text(
    "Round " + round + " earned $" + floor(roundCash) + "   ·   Wallet $" + floor(money),
    width / 2,
    108
  );

  const layout = shopLayout();
  shopHover = -1;
  nextHover = pointIn(mouseX, mouseY, layout.next);

  for (let i = 0; i < layout.cards.length; i++) {
    const c = layout.cards[i];
    const u = c.upgrade;
    const lv = levels[u.id];
    const maxed = lv >= u.max;
    const cost = u.cost(lv);
    const canBuy = !maxed && money >= cost;
    if (pointIn(mouseX, mouseY, c)) shopHover = i;

    fill(canBuy ? color(28, 48, 86) : color(22, 30, 48));
    if (shopHover === i) fill(40, 68, 112);
    rect(c.x, c.y, c.w, c.h, 12);
    fill(255);
    textAlign(LEFT, TOP);
    textSize(18);
    text(u.name, c.x + 14, c.y + 12);
    textSize(13);
    fill(190, 206, 230);
    text(u.blurb, c.x + 14, c.y + 38);
    fill(255, 214, 90);
    textSize(14);
    text("Level " + lv + " / " + u.max, c.x + 14, c.y + 64);
    fill(canBuy ? color(140, 230, 160) : color(180, 180, 190));
    text(maxed ? "MAXED" : "Buy  $" + cost, c.x + 14, c.y + 86);
  }

  fill(nextHover ? color(220, 70, 70) : color(180, 40, 50));
  rect(layout.next.x, layout.next.y, layout.next.w, layout.next.h, 12);
  fill(255);
  textAlign(CENTER, CENTER);
  textSize(20);
  text("Next Round", layout.next.x + layout.next.w / 2, layout.next.y + layout.next.h / 2);
}

function draw() {
  if (state === "title") {
    player.y = height * 0.52 + sin(frameCount * 0.04) * 8;
    drawTitle();
    return;
  }

  if (state === "fly") updateFlight();

  drawSky();
  if (state === "fly") {
    for (const c of cookies) drawCookie(c);
    for (const a of ammoPacks) drawAmmo(a);
    for (const heart of lifePickups) drawLife(heart);
    for (const o of obstacles) drawObstacle(o);
    for (const s of snowballs) drawSnowball(s);
    for (const b of shots) drawShot(b);
    drawJet();
    drawSleigh();
    updateParticles(frameScale());
    for (const p of particles) {
      const fade = constrain(p.life / 12, 0, 1);
      fill(red(p.col), green(p.col), blue(p.col), 220 * fade);
      circle(p.x, p.y, p.s * fade);
    }
    drawHud();
  }
  if (state === "shop") drawShop();
}

function beginFromTitle() {
  if (state === "title") {
    money = 0;
    round = 1;
    levels = { flight: 0, tank: 0, payday: 0, magnet: 0 };
    startRound();
  }
}

function keyPressed() {
  keys[keyCode] = true;
  if (keyCode === 32) {
    if (state === "title") beginFromTitle();
    else tryShoot();
    return false;
  }
  if (keyCode === 87 || keyCode === UP_ARROW) return false;
}

function keyReleased() {
  keys[keyCode] = false;
}

function mousePressed() {
  pointerDown = true;
  if (state === "title") {
    beginFromTitle();
    return;
  }
  if (state === "shop") {
    const layout = shopLayout();
    for (const c of layout.cards) {
      if (pointIn(mouseX, mouseY, c)) {
        tryBuy(c.upgrade);
        return;
      }
    }
    if (pointIn(mouseX, mouseY, layout.next)) {
      round += 1;
      startRound();
    }
  }
}

function mouseReleased() {
  pointerDown = false;
}

function touchStarted() {
  mousePressed();
  return false;
}

function touchEnded() {
  pointerDown = false;
  return false;
}
