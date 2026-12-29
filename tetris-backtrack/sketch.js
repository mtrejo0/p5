// Tetris Backtrack — visualization only.
// 10x10 board, 15 tetrominoes. Write your solver in backtrack().
// Helpers below can place, rotate, and check a piece. They do not search.

const GRID = 10;
const PIECE_COUNT = 15;

const SHAPES = {
  I: [[0, 0], [0, 1], [0, 2], [0, 3]],
  O: [[0, 0], [0, 1], [1, 0], [1, 1]],
  T: [[0, 0], [0, 1], [0, 2], [1, 1]],
  S: [[0, 1], [0, 2], [1, 0], [1, 1]],
  Z: [[0, 0], [0, 1], [1, 1], [1, 2]],
  J: [[0, 0], [1, 0], [1, 1], [1, 2]],
  L: [[0, 2], [1, 0], [1, 1], [1, 2]],
};

const COLORS = {
  I: [0, 240, 240],
  O: [240, 240, 0],
  T: [160, 0, 240],
  S: [0, 240, 0],
  Z: [240, 0, 0],
  J: [0, 80, 240],
  L: [240, 160, 0],
};

const TYPES = Object.keys(SHAPES);

let grid;
let pieces;
let selected = 0;
let answer = null; // true, false, or null if unanswered
let statusText = "Write backtrack() in sketch.js. Rotate with click, R, or the buttons.";

let cell = 36;
let boardX = 40;
let boardY = 96;
let trayX = 0;
let trayY = 96;

// ---------------------------------------------------------------------------
// YOUR ALGORITHM
// Place all 15 pieces on the 10x10 grid. Pieces may be rotated.
// Use canPlace / place / unplace / rotationsOf.
// Return true if every piece fits, false if they cannot all be placed.
// Leave the board showing one full placement when you return true.
// ---------------------------------------------------------------------------
function backtrack() {
  return null;
}

function setup() {
  createCanvas(windowWidth, windowHeight);
  textFont("sans-serif");
  newPuzzle();
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  layout();
}

function newPuzzle() {
  grid = Array.from({ length: GRID }, () => Array(GRID).fill(0));
  pieces = [];
  for (let i = 0; i < PIECE_COUNT; i++) {
    const type = random(TYPES);
    pieces.push({
      id: i,
      type,
      cells: copyCells(SHAPES[type]),
      rot: 0,
      placed: false,
      row: 0,
      col: 0,
    });
  }
  selected = 0;
  answer = null;
  statusText = "Write backtrack() in sketch.js. Rotate with click, R, or the buttons.";
  layout();
}

function layout() {
  const pad = 28;
  const header = 86;
  const footer = 78;
  const gap = 28;
  const trayW = min(420, max(240, width * 0.34));
  const boardBudgetW = width - pad * 2 - gap - trayW;
  const boardBudgetH = height - header - footer;
  cell = floor(min(boardBudgetW / GRID, boardBudgetH / GRID));
  cell = max(18, cell);
  const boardSize = cell * GRID;
  boardX = pad;
  boardY = header + max(0, (boardBudgetH - boardSize) / 2);
  trayX = boardX + boardSize + gap;
  trayY = header;
}

function draw() {
  background(11, 16, 32);
  layout();
  drawHeader();
  drawBoard();
  drawTray();
  drawFooter();
}

function drawHeader() {
  fill(236, 240, 255);
  noStroke();
  textAlign(LEFT, TOP);
  textSize(28);
  text("Tetris Backtrack", 28, 18);
  textSize(14);
  fill(160, 174, 210);
  text("10 × 10 board   ·   15 pieces   ·   rotate and place   ·   empty cells are fine", 28, 54);
}

function drawBoard() {
  const boardSize = cell * GRID;
  noStroke();
  fill(18, 24, 46);
  rect(boardX - 8, boardY - 8, boardSize + 16, boardSize + 16, 10);

  for (let r = 0; r < GRID; r++) {
    for (let c = 0; c < GRID; c++) {
      const x = boardX + c * cell;
      const y = boardY + r * cell;
      const id = grid[r][c];
      if (id) {
        drawCell(x, y, cell, COLORS[pieces[id - 1].type], false);
      } else {
        stroke(40, 52, 84);
        strokeWeight(1);
        fill(14, 20, 38);
        rect(x, y, cell, cell);
      }
    }
  }

  noFill();
  stroke(90, 110, 170);
  strokeWeight(2);
  rect(boardX, boardY, boardSize, boardSize);

  if (selected >= 0 && pieces[selected] && !pieces[selected].placed) {
    const hover = hoverCell();
    if (hover) {
      const ok = canPlace(pieces[selected].cells, hover.r, hover.c);
      drawGhost(pieces[selected], hover.r, hover.c, ok);
    }
  }
}

function drawTray() {
  fill(236, 240, 255);
  noStroke();
  textAlign(LEFT, TOP);
  textSize(16);
  text("Pieces", trayX, trayY - 24);

  const cols = 3;
  const slotW = floor((width - trayX - 24) / cols);
  const slotH = 92;
  for (let i = 0; i < pieces.length; i++) {
    const col = i % cols;
    const row = floor(i / cols);
    const x = trayX + col * slotW;
    const y = trayY + row * slotH;
    drawPieceCard(pieces[i], x, y, slotW - 10, slotH - 10);
  }
}

function drawPieceCard(piece, x, y, w, h) {
  const on = piece.id === selected;
  noStroke();
  fill(on ? 36 : 20, on ? 48 : 28, on ? 84 : 52);
  rect(x, y, w, h, 8);
  if (on) {
    noFill();
    stroke(140, 170, 255);
    strokeWeight(2);
    rect(x, y, w, h, 8);
  }

  noStroke();
  fill(piece.placed ? 120 : 210);
  textAlign(LEFT, TOP);
  textSize(12);
  text("#" + piece.id + "  " + piece.type + (piece.placed ? "  placed" : ""), x + 8, y + 6);

  const mini = min(16, floor((h - 28) / 4), floor((w - 16) / 4));
  const bounds = cellBounds(piece.cells);
  const pw = (bounds.maxC - bounds.minC + 1) * mini;
  const ph = (bounds.maxR - bounds.minR + 1) * mini;
  const ox = x + (w - pw) / 2 - bounds.minC * mini;
  const oy = y + 22 + (h - 28 - ph) / 2 - bounds.minR * mini;
  for (const [r, c] of piece.cells) {
    drawCell(ox + c * mini, oy + r * mini, mini, COLORS[piece.type], piece.placed);
  }
}

function drawFooter() {
  const y = height - 58;
  drawButton(28, y, 120, 36, "New pieces");
  drawButton(158, y, 110, 36, "Rotate");
  drawButton(278, y, 120, 36, "Clear board");
  drawButton(408, y, 150, 36, "Run backtrack");

  noStroke();
  textAlign(LEFT, CENTER);
  textSize(14);
  if (answer === true) fill(90, 220, 140);
  else if (answer === false) fill(240, 110, 110);
  else fill(180, 190, 220);
  const verdict =
    answer === true ? "YES — they fit" : answer === false ? "NO — they do not fit" : "UNANSWERED";
  text(verdict + "    " + statusText, 28, height - 18);
}

function drawButton(x, y, w, h, label) {
  const hot = mouseX >= x && mouseX <= x + w && mouseY >= y && mouseY <= y + h;
  noStroke();
  fill(hot ? 88 : 64, hot ? 108 : 82, hot ? 196 : 150);
  rect(x, y, w, h, 8);
  fill(255);
  textAlign(CENTER, CENTER);
  textSize(13);
  text(label, x + w / 2, y + h / 2 + 1);
}

function drawCell(x, y, size, rgb, dim) {
  const a = dim ? 90 : 255;
  noStroke();
  fill(rgb[0], rgb[1], rgb[2], a);
  rect(x + 1, y + 1, size - 2, size - 2, 3);
  fill(255, 255, 255, dim ? 20 : 40);
  rect(x + 3, y + 3, size - 8, max(3, size * 0.22), 2);
}

function drawGhost(piece, row, col, ok) {
  for (const [dr, dc] of piece.cells) {
    const r = row + dr;
    const c = col + dc;
    if (r < 0 || c < 0 || r >= GRID || c >= GRID) continue;
    const x = boardX + c * cell;
    const y = boardY + r * cell;
    noStroke();
    if (ok) fill(COLORS[piece.type][0], COLORS[piece.type][1], COLORS[piece.type][2], 110);
    else fill(255, 70, 70, 110);
    rect(x + 2, y + 2, cell - 4, cell - 4, 3);
  }
}

function mousePressed() {
  const y = height - 58;
  if (hit(28, y, 120, 36)) {
    newPuzzle();
    return;
  }
  if (hit(158, y, 110, 36)) {
    rotateSelected();
    return;
  }
  if (hit(278, y, 120, 36)) {
    clearBoard();
    return;
  }
  if (hit(408, y, 150, 36)) {
    runBacktrack();
    return;
  }

  const card = trayHit();
  if (card !== null) {
    selected = card;
    if (pieces[card].placed) unplace(card);
    else rotatePiece(card);
    return;
  }

  const cellHit = hoverCell();
  if (cellHit && selected >= 0) {
    const piece = pieces[selected];
    if (piece.placed) return;
    if (canPlace(piece.cells, cellHit.r, cellHit.c)) {
      place(piece.id, piece.cells, cellHit.r, cellHit.c);
      statusText = "Placed piece #" + piece.id + " by hand. This is only a preview.";
      answer = null;
    } else {
      statusText = "That spot does not fit piece #" + piece.id + ".";
    }
  }
}

function keyPressed() {
  if (key === "r" || key === "R" || keyCode === UP_ARROW) rotateSelected();
  if (key === "n" || key === "N") newPuzzle();
  if (key === "c" || key === "C") clearBoard();
  if (keyCode === ENTER) runBacktrack();
  if (key >= "0" && key <= "9") {
    const n = int(key);
    if (n < pieces.length) selected = n;
  }
}

function rotateSelected() {
  if (selected < 0 || !pieces[selected]) return;
  if (pieces[selected].placed) unplace(selected);
  rotatePiece(selected);
}

function rotatePiece(index) {
  const piece = pieces[index];
  piece.cells = rotateCells(piece.cells);
  piece.rot = (piece.rot + 1) % 4;
}

function clearBoard() {
  for (let i = 0; i < pieces.length; i++) {
    if (pieces[i].placed) unplace(i);
  }
  answer = null;
  statusText = "Board cleared.";
}

function runBacktrack() {
  clearBoard();
  const result = backtrack();
  if (result === true) {
    answer = true;
    statusText = allPlaced()
      ? "backtrack() returned true."
      : "backtrack() returned true, but some pieces are still off the board.";
  } else if (result === false) {
    answer = false;
    statusText = "backtrack() returned false.";
  } else {
    answer = null;
    statusText = "backtrack() is still empty. Write the search, then run it.";
  }
}

function allPlaced() {
  return pieces.every((p) => p.placed);
}

// ----- helpers for your backtrack. These do not search. -----

function rotationsOf(piece) {
  const seen = new Set();
  const out = [];
  let cells = copyCells(SHAPES[piece.type]);
  for (let i = 0; i < 4; i++) {
    const key = cellsKey(cells);
    if (!seen.has(key)) {
      seen.add(key);
      out.push(copyCells(cells));
    }
    cells = rotateCells(cells);
  }
  return out;
}

function canPlace(cells, row, col) {
  for (const [dr, dc] of cells) {
    const r = row + dr;
    const c = col + dc;
    if (r < 0 || c < 0 || r >= GRID || c >= GRID) return false;
    if (grid[r][c] !== 0) return false;
  }
  return true;
}

function place(pieceId, cells, row, col) {
  const piece = pieces[pieceId];
  if (piece.placed) unplace(pieceId);
  piece.cells = copyCells(cells);
  piece.row = row;
  piece.col = col;
  piece.placed = true;
  for (const [dr, dc] of cells) {
    grid[row + dr][col + dc] = pieceId + 1;
  }
}

function unplace(pieceId) {
  const piece = pieces[pieceId];
  if (!piece.placed) return;
  for (let r = 0; r < GRID; r++) {
    for (let c = 0; c < GRID; c++) {
      if (grid[r][c] === pieceId + 1) grid[r][c] = 0;
    }
  }
  piece.placed = false;
}

function rotateCells(cells) {
  let maxR = 0;
  for (const [r] of cells) maxR = max(maxR, r);
  const rotated = cells.map(([r, c]) => [c, maxR - r]);
  return normalize(rotated);
}

function normalize(cells) {
  let minR = Infinity;
  let minC = Infinity;
  for (const [r, c] of cells) {
    minR = min(minR, r);
    minC = min(minC, c);
  }
  return cells
    .map(([r, c]) => [r - minR, c - minC])
    .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
}

function copyCells(cells) {
  return cells.map(([r, c]) => [r, c]);
}

function cellsKey(cells) {
  return normalize(cells)
    .map(([r, c]) => r + "," + c)
    .join(";");
}

function cellBounds(cells) {
  let minR = Infinity;
  let minC = Infinity;
  let maxR = -Infinity;
  let maxC = -Infinity;
  for (const [r, c] of cells) {
    minR = min(minR, r);
    minC = min(minC, c);
    maxR = max(maxR, r);
    maxC = max(maxC, c);
  }
  return { minR, minC, maxR, maxC };
}

function hoverCell() {
  if (
    mouseX < boardX ||
    mouseY < boardY ||
    mouseX >= boardX + cell * GRID ||
    mouseY >= boardY + cell * GRID
  ) {
    return null;
  }
  return {
    c: floor((mouseX - boardX) / cell),
    r: floor((mouseY - boardY) / cell),
  };
}

function trayHit() {
  const cols = 3;
  const slotW = floor((width - trayX - 24) / cols);
  const slotH = 92;
  for (let i = 0; i < pieces.length; i++) {
    const col = i % cols;
    const row = floor(i / cols);
    const x = trayX + col * slotW;
    const y = trayY + row * slotH;
    if (hit(x, y, slotW - 10, slotH - 10)) return i;
  }
  return null;
}

function hit(x, y, w, h) {
  return mouseX >= x && mouseX <= x + w && mouseY >= y && mouseY <= y + h;
}
