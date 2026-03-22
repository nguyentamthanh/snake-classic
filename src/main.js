import {
  DEFAULT_CONFIG,
  DIRECTIONS,
  createInitialState,
  getDirectionFromKey,
  renderGameToText,
  restartGame,
  setDirection,
  setMode,
  stepGame,
  togglePause,
} from "./game.js";

const board = document.querySelector("#board");
const scoreValue = document.querySelector("#score");
const bestScoreValue = document.querySelector("#best-score");
const gameStateValue = document.querySelector("#game-state");
const modeSelect = document.querySelector("#mode-select");
const pauseButton = document.querySelector("#pause-button");
const restartButton = document.querySelector("#restart-button");
const touchButtons = document.querySelectorAll("[data-direction]");

const CELL_CLASS = "cell";
const SNAKE_CLASS = "cell-snake";
const HEAD_CLASS = "cell-head";
const FOOD_CLASS = "cell-food";

let state = createInitialState(DEFAULT_CONFIG);
let elapsedSinceTick = 0;
let lastFrameTime = 0;

setupBoard(state.cols, state.rows);
render();
requestAnimationFrame(loop);

window.render_game_to_text = () => renderGameToText(state);
window.advanceTime = (ms) => {
  const frameStep = 16;
  const steps = Math.max(1, Math.ceil(ms / frameStep));
  const slice = ms / steps;

  for (let index = 0; index < steps; index += 1) {
    update(slice);
  }

  render();
};

document.addEventListener("keydown", (event) => {
  const nextDirection = getDirectionFromKey(event.key);

  if (nextDirection) {
    event.preventDefault();
    state = setDirection(state, nextDirection);
    return;
  }

  if (event.key === " " || event.key === "Spacebar") {
    event.preventDefault();
    state = togglePause(state);
    render();
    return;
  }

  if (event.key === "Enter" && state.status === "gameOver") {
    state = restartGame(state);
    elapsedSinceTick = 0;
    render();
  }
});

pauseButton.addEventListener("click", () => {
  state = togglePause(state);
  render();
});

modeSelect.addEventListener("change", () => {
  state = setMode(state, modeSelect.value);
  elapsedSinceTick = 0;
  render();
});

restartButton.addEventListener("click", () => {
  state = restartGame(state);
  elapsedSinceTick = 0;
  render();
});

touchButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const directionName = button.dataset.direction;
    state = setDirection(state, DIRECTIONS[directionName]);
    render();
  });
});

function loop(timestamp) {
  if (!lastFrameTime) {
    lastFrameTime = timestamp;
  }

  const delta = timestamp - lastFrameTime;
  lastFrameTime = timestamp;
  update(delta);
  render();
  requestAnimationFrame(loop);
}

function update(deltaMs) {
  if (state.status !== "running") {
    return;
  }

  elapsedSinceTick += deltaMs;

  while (elapsedSinceTick >= state.tickMs) {
    state = stepGame(state);
    elapsedSinceTick -= state.tickMs;

    if (state.food === null && state.status === "running") {
      state = {
        ...state,
        status: "gameOver",
      };
      break;
    }
  }
}

function setupBoard(cols, rows) {
  board.style.setProperty("--cols", cols);
  board.style.setProperty("--rows", rows);

  const fragment = document.createDocumentFragment();
  for (let index = 0; index < cols * rows; index += 1) {
    const cell = document.createElement("div");
    cell.className = CELL_CLASS;
    fragment.appendChild(cell);
  }
  board.appendChild(fragment);
}

function render() {
  scoreValue.textContent = String(state.score);
  bestScoreValue.textContent = String(state.bestScore);
  gameStateValue.textContent = formatStatus(state.status);
  modeSelect.value = state.mode;
  pauseButton.textContent = state.status === "paused" ? "Resume" : "Pause";

  const cells = board.children;
  for (const cell of cells) {
    cell.className = CELL_CLASS;
    cell.style.removeProperty("--snake-fill");
  }

  if (state.food) {
    const foodIndex = getIndex(state.food.x, state.food.y, state.cols);
    cells[foodIndex]?.classList.add(FOOD_CLASS);
  }

  state.snake.forEach((segment, index) => {
    const cellIndex = getIndex(segment.x, segment.y, state.cols);
    cells[cellIndex]?.classList.add(SNAKE_CLASS);
    cells[cellIndex]?.style.setProperty("--snake-fill", state.snakeColors[index]);
    if (index === 0) {
      cells[cellIndex]?.classList.add(HEAD_CLASS);
    }
  });
}

function getIndex(x, y, cols) {
  return y * cols + x;
}

function formatStatus(status) {
  switch (status) {
    case "paused":
      return "Paused";
    case "gameOver":
      return "Game over";
    default:
      return "Running";
  }
}
