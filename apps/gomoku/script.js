// =========================================================
// 五目並べ（黒：あなた・1P ／ 白：猫・2P）
//  board は 15×15 = 225 マスの配列。1 = 黒、-1 = 白、0 = 空き
//  たて・よこ・ななめに 5つ以上ならべたら勝ち
// =========================================================

const boardBox = document.getElementById('gm_board');
const message = document.getElementById('gm_msg');
const levelBox = document.getElementById('gm_levels');
const levelButtons = document.querySelectorAll('.gm_level');
const undoButton = document.getElementById('gm_undo');
const resetButton = document.getElementById('gm_reset');
const vsButtons = document.querySelectorAll('.app_vs_btn');
const tags = { 1: document.getElementById('gm_p1'), '-1': document.getElementById('gm_p2') };

const N = 15;
const BLACK = 1;
const WHITE = -1;
const DIRS = [[0, 1], [1, 0], [1, 1], [1, -1]];   // よこ・たて・ななめ2つ

let board = [];
let turn = BLACK;
let vs = 'cat';
let level = 2;
let over = false;
let busy = false;
let history = [];      // 置いたマスの番号（待った用）
let round = 0;
const cells = [];

for (let i = 0; i < N * N; i++) {
  const cell = document.createElement('button');
  cell.type = 'button';
  cell.className = 'gm_cell';
  // 盤のはしのマスは、線がはみ出さないように印をつける
  const r = Math.floor(i / N);
  const c = i % N;
  if (r === 0) { cell.classList.add('is_top'); }
  if (r === N - 1) { cell.classList.add('is_bottom'); }
  if (c === 0) { cell.classList.add('is_left'); }
  if (c === N - 1) { cell.classList.add('is_right'); }
  // 星（盤の目じるしの点）
  if ([3, 7, 11].includes(r) && [3, 7, 11].includes(c) && (r === 7) === (c === 7)) { cell.classList.add('is_star'); }
  cell.addEventListener('click', function () { clickCell(i); });
  boardBox.appendChild(cell);
  cells.push(cell);
}

function nameOf(c) {
  if (vs === 'two') { return c === BLACK ? '1P' : '2P'; }
  return c === BLACK ? 'あなた' : '猫';
}

// i に置いた石から、dir の向きに同じ色が何こ続くか（両方向）と、はしが空いているか
function lineInfo(b, i, color, dr, dc) {
  const r = Math.floor(i / N);
  const c = i % N;
  let count = 1;
  let open = 0;
  const cellsInLine = [i];
  for (const s of [1, -1]) {
    let rr = r + dr * s;
    let cc = c + dc * s;
    while (rr >= 0 && rr < N && cc >= 0 && cc < N && b[rr * N + cc] === color) {
      count++;
      cellsInLine.push(rr * N + cc);
      rr += dr * s;
      cc += dc * s;
    }
    if (rr >= 0 && rr < N && cc >= 0 && cc < N && b[rr * N + cc] === 0) { open++; }
  }
  return { count: count, open: open, cells: cellsInLine };
}

// 5つならんだか（ならんだ石の一覧、なければ null）
function fiveAt(b, i) {
  for (const [dr, dc] of DIRS) {
    const info = lineInfo(b, i, b[i], dr, dc);
    if (info.count >= 5) { return info.cells; }
  }
  return null;
}

// ---------- 猫の考え方 ----------
// そこに color の石を置いたら、どれくらい良いか
function shapeScore(count, open) {
  if (count >= 5) { return 1000000; }
  if (count === 4) { return open === 2 ? 100000 : open === 1 ? 12000 : 0; }   // 両はしが空いた4つは、もう止められない
  if (count === 3) { return open === 2 ? 10000 : open === 1 ? 800 : 0; }      // 活三（両はしが空いた3つ）
  if (count === 2) { return open === 2 ? 600 : open === 1 ? 60 : 0; }
  return open === 2 ? 20 : open === 1 ? 4 : 0;
}

function pointScore(b, i, color) {
  b[i] = color;
  let score = 0;
  for (const [dr, dc] of DIRS) {
    const info = lineInfo(b, i, color, dr, dc);
    score += shapeScore(info.count, info.open);
  }
  b[i] = 0;
  return score;
}

// 石の近く（2マス以内）の空きマスだけを調べる
function candidates(b) {
  const list = [];
  for (let i = 0; i < N * N; i++) {
    if (b[i] !== 0) { continue; }
    const r = Math.floor(i / N);
    const c = i % N;
    let near = false;
    for (let dr = -2; dr <= 2 && !near; dr++) {
      for (let dc = -2; dc <= 2 && !near; dc++) {
        const rr = r + dr;
        const cc = c + dc;
        if (rr >= 0 && rr < N && cc >= 0 && cc < N && b[rr * N + cc] !== 0) { near = true; }
      }
    }
    if (near) { list.push(i); }
  }
  return list.length > 0 ? list : [Math.floor(N * N / 2)];   // 石がなければ、まん中
}

function catMove() {
  const me = turn;
  // 強さ：自分の形をどれくらい大事にするか ／ 相手をどれくらいふせぐか
  const defend = level === 1 ? 0.5 : level === 2 ? 0.9 : 1.05;
  let best = -1;
  let choices = [];
  for (const i of candidates(board)) {
    let v = pointScore(board, i, me) + pointScore(board, i, -me) * defend;
    if (level === 1) { v += Math.random() * 400; }    // よわい：少しでたらめ
    // まん中に近いほど、少しだけ高く
    const r = Math.floor(i / N);
    const c = i % N;
    v += 7 - (Math.abs(7 - r) + Math.abs(7 - c)) / 2;
    if (v > best) {
      best = v;
      choices = [i];
    } else if (v === best) {
      choices.push(i);
    }
  }
  return choices[Math.floor(Math.random() * choices.length)];
}

// ---------- 画面 ----------
function draw(winCells) {
  const lastAt = history.length > 0 ? history[history.length - 1] : -1;
  cells.forEach(function (cell, i) {
    const v = board[i];
    let stone = cell.querySelector('.gm_stone');
    if (v === 0) {
      if (stone) { stone.remove(); }
    } else if (!stone) {
      stone = document.createElement('span');
      cell.appendChild(stone);
    }
    if (stone) {
      stone.className = 'gm_stone ' + (v === BLACK ? 'is_black' : 'is_white') +
        (i === lastAt ? ' is_last' : '') + (winCells && winCells.includes(i) ? ' is_win' : '');
    }
    cell.disabled = v !== 0 || over || busy || (vs === 'cat' && turn === WHITE);
    const r = Math.floor(i / N) + 1;
    const c = i % N + 1;
    cell.setAttribute('aria-label', r + '行' + c + '列' + (v === BLACK ? '：黒' : v === WHITE ? '：白' : ''));
  });
  tags[1].classList.toggle('is_now', turn === BLACK && !over);
  tags[-1].classList.toggle('is_now', turn === WHITE && !over);
  undoButton.disabled = history.length === 0 || busy;
}

function put(i) {
  board[i] = turn;
  history.push(i);
  const win = fiveAt(board, i);
  if (win) {
    over = true;
    message.textContent = nameOf(turn) + 'の勝ち！（5つならんだ）';
    draw(win);
    return;
  }
  if (board.every(function (v) { return v !== 0; })) {
    over = true;
    message.textContent = 'ひきわけ！';
    draw();
    return;
  }
  turn = -turn;
  message.textContent = nameOf(turn) + 'の番です（' + (turn === BLACK ? '黒' : '白') + '）';
  draw();

  if (vs === 'cat' && turn === WHITE) {
    busy = true;
    message.textContent = '猫が考えています…';
    draw();
    const thisRound = round;
    setTimeout(function () {
      if (thisRound !== round) { return; }
      busy = false;
      put(catMove());
    }, 400);
  }
}

function clickCell(i) {
  if (over || busy || board[i] !== 0 || (vs === 'cat' && turn === WHITE)) { return; }
  put(i);
}

// 待った：猫と遊んでいるときは、猫の石とあなたの石の2つをもどす
undoButton.addEventListener('click', function () {
  if (busy || history.length === 0) { return; }
  const count = vs === 'cat' && history.length >= 2 && (over ? board[history[history.length - 1]] === WHITE : true) ? 2 : 1;
  for (let k = 0; k < count; k++) {
    const i = history.pop();
    turn = board[i];
    board[i] = 0;
  }
  over = false;
  message.textContent = '1手もどしました。' + nameOf(turn) + 'の番です';
  draw();
});

function start() {
  round++;
  board = Array(N * N).fill(0);
  turn = BLACK;
  over = false;
  busy = false;
  history = [];
  document.getElementById('gm_name1').textContent = nameOf(BLACK);
  document.getElementById('gm_name2').textContent = nameOf(WHITE);
  message.textContent = nameOf(BLACK) + 'の番です（黒）';
  draw();
}

levelButtons.forEach(function (button) {
  button.addEventListener('click', function () {
    level = Number(button.dataset.level);
    levelButtons.forEach(function (b) { b.setAttribute('aria-pressed', String(b === button)); });
  });
});

vsButtons.forEach(function (button) {
  button.addEventListener('click', function () {
    vs = button.dataset.vs;
    vsButtons.forEach(function (b) { b.setAttribute('aria-pressed', String(b === button)); });
    levelBox.hidden = vs === 'two';
    start();
  });
});

resetButton.addEventListener('click', start);

start();
