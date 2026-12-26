let cols = 20;
let rows = 20;
let grid = [];
let cellSize;

let LEFT = 0;
let RIGHT = 1;

let leftColor;
let rightColor;
let leftBallColor;
let rightBallColor;

let balls = [];

let gridTop = 0;
let gridLeft = 0;

function layoutGrid() {
  const playH = Math.max(200, height - ClipRecorder.bottomReserve());
  cellSize = Math.min(width / cols, playH / rows);
  gridLeft = (width - cellSize * cols) / 2;
  gridTop = (playH - cellSize * rows) / 2;
}

function setup() {
  createCanvas(windowWidth, windowHeight);
  ClipRecorder.configure({ fileBase: "color-grid-war", title: "Color Grid War", light: true });
  layoutGrid();
  leftColor = color(220); // light grey
  rightColor = color(0);  // black
  leftBallColor = color(0); 
  rightBallColor = color(255); 

  // init grid: left half is LEFT, right half is RIGHT
  for (let i = 0; i < cols; i++) {
    grid[i] = [];
    for (let j = 0; j < rows; j++) {
      if (i < cols / 2) {
        grid[i][j] = LEFT;
      } else {
        grid[i][j] = RIGHT;
      }
    }
  }

  // two balls: one LEFT color, one RIGHT color
  balls.push(new Ball(gridLeft + cellSize * 1.5, gridTop + cellSize * (rows/2), LEFT));
  balls.push(new Ball(gridLeft + cellSize * (cols - 1.5), gridTop + cellSize * (rows/2), RIGHT));
}

function draw() {
  background(255);

  // draw grid
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      if (grid[i][j] === LEFT) {
        fill(leftColor);
      } else {
        fill(rightColor);
      }
      stroke(180);
      rect(gridLeft + i * cellSize, gridTop + j * cellSize, cellSize, cellSize);
    }
  }

  // balls move and interact
  for (let ball of balls) {
    if (ClipRecorder.isLive()) {
      ball.move();
      ball.convertBlock();
    }
    ball.show();
  }

  // display counts
  let leftCount = 0;
  let rightCount = 0;
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      if (grid[i][j] === LEFT) leftCount++;
      else rightCount++;
    }
  }
  fill(0);
  textSize(20);
  textAlign(LEFT, TOP);
  text("Left: " + leftCount, gridLeft + 10, gridTop + 10);
  fill(255);
  textAlign(RIGHT, TOP);
  text("Right: " + rightCount, gridLeft + cols * cellSize - 10, gridTop + 10);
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
  resizeCanvas(windowWidth, windowHeight);
  layoutGrid();
}

class Ball {
  constructor(x, y, side) {
    this.x = x;
    this.y = y;
    this.side = side;
    this.vel = p5.Vector.random2D();
    this.vel.setMag(10); // speed of the ball
    this.radius = cellSize * 0.5;
  }

  move() {
    // Check next position
    let nextX = this.x + this.vel.x;
    let nextY = this.y + this.vel.y;

    // Check collision with opposite colored cells
    // Check the cells that the ball's circle would touch
    let minI = floor((nextX - this.radius - gridLeft) / cellSize);
    let maxI = floor((nextX + this.radius - gridLeft) / cellSize);
    let minJ = floor((nextY - this.radius - gridTop) / cellSize);
    let maxJ = floor((nextY + this.radius - gridTop) / cellSize);

    let bounceX = false;
    let bounceY = false;

    for (let i = minI; i <= maxI; i++) {
      for (let j = minJ; j <= maxJ; j++) {
        if (i >= 0 && i < cols && j >= 0 && j < rows) {
          if (grid[i][j] !== this.side) {
            // Check if ball actually intersects this cell
              let cellLeft = gridLeft + i * cellSize;
              let cellRight = gridLeft + (i + 1) * cellSize;
              let cellTop = gridTop + j * cellSize;
              let cellBottom = gridTop + (j + 1) * cellSize;

            if (nextX + this.radius > cellLeft && nextX - this.radius < cellRight &&
                nextY + this.radius > cellTop && nextY - this.radius < cellBottom) {

              // Convert the block if it is opposite and collision occurs
              grid[i][j] = this.side;
              console.log('change')

              // Determine if collision is more horizontal or vertical
              let currentI = floor((this.x - gridLeft) / cellSize);
              let currentJ = floor((this.y - gridTop) / cellSize);

              if (i !== currentI) bounceX = true;
              if (j !== currentJ) bounceY = true;
            }
          }
        }
      }
    }

    if (bounceX || bounceY) {
      if (bounceX) {
        this.vel.x *= -1;
        nextX = this.x + this.vel.x;
      }
      if (bounceY) {
        this.vel.y *= -1;
        nextY = this.y + this.vel.y;
      }
      
      // Add randomness to the reaction vector for fun side effects
      let randomAngle = random(-PI/6, PI/6); // Random angle between -30 and 30 degrees
      this.vel.rotate(randomAngle);
      
    }

    // Move continuously
    this.x = nextX;
    this.y = nextY;

    // Bounce off canvas edges
    const gridRight = gridLeft + cols * cellSize;
    const gridBottom = gridTop + rows * cellSize;
    if (this.x - this.radius < gridLeft || this.x + this.radius > gridRight) {
      this.vel.x *= -1;
      this.x = constrain(this.x, gridLeft + this.radius, gridRight - this.radius);
    }
    if (this.y - this.radius < gridTop || this.y + this.radius > gridBottom) {
      this.vel.y *= -1;
      this.y = constrain(this.y, gridTop + this.radius, gridBottom - this.radius);
    }
  }

  show() {
    push();
    if (this.side === LEFT) {
      fill(leftBallColor);
    } else {
      fill(rightBallColor);
    }
    strokeWeight(2);
    ellipse(this.x, this.y, this.radius * 2);
    pop();
  }

  convertBlock() {
    // Convert the grid cell this ball is currently over
    let i = floor((this.x - gridLeft) / cellSize);
    let j = floor((this.y - gridTop) / cellSize);
    if (i >= 0 && i < cols && j >= 0 && j < rows) {
      if (grid[i][j] !== this.side) {
        grid[i][j] = this.side;
      }
    }
  }
}
