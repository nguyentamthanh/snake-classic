export const DEFAULT_CONFIG = {
  cols: 16,
  rows: 16,
  tickMs: 140,
  mode: "normal",
};

export const SNAKE_COLORS = [
  "#4d8f41",
  "#c96d44",
  "#4682b4",
  "#b85fb8",
  "#c2a33c",
  "#4da58e",
  "#d05b72",
  "#7a65d1",
];

export const DIRECTIONS = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

export function createPoint(x, y) {
  return { x, y };
}

export function serializePoint(point) {
  return `${point.x},${point.y}`;
}

export function isOppositeDirection(current, next) {
  return current.x + next.x === 0 && current.y + next.y === 0;
}

export function createInitialState(config = DEFAULT_CONFIG, random = Math.random) {
  const centerX = Math.floor(config.cols / 2);
  const centerY = Math.floor(config.rows / 2);
  const snake = [
    createPoint(centerX, centerY),
    createPoint(centerX - 1, centerY),
    createPoint(centerX - 2, centerY),
  ];

  return {
    cols: config.cols,
    rows: config.rows,
    tickMs: config.tickMs,
    mode: config.mode ?? DEFAULT_CONFIG.mode,
    snake,
    snakeColors: createInitialColors(snake.length),
    direction: DIRECTIONS.right,
    pendingDirection: DIRECTIONS.right,
    food: spawnFood(snake, config.cols, config.rows, random),
    score: 0,
    bestScore: 0,
    status: "running",
  };
}

export function setDirection(state, nextDirection) {
  if (state.status === "gameOver") {
    return state;
  }

  if (!nextDirection || isOppositeDirection(state.direction, nextDirection)) {
    return state;
  }

  return {
    ...state,
    pendingDirection: nextDirection,
  };
}

export function togglePause(state) {
  if (state.status === "gameOver") {
    return state;
  }

  return {
    ...state,
    status: state.status === "paused" ? "running" : "paused",
  };
}

export function restartGame(state, random = Math.random) {
  const next = createInitialState(
    { cols: state.cols, rows: state.rows, tickMs: state.tickMs, mode: state.mode },
    random,
  );

  return {
    ...next,
    bestScore: Math.max(state.bestScore, state.score),
  };
}

export function setMode(state, mode, random = Math.random) {
  if (!mode || state.mode === mode) {
    return state;
  }

  return restartGame(
    {
      ...state,
      mode,
    },
    random,
  );
}

export function stepGame(state, random = Math.random) {
  if (state.status !== "running") {
    return state;
  }

  const direction = state.pendingDirection;
  const currentHead = state.snake[0];
  const attemptedHead = createPoint(currentHead.x + direction.x, currentHead.y + direction.y);
  const nextHead =
    state.mode === "break"
      ? wrapPoint(attemptedHead, state.cols, state.rows)
      : attemptedHead;
  const willEatFood =
    state.food !== null && nextHead.x === state.food.x && nextHead.y === state.food.y;
  const collisionBody = willEatFood ? state.snake : state.snake.slice(0, -1);

  if (
    (state.mode !== "break" && hitsBoundary(nextHead, state.cols, state.rows)) ||
    hitsSnake(nextHead, collisionBody)
  ) {
    return {
      ...state,
      direction,
      status: "gameOver",
      bestScore: Math.max(state.bestScore, state.score),
    };
  }

  const nextSnake = [nextHead, ...state.snake];

  if (!willEatFood) {
    nextSnake.pop();
  }

  const nextColors = willEatFood
    ? [getNextSnakeColor(state.snakeColors.length), ...state.snakeColors]
    : [state.snakeColors[0], ...state.snakeColors].slice(0, nextSnake.length);

  return {
    ...state,
    snake: nextSnake,
    snakeColors: nextColors,
    direction,
    pendingDirection: direction,
    food: willEatFood ? spawnFood(nextSnake, state.cols, state.rows, random) : state.food,
    score: willEatFood ? state.score + 1 : state.score,
    bestScore: willEatFood ? Math.max(state.bestScore, state.score + 1) : state.bestScore,
  };
}

export function hitsBoundary(point, cols, rows) {
  return point.x < 0 || point.y < 0 || point.x >= cols || point.y >= rows;
}

export function wrapPoint(point, cols, rows) {
  return {
    x: (point.x + cols) % cols,
    y: (point.y + rows) % rows,
  };
}

export function hitsSnake(point, snake) {
  return snake.some((segment) => segment.x === point.x && segment.y === point.y);
}

export function spawnFood(snake, cols, rows, random = Math.random) {
  const occupied = new Set(snake.map(serializePoint));
  const freeCells = [];

  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      if (!occupied.has(`${x},${y}`)) {
        freeCells.push(createPoint(x, y));
      }
    }
  }

  if (freeCells.length === 0) {
    return null;
  }

  const index = Math.floor(random() * freeCells.length);
  return freeCells[index];
}

export function getDirectionFromKey(key) {
  switch (key) {
    case "ArrowUp":
    case "w":
    case "W":
      return DIRECTIONS.up;
    case "ArrowDown":
    case "s":
    case "S":
      return DIRECTIONS.down;
    case "ArrowLeft":
    case "a":
    case "A":
      return DIRECTIONS.left;
    case "ArrowRight":
    case "d":
    case "D":
      return DIRECTIONS.right;
    default:
      return null;
  }
}

export function renderGameToText(state) {
  return JSON.stringify({
    coordinateSystem: "origin at top-left, x increases right, y increases down",
    status: state.status,
    mode: state.mode,
    score: state.score,
    bestScore: state.bestScore,
    direction: directionName(state.direction),
    food: state.food,
    snake: state.snake,
    snakeColors: state.snakeColors,
    grid: { cols: state.cols, rows: state.rows },
  });
}

function directionName(direction) {
  return Object.entries(DIRECTIONS).find(([, value]) => value === direction)?.[0] ?? "unknown";
}

function createInitialColors(length) {
  return Array.from({ length }, (_, index) => SNAKE_COLORS[index % SNAKE_COLORS.length]);
}

function getNextSnakeColor(length) {
  return SNAKE_COLORS[length % SNAKE_COLORS.length];
}
