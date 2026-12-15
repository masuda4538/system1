// =========================================================
// 2048
//  grid は 4×4 の2次元配列（0 は空き）
//  どの向きに動かすときも「盤を回す → 左に動かす → 回しもどす」で計算する
//  左に動かす：0 をつめる → となりが同じ数なら合体（1回の動きで1回まで）
// =========================================================

const boardBox = document.getElementById('g2_board');
const scoreText = document.getElementById('g2_score');
const bestText = document.getElementById('g2_best');
const timeBox = document.getElementById('g2_time_box');
const timeText = document.getElementById('g2_time');
const message = document.getElementById('g2_msg');
const startButton = document.getElementById('g2_start');

const N = 4;
const TIME = 60;     // ふたりのときの、1人の時間

let grid = [];
let score = 0;
let best = 0;
let playing = false;   // ふたりのとき：時間をはかっている最中
let over = false;
let won = false;
let left = TIME;
let timer = null;
const cells = [];

const battle = createTurnBattle({
  players: 'g2_players',
  unit: '点',
  hide: [document.getElementById('g2_best_box')],
  isBusy: function () { return playing; },
  onChange: function () {
    timeBox.hidden = !battle.isTwo();
    clearInterval(timer);
    reset();
    if (battle.isTwo()) {
      over = true;   // スタートを押すまで動かせない
      startButton.textContent = battle.startLabel();
      message.textContent = '60秒ずつ交代で遊んで、スコアが高い方の勝ち！';
    }
  }
});

for (let i = 0; i < N * N; i++) {
  const cell = document.createElement('div');
  cell.className = 'g2_cell';
  boardBox.appendChild(cell);
  cells.push(cell);
}

function emptyCells() {
  const list = [];
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      if (grid[r][c] === 0) { list.push([r, c]); }
    }
  }
  return list;
}

// 空いている所に、2（たまに4）を1つ出す
function addTile() {
  const list = emptyCells();
  if (list.length === 0) { return null; }
  const [r, c] = list[Math.floor(Math.random() * list.length)];
  grid[r][c] = Math.random() < 0.9 ? 2 : 4;
  return r * N + c;
}

// 1行を左に動かす。{ row: 動かした後, gained: 増えた点, merged: 合体した場所 }
function slideRow(row) {
  const nums = row.filter(function (v) { return v !== 0; });
  const out = [];
  const merged = [];
  let gained = 0;
  for (let i = 0; i < nums.length; i++) {
    if (i + 1 < nums.length && nums[i] === nums[i + 1]) {
      out.push(nums[i] * 2);
      gained += nums[i] * 2;
      merged.push(out.length - 1);
      i++;   // 合体に使った次のタイルは、とばす
    } else {
      out.push(nums[i]);
    }
  }
  while (out.length < N) { out.push(0); }
  return { row: out, gained: gained, merged: merged };
}

// 盤を時計回りに90度回す
function rotate(g) {
  const out = [];
  for (let c = 0; c < N; c++) {
    out.push([]);
    for (let r = N - 1; r >= 0; r--) { out[c].push(g[r][c]); }
  }
  return out;
}

// 動かす（dir：left / up / right / down）。動いたら true
function move(dir) {
  if (over) { return false; }
  const turns = { left: 0, down: 1, right: 2, up: 3 }[dir];   // 何回回すと「左」になるか
  let g = grid.map(function (row) { return row.slice(); });
  for (let k = 0; k < turns; k++) { g = rotate(g); }

  let gained = 0;
  let mergedMap = g.map(function () { return [0, 0, 0, 0]; });
  g = g.map(function (row, r) {
    const result = slideRow(row);
    gained += result.gained;
    result.merged.forEach(function (c) { mergedMap[r][c] = 1; });
    return result.row;
  });

  // 回しもどす（あと 4 - turns 回まわすと、元の向き）
  for (let k = 0; k < (4 - turns) % 4; k++) {
    g = rotate(g);
    mergedMap = rotate(mergedMap);
  }

  const moved = g.some(function (row, r) { return row.some(function (v, c) { return v !== grid[r][c]; }); });
  if (!moved) { return false; }

  grid = g;
  score += gained;
  const newAt = addTile();
  draw(newAt, mergedMap);
  check();
  return true;
}

function canMove() {
  if (emptyCells().length > 0) { return true; }
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      if (c + 1 < N && grid[r][c] === grid[r][c + 1]) { return true; }
      if (r + 1 < N && grid[r][c] === grid[r + 1][c]) { return true; }
    }
  }
  return false;
}

function check() {
  if (!won && grid.some(function (row) { return row.includes(2048); })) {
    won = true;
    message.textContent = '2048 ができた！ このまま続けられます';
  }
  if (!canMove()) {
    if (battle.isTwo() && playing) {
      endTurn();
    } else {
      over = true;
      message.textContent = 'もう動かせません。スコアは ' + score + ' 点！';
      if (score > best) { best = score; }
      bestText.textContent = best;
    }
  }
}

function draw(newAt, mergedMap) {
  cells.forEach(function (cell, i) {
    const r = Math.floor(i / N);
    const c = i % N;
    const v = grid[r][c];
    cell.className = 'g2_cell';
    cell.textContent = v === 0 ? '' : v;
    if (v !== 0) {
      const level = Math.log2(v);   // 2 → 1、4 → 2、… 2048 → 11
      cell.classList.add('has_tile');
      cell.style.setProperty('--level', Math.min(level, 12));
      if (level >= 6) { cell.classList.add('is_dark'); }
      if (v >= 1024) { cell.classList.add('is_small'); }
      if (i === newAt) { cell.classList.add('is_new'); }
      if (mergedMap && mergedMap[r][c]) { cell.classList.add('is_merged'); }
    }
  });
  scoreText.textContent = score;
}

function reset() {
  grid = [];
  for (let r = 0; r < N; r++) { grid.push([0, 0, 0, 0]); }
  score = 0;
  over = false;
  won = false;
  addTile();
  addTile();
  draw();
  message.textContent = '矢印キーかスワイプで、タイルを動かそう';
  startButton.textContent = 'はじめから';
}

// ふたりのとき：1人分を終える
function endTurn() {
  playing = false;
  over = true;
  clearInterval(timer);
  message.textContent = battle.end(score);
  startButton.textContent = battle.startLabel();
}

startButton.addEventListener('click', function () {
  if (!battle.isTwo()) {
    reset();
    boardBox.focus();
    return;
  }
  if (playing) { return; }
  // ふたりで：1人分（60秒）を始める
  reset();
  battle.begin();
  playing = true;
  left = TIME;
  timeText.textContent = left;
  message.textContent = battle.who() + '60秒でスコアをかせごう！';
  startButton.textContent = '遊んでいます…';
  boardBox.focus();
  timer = setInterval(function () {
    left--;
    timeText.textContent = left;
    if (left <= 0) { endTurn(); }
  }, 1000);
});

// キーボード（矢印・WASD）
document.addEventListener('keydown', function (event) {
  const dirs = {
    ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down',
    a: 'left', d: 'right', w: 'up', s: 'down'
  };
  const dir = dirs[event.key];
  if (!dir || event.target.tagName === 'INPUT') { return; }
  event.preventDefault();
  move(dir);
});

// スワイプ：指をはなした位置と、おいた位置の差で向きを決める
let startPoint = null;
boardBox.addEventListener('pointerdown', function (event) {
  startPoint = { x: event.clientX, y: event.clientY };
});
boardBox.addEventListener('pointerup', function (event) {
  if (!startPoint) { return; }
  const dx = event.clientX - startPoint.x;
  const dy = event.clientY - startPoint.y;
  startPoint = null;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) { return; }   // 動きが小さいときは、なにもしない
  if (Math.abs(dx) > Math.abs(dy)) {
    move(dx > 0 ? 'right' : 'left');
  } else {
    move(dy > 0 ? 'down' : 'up');
  }
});

reset();
