let entities = [];
const NUM_EACH = 20;
const TYPES = ['rock', 'paper', 'scissors'];
const EMOJIS = {
  rock: '🪨',
  paper: '📄',
  scissors: '✂️'
};
const COLORS = {
  rock: [150, 150, 150],
  paper: [100, 150, 255],
  scissors: [255, 100, 100]
};

let history = [];
let MAIN_HEIGHT = 800;
let GRAPH_HEIGHT = 200;
let PLAY_TOP = 0;
let entitySize = 35;
let maxSpeed = 2;
let countTextSize = 20;
let graphLabelSize = 12;
let hudPad = 16;
let legendBox = { x: 12, y: 12, w: 240, h: 36, textSize: 20, padX: 8, padY: 6, itemGap: 16 };

function isPhone() {
  return width < 560 || height >= width * 1.55;
}

function uiScale() {
  return isPhone() ? constrain(width / 390, 1.05, 2.2) : 1;
}

function layout() {
  const phone = isPhone();
  const s = uiScale();
  const reserve = ClipRecorder.bottomReserve();

  countTextSize = phone ? Math.round(20 * s) : 20;
  graphLabelSize = phone ? Math.round(13 * s) : 12;
  hudPad = phone ? Math.round(14 * s) : 16;

  const icon = recorderIconBox();
  legendBox = measureLegend();
  const legendBottom = legendBox.y + legendBox.h;
  const iconBottom = icon.y + icon.h;
  PLAY_TOP = Math.max(iconBottom, legendBottom) + Math.round((phone ? 10 : 8) * s);

  const minPlay = phone ? 180 : 240;
  GRAPH_HEIGHT = phone
    ? Math.round(constrain(height * 0.16, 118, 156) * Math.min(s, 1.2))
    : 200;
  GRAPH_HEIGHT = min(GRAPH_HEIGHT, Math.max(88, height - reserve - minPlay));
  MAIN_HEIGHT = Math.max(minPlay, height - GRAPH_HEIGHT - reserve);
  if (MAIN_HEIGHT + GRAPH_HEIGHT + reserve > height) {
    GRAPH_HEIGHT = Math.max(80, height - MAIN_HEIGHT - reserve);
    MAIN_HEIGHT = height - GRAPH_HEIGHT - reserve;
  }

  const playMin = Math.min(width, MAIN_HEIGHT - PLAY_TOP);
  if (phone) {
    entitySize = constrain(playMin / 16.5, 15, 26);
    maxSpeed = constrain(playMin / 300, 0.85, 1.3);
  } else {
    entitySize = constrain(Math.min(35, playMin / 14), 26, 35);
    maxSpeed = 2;
  }
}

function spawnEntities() {
  entities = [];
  const gridSize = ceil(sqrt(NUM_EACH * 3));
  const playH = Math.max(entitySize, MAIN_HEIGHT - PLAY_TOP);
  const spacingX = width / (gridSize + 1);
  const spacingY = playH / (gridSize + 1);

  const positions = [];
  for (let i = 0; i < gridSize; i++) {
    for (let j = 0; j < gridSize; j++) {
      positions.push({
        x: constrain((i + 1) * spacingX, entitySize / 2, width - entitySize / 2),
        y: constrain(PLAY_TOP + (j + 1) * spacingY, PLAY_TOP + entitySize / 2, MAIN_HEIGHT - entitySize / 2)
      });
    }
  }

  shuffle(positions, true);

  let index = 0;
  for (let type of TYPES) {
    for (let i = 0; i < NUM_EACH; i++) {
      const pos = positions[index++];
      entities.push(new Entity(pos.x, pos.y, type));
    }
  }
}

function relayoutEntities(prevW, prevMainH, prevTop, prevSpeed) {
  const prevPlayH = Math.max(1, prevMainH - prevTop);
  const playH = Math.max(1, MAIN_HEIGHT - PLAY_TOP);
  for (const entity of entities) {
    entity.size = entitySize;
    if (prevW > 0 && prevPlayH > 0) {
      entity.pos.x = (entity.pos.x / prevW) * width;
      entity.pos.y = PLAY_TOP + ((entity.pos.y - prevTop) / prevPlayH) * playH;
    }
    if (prevSpeed > 0) {
      entity.vel.mult(maxSpeed / prevSpeed);
    }
    entity.pos.x = constrain(entity.pos.x, entity.size / 2, width - entity.size / 2);
    entity.pos.y = constrain(entity.pos.y, PLAY_TOP + entity.size / 2, MAIN_HEIGHT - entity.size / 2);
  }
}

class Entity {
  constructor(x, y, type) {
    this.pos = createVector(x, y);
    this.vel = createVector(random(-maxSpeed, maxSpeed), random(-maxSpeed, maxSpeed));
    this.type = type;
    this.size = entitySize;
  }

  update() {
    this.pos.add(this.vel);

    if (this.pos.x - this.size / 2 < 0 || this.pos.x + this.size / 2 > width) {
      this.vel.x *= -1;
      this.pos.x = constrain(this.pos.x, this.size / 2, width - this.size / 2);
    }
    if (this.pos.y - this.size / 2 < PLAY_TOP || this.pos.y + this.size / 2 > MAIN_HEIGHT) {
      this.vel.y *= -1;
      this.pos.y = constrain(this.pos.y, PLAY_TOP + this.size / 2, MAIN_HEIGHT - this.size / 2);
    }
  }

  display() {
    push();
    translate(this.pos.x, this.pos.y);
    textAlign(CENTER, CENTER);
    textSize(this.size);
    text(EMOJIS[this.type], 0, 0);
    pop();
  }

  checkCollision(other) {
    const d = dist(this.pos.x, this.pos.y, other.pos.x, other.pos.y);
    return d < (this.size + other.size) / 2;
  }

  bounce(other) {
    const tempVel = this.vel.copy();
    const angle = atan2(other.pos.y - this.pos.y, other.pos.x - this.pos.x);

    const minDist = (this.size + other.size) / 2;
    const overlap = minDist - dist(this.pos.x, this.pos.y, other.pos.x, other.pos.y);
    if (overlap > 0) {
      this.pos.x -= cos(angle) * overlap / 2;
      this.pos.y -= sin(angle) * overlap / 2;
      other.pos.x += cos(angle) * overlap / 2;
      other.pos.y += sin(angle) * overlap / 2;
    }

    this.vel = other.vel.copy();
    other.vel = tempVel;
  }

  convertOther(other) {
    if (this.type === other.type) return false;

    if (this.type === 'rock' && other.type === 'scissors') {
      other.type = 'rock';
      return true;
    }
    if (this.type === 'paper' && other.type === 'rock') {
      other.type = 'paper';
      return true;
    }
    if (this.type === 'scissors' && other.type === 'paper') {
      other.type = 'scissors';
      return true;
    }

    return false;
  }
}

function setup() {
  createCanvas(windowWidth, windowHeight);
  ClipRecorder.configure({
    fileBase: "rock-paper-scissors",
    title: "Rock Paper Scissors Simulation",
    iconControls: true,
    iconSize: { desktop: 26, phone: 28 }
  });
  layout();
  spawnEntities();
}

function draw() {
  background(30, 30, 40);

  for (let entity of entities) {
    if (ClipRecorder.isLive()) entity.update();
    entity.display();
  }

  if (ClipRecorder.isLive()) {
    for (let i = 0; i < entities.length; i++) {
      for (let j = i + 1; j < entities.length; j++) {
        if (entities[i].checkCollision(entities[j])) {
          entities[i].bounce(entities[j]);
          entities[i].convertOther(entities[j]);
          entities[j].convertOther(entities[i]);
        }
      }
    }
  }

  if (ClipRecorder.isLive() && frameCount % 5 === 0) {
    const counts = getCounts();
    const total = entities.length;
    history.push({
      rock: counts.rock / total,
      paper: counts.paper / total,
      scissors: counts.scissors / total
    });

    if (history.length > 160) {
      history.shift();
    }
  }

  displayCounts();
  displayGraph();
  ClipRecorder.draw();
}

function mousePressed() {
  ClipRecorder.press(mouseX, mouseY);
}

function touchStarted() {
  ClipRecorder.press(mouseX, mouseY);
  return false;
}

function windowResized() {
  const prevW = width;
  const prevMainH = MAIN_HEIGHT;
  const prevTop = PLAY_TOP;
  const prevSpeed = maxSpeed;
  resizeCanvas(windowWidth, windowHeight);
  layout();
  relayoutEntities(prevW, prevMainH, prevTop, prevSpeed);
}

function getCounts() {
  const counts = {
    rock: 0,
    paper: 0,
    scissors: 0
  };

  for (let entity of entities) {
    counts[entity.type]++;
  }

  return counts;
}

function countLabels(counts) {
  return [
    `🪨 Rock: ${counts.rock}`,
    `📄 Paper: ${counts.paper}`,
    `✂️ Scissors: ${counts.scissors}`
  ];
}

function recorderIconBox() {
  if (window.ClipRecorder && ClipRecorder.iconBox) return ClipRecorder.iconBox();
  const s = uiScale();
  const phone = isPhone();
  const iconSize = phone ? Math.round(28 * s) : 26;
  const iconMargin = Math.round((phone ? 16 : 14) * s);
  return { x: width - iconMargin - iconSize, y: iconMargin, w: iconSize, h: iconSize };
}

function measureLegend() {
  const counts = entities.length ? getCounts() : { rock: 20, paper: 20, scissors: 20 };
  const labels = countLabels(counts);
  const s = uiScale();
  const phone = isPhone();
  const icon = recorderIconBox();
  const boxX = Math.max(4, hudPad - 4);
  const boxY = Math.max(4, hudPad - 4);
  const maxRight = icon.x - Math.round(8 * s);
  const maxBoxW = Math.max(72, maxRight - boxX);

  let textSizePx = countTextSize;
  let padX = Math.round((phone ? 10 : 8) * s);
  let padY = Math.round((phone ? 7 : 6) * s);
  let itemGap = Math.round((phone ? 12 : 16) * s);
  const minText = phone ? Math.max(10, Math.round(11 * s)) : 12;

  push();
  textAlign(LEFT, TOP);
  let widths = [];
  let contentW = 0;
  while (true) {
    textSize(textSizePx);
    widths = labels.map((label) => textWidth(label));
    contentW = widths.reduce((sum, w) => sum + w, 0) + itemGap * (labels.length - 1);
    if (contentW + padX * 2 <= maxBoxW || (textSizePx <= minText && itemGap <= 4 && padX <= 4)) {
      break;
    }
    if (itemGap > 4) itemGap -= 1;
    else if (padX > 4) padX -= 1;
    else if (textSizePx > minText) textSizePx -= 1;
    else break;
  }
  pop();

  const boxW = Math.min(maxBoxW, Math.max(contentW + padX * 2, 72));
  const boxH = padY * 2 + textSizePx + Math.round(2 * s);
  return {
    x: boxX,
    y: boxY,
    w: Math.min(boxW, width - boxX - 4),
    h: boxH,
    textSize: textSizePx,
    padX: padX,
    padY: padY,
    itemGap: itemGap,
    widths: widths,
    labels: labels
  };
}

function displayCounts() {
  legendBox = measureLegend();

  push();
  textSize(legendBox.textSize);
  textAlign(LEFT, TOP);
  noStroke();

  fill(18, 18, 28, 210);
  rect(legendBox.x, legendBox.y, legendBox.w, legendBox.h, 10);

  fill(255);
  let x = legendBox.x + legendBox.padX;
  const y = legendBox.y + legendBox.padY;
  for (let i = 0; i < legendBox.labels.length; i++) {
    text(legendBox.labels[i], x, y);
    x += legendBox.widths[i] + legendBox.itemGap;
  }
  pop();
}

function displayGraph() {
  push();
  const graphY = MAIN_HEIGHT;
  const graphW = width;
  const graphH = GRAPH_HEIGHT;
  const reserveTop = height - ClipRecorder.bottomReserve();

  fill(20, 20, 30);
  noStroke();
  rect(0, graphY, graphW, Math.min(graphH, Math.max(0, reserveTop - graphY)));

  stroke(50, 50, 60);
  strokeWeight(1);
  for (let i = 0; i <= 4; i++) {
    const y = graphY + (i * graphH / 4);
    line(0, y, graphW, y);
  }

  if (history.length >= 2) {
    noFill();
    strokeWeight(isPhone() ? 2.4 : 2);

    for (let type of TYPES) {
      stroke(COLORS[type][0], COLORS[type][1], COLORS[type][2]);
      beginShape();
      for (let i = 0; i < history.length; i++) {
        const x = map(i, 0, Math.max(1, history.length - 1), 0, graphW);
        const y = graphY + graphH - (history[i][type] * graphH);
        vertex(x, y);
      }
      endShape();
    }
  }

  fill(255);
  noStroke();
  textSize(graphLabelSize);
  textAlign(RIGHT, CENTER);
  for (let i = 0; i <= 4; i++) {
    const percent = (1 - i / 4) * 100;
    const y = graphY + constrain(i * graphH / 4, graphLabelSize * 0.55, graphH - graphLabelSize * 0.55);
    text(percent.toFixed(0) + '%', graphW - Math.max(6, graphLabelSize * 0.5), y);
  }

  pop();
}
