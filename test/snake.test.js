import test from "node:test";
import assert from "node:assert/strict";

import {
  DIRECTIONS,
  createInitialState,
  hitsBoundary,
  restartGame,
  serializePoint,
  setDirection,
  setMode,
  spawnFood,
  stepGame,
  togglePause,
  wrapPoint,
} from "../src/game.js";

function fixedRandom(value) {
  return () => value;
}

test("snake moves one cell in the current direction", () => {
  const state = createInitialState({ cols: 8, rows: 8, tickMs: 100 }, fixedRandom(0));
  const next = stepGame(state, fixedRandom(0));

  assert.deepEqual(next.snake[0], { x: state.snake[0].x + 1, y: state.snake[0].y });
  assert.equal(next.score, 0);
  assert.equal(next.snake.length, state.snake.length);
});

test("snake grows and score increases after eating food", () => {
  const state = createInitialState({ cols: 8, rows: 8, tickMs: 100 }, fixedRandom(0));
  const foodState = {
    ...state,
    food: { x: state.snake[0].x + 1, y: state.snake[0].y },
  };

  const next = stepGame(foodState, fixedRandom(0));

  assert.equal(next.score, 1);
  assert.equal(next.snake.length, foodState.snake.length + 1);
  assert.notEqual(serializePoint(next.food), serializePoint(next.snake[0]));
});

test("snake cannot reverse into the opposite direction", () => {
  const state = createInitialState({ cols: 8, rows: 8, tickMs: 100 }, fixedRandom(0));
  const next = setDirection(state, DIRECTIONS.left);

  assert.equal(next.pendingDirection, DIRECTIONS.right);
});

test("boundary collision ends the game", () => {
  const state = {
    ...createInitialState({ cols: 4, rows: 4, tickMs: 100 }, fixedRandom(0)),
    snake: [{ x: 3, y: 1 }, { x: 2, y: 1 }, { x: 1, y: 1 }],
    direction: DIRECTIONS.right,
    pendingDirection: DIRECTIONS.right,
    food: { x: 0, y: 0 },
  };

  const next = stepGame(state, fixedRandom(0));

  assert.equal(next.status, "gameOver");
  assert.equal(hitsBoundary({ x: 4, y: 1 }, 4, 4), true);
});

test("self collision ends the game", () => {
  const state = {
    ...createInitialState({ cols: 6, rows: 6, tickMs: 100 }, fixedRandom(0)),
    snake: [
      { x: 2, y: 2 },
      { x: 2, y: 1 },
      { x: 1, y: 1 },
      { x: 1, y: 2 },
    ],
    direction: DIRECTIONS.left,
    pendingDirection: DIRECTIONS.left,
    food: { x: 5, y: 5 },
  };

  const next = stepGame(state, fixedRandom(0));
  assert.equal(next.status, "gameOver");
});

test("food spawns only on free cells", () => {
  const snake = [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
    { x: 0, y: 1 },
  ];

  const food = spawnFood(snake, 2, 2, fixedRandom(0));
  assert.deepEqual(food, { x: 1, y: 1 });
});

test("pause toggle and restart preserve best score", () => {
  const state = {
    ...createInitialState({ cols: 8, rows: 8, tickMs: 100 }, fixedRandom(0)),
    score: 4,
    bestScore: 3,
  };

  const paused = togglePause(state);
  const restarted = restartGame(paused, fixedRandom(0));

  assert.equal(paused.status, "paused");
  assert.equal(restarted.score, 0);
  assert.equal(restarted.bestScore, 4);
});

test("break mode wraps through walls instead of ending the game", () => {
  const state = {
    ...createInitialState({ cols: 4, rows: 4, tickMs: 100, mode: "break" }, fixedRandom(0)),
    snake: [{ x: 3, y: 1 }, { x: 2, y: 1 }, { x: 1, y: 1 }],
    direction: DIRECTIONS.right,
    pendingDirection: DIRECTIONS.right,
    food: { x: 0, y: 0 },
  };

  const next = stepGame(state, fixedRandom(0));

  assert.equal(next.status, "running");
  assert.deepEqual(next.snake[0], { x: 0, y: 1 });
  assert.deepEqual(wrapPoint({ x: 4, y: 1 }, 4, 4), { x: 0, y: 1 });
});

test("changing mode restarts the game and preserves best score", () => {
  const state = {
    ...createInitialState({ cols: 8, rows: 8, tickMs: 100 }, fixedRandom(0)),
    score: 5,
    bestScore: 2,
  };

  const next = setMode(state, "break", fixedRandom(0));

  assert.equal(next.mode, "break");
  assert.equal(next.score, 0);
  assert.equal(next.bestScore, 5);
  assert.equal(next.status, "running");
});
