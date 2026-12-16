// =========================================================
// 四目並べ（黒：あなた・1P ／ 白：猫・2P）
//  board[段][列]：1 = 黒、-1 = 白、0 = 空き（段 0 がいちばん上）
//  列を押すと、その列のいちばん下の空きに石が入る
// =========================================================

const cellsBox = document.getElementById('c4_cells');
const colButtons = document.querySelectorAll('.c4_col');
const message = document.getElementById('c4_msg');
const levelBox = document.getElementById('c4_levels');
const levelButtons = document.querySelectorAll('.c4_level');
const resetButton = document.getElementById('c4_reset');
const undoButton = document.getElementById('c4_undo');
const vsButtons = document.querySelectorAll('.app_vs_btn');
const tags = { 1: document.getElementById('c4_p1'), '-1': document.getElementById('c4_p2') };

const ROWS = 6;
const COLS = 7;
const BLACK = 1;
const WHITE = -1;
// 猫が考えるとき、まん中の列から先に調べる（まん中ほど良い手が多いので、速く読める）
const ORDER = [3, 2, 4, 1, 5, 0, 6];

let board = [];
let turn = BLACK;
let vs = 'cat';
let depth = 4;
let over = false;
let busy = false;
let round = 0;
let history = [];   // 置いた石 { r, c, color }（待った用）
const cells = [];

for (let r = 0; r < ROWS; r++) {
  for (let c = 0; c < COLS; c++) {
    const cell = document.createElement('div');
    cell.className = 'c4_cell';
    cellsBox.appendChild(cell);
    cells.push(cell);
  }
}

function nameOf(c) {
  if (vs === 'two') { return c === BLACK ? '1P' : '2P'; }
  return c === BLACK ? 'あなた' : '猫';
}

// その列の、石が入る段（入らなければ -1）
function dropRow(b, col) {
  for (let r = ROWS - 1; r >= 0; r--) {
    if (b[r][col] === 0) { return r; }
  }
  return -1;
}

// (r, c) に置いた石で、4つならんだか。ならんだ石の場所の一覧を返す
function winLine(b, r, c) {
  const color = b[r][c];
  const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
  for (const [dr, dc] of dirs) {
    const line = [[r, c]];
    for (const s of [1, -1]) {
      let rr = r + dr * s;
      let cc = c + dc * s;
      while (rr >= 0 && rr < ROWS && cc >= 0 && cc < COLS && b[rr][cc] === color) {
        line.push([rr, cc]);
        rr += dr * s;
        cc += dc * s;
      }
    }
    if (line.length >= 4) { return line; }
  }
  return null;
}

// ---------- 猫の考え方 ----------
// 4マスのまとまりごとに点をつける（自分の石が多く、相手の石がないほど高い）
function scoreWindow(cellsOf4) {
  let mine = 0;
  let theirs = 0;
  cellsOf4.forEach(function (v) {
    if (v === WHITE) { mine++; }
    if (v === BLACK) { theirs++; }
  });
  if (mine > 0 && theirs > 0) { return 0; }
  const points = [0, 1, 6, 40, 1000];
  return mine > 0 ? points[mine] : -points[theirs];
}

function evaluate(b) {
  let score = 0;
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (c + 3 < COLS) { score += scoreWindow([b[r][c], b[r][c + 1], b[r][c + 2], b[r][c + 3]]); }
      if (r + 3 < ROWS) { score += scoreWindow([b[r][c], b[r + 1][c], b[r + 2][c], b[r + 3][c]]); }
      if (r + 3 < ROWS && c + 3 < COLS) { score += scoreWindow([b[r][c], b[r + 1][c + 1], b[r + 2][c + 2], b[r + 3][c + 3]]); }
      if (r + 3 < ROWS && c - 3 >= 0) { score += scoreWindow([b[r][c], b[r + 1][c - 1], b[r + 2][c - 2], b[r + 3][c - 3]]); }
    }
    // まん中の列の石は、少し点を足す
    if (b[r][3] === WHITE) { score += 3; }
    if (b[r][3] === BLACK) { score -= 3; }
  }
  return score;
}

// ミニマックス法（アルファベータ法つき）。白（猫）から見た点数を返す
function search(b, d, alpha, beta, color) {
  let any = false;
  if (color === WHITE) {
    let best = -Infinity;
    for (const c of ORDER) {
      const r = dropRow(b, c);
      if (r < 0) { continue; }
      any = true;
      b[r][c] = WHITE;
      let v;
      if (winLine(b, r, c)) { v = 100000 + d; }        // 早く勝つほど高い
      else if (d <= 1) { v = evaluate(b); }
      else { v = search(b, d - 1, alpha, beta, BLACK); }
      b[r][c] = 0;
      best = Math.max(best, v);
      alpha = Math.max(alpha, v);
      if (alpha >= beta) { break; }
    }
    return any ? best : 0;   // 置ける所がない＝ひきわけ
  }
  let best = Infinity;
  for (const c of ORDER) {
    const r = dropRow(b, c);
    if (r < 0) { continue; }
    any = true;
    b[r][c] = BLACK;
    let v;
    if (winLine(b, r, c)) { v = -100000 - d; }
    else if (d <= 1) { v = evaluate(b); }
    else { v = search(b, d - 1, alpha, beta, WHITE); }
    b[r][c] = 0;
    best = Math.min(best, v);
    beta = Math.min(beta, v);
    if (alpha >= beta) { break; }
  }
  return any ? best : 0;
}

function catMove() {
  const b = board.map(function (row) { return row.slice(); });
  let best = -Infinity;
  let choices = [];
  for (const c of ORDER) {
    const r = dropRow(b, c);
    if (r < 0) { continue; }
    b[r][c] = WHITE;
    const v = winLine(b, r, c) ? 1000000 : search(b, depth - 1, -Infinity, Infinity, BLACK);
    b[r][c] = 0;
    if (v > best) {
      best = v;
      choices = [c];
    } else if (v === best) {
      choices.push(c);
    }
  }
  // 「よわい」は、ときどきでたらめに置く
  if (depth <= 2 && Math.random() < 0.3) {
    const open = ORDER.filter(function (c) { return dropRow(board, c) >= 0; });
    return open[Math.floor(Math.random() * open.length)];
  }
  return choices[Math.floor(Math.random() * choices.length)];
}

// ---------- 画面 ----------
function drawDisc(r, c, animate) {
  const cell = cells[r * COLS + c];
  const disc = document.createElement('span');
  disc.className = 'c4_disc ' + (board[r][c] === BLACK ? 'is_black' : 'is_white');
  if (animate) {
    disc.classList.add('is_drop');
    disc.style.setProperty('--drop', r + 1);
  }
  cell.appendChild(disc);
}

function updateButtons() {
  const humanTurn = !over && !busy && (vs === 'two' || turn === BLACK);
  colButtons.forEach(function (button, c) {
    button.disabled = !humanTurn || dropRow(board, c) < 0;
  });
  tags[1].classList.toggle('is_now', turn === BLACK && !over);
  tags[-1].classList.toggle('is_now', turn === WHITE && !over);
  undoButton.disabled = history.length === 0 || busy;
}

// c の列に、今の番の石を落とす
function play(c) {
  const r = dropRow(board, c);
  if (r < 0 || over) { return; }
  board[r][c] = turn;
  history.push({ r: r, c: c, color: turn });
  drawDisc(r, c, true);

  const line = winLine(board, r, c);
  if (line) {
    over = true;
    line.forEach(function (p) {
      const disc = cells[p[0] * COLS + p[1]].querySelector('.c4_disc');
      if (disc) { disc.classList.add('is_win'); }
    });
    message.textContent = nameOf(turn) + 'の勝ち！';
    updateButtons();
    return;
  }
  if (board.every(function (row) { return row.every(function (v) { return v !== 0; }); })) {
    over = true;
    message.textContent = 'ひきわけ！';
    updateButtons();
    return;
  }

  turn = -turn;
  message.textContent = nameOf(turn) + 'の番です（' + (turn === BLACK ? '黒' : '白') + '）';
  updateButtons();

  if (vs === 'cat' && turn === WHITE) {
    busy = true;
    message.textContent = '猫が考えています…';
    updateButtons();
    const thisRound = round;
    setTimeout(function () {
      if (thisRound !== round) { return; }
      const col = catMove();
      busy = false;
      play(col);
    }, 450);
  }
}

colButtons.forEach(function (button, c) {
  button.addEventListener('click', function () {
    if (busy || over || (vs === 'cat' && turn === WHITE)) { return; }
    play(c);
  });
});

// 待った：猫と遊んでいるときは、猫の石とあなたの石の2つをもどす
undoButton.addEventListener('click', function () {
  if (busy || history.length === 0) { return; }
  let last = history.pop();
  removeDisc(last);
  if (vs === 'cat' && last.color === WHITE && history.length > 0) {
    last = history.pop();
    removeDisc(last);
  }
  round++;
  turn = last.color;
  over = false;
  cellsBox.querySelectorAll('.is_win').forEach(function (d) { d.classList.remove('is_win'); });
  message.textContent = '1手もどしました。' + nameOf(turn) + 'の番です（' + (turn === BLACK ? '黒' : '白') + '）';
  updateButtons();
});

function removeDisc(m) {
  board[m.r][m.c] = 0;
  cells[m.r * COLS + m.c].textContent = '';
}

function start() {
  round++;
  board = [];
  for (let r = 0; r < ROWS; r++) { board.push(Array(COLS).fill(0)); }
  cells.forEach(function (cell) { cell.textContent = ''; });
  history = [];
  turn = BLACK;
  over = false;
  busy = false;
  document.getElementById('c4_name1').textContent = nameOf(BLACK);
  document.getElementById('c4_name2').textContent = nameOf(WHITE);
  message.textContent = nameOf(BLACK) + 'の番です（黒）';
  updateButtons();
}

levelButtons.forEach(function (button) {
  button.addEventListener('click', function () {
    depth = Number(button.dataset.depth);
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
