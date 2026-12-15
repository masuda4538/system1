// =========================================================
// ○×ゲーム（あなた：○ ／ 猫：肉球）
//  board は 9マスの配列。'o' / 'x' / null が入る
//    0 | 1 | 2
//    3 | 4 | 5
//    6 | 7 | 8
// =========================================================

const cells = document.querySelectorAll('.ox_cell');
const message = document.getElementById('ox_msg');
const cat = document.getElementById('ox_cat');
const levelButtons = document.querySelectorAll('.ox_level');
const resetButton = document.getElementById('ox_reset');
const marks = document.getElementById('ox_marks');

// そろったら勝ちになる8本の線
const LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],   // よこ
  [0, 3, 6], [1, 4, 7], [2, 5, 8],   // たて
  [0, 4, 8], [2, 4, 6]               // ななめ
];

let board = [];
let level = 'normal';
let playing = false;
let youFirst = true;      // 先に打つ人（1回ごとに入れかえる）
let round = 0;            // 何回目の勝負か（猫が考えている間に「もう一回」を押されたときのため）
const score = { win: 0, draw: 0, lose: 0 };

// 勝った人を調べる（'o' / 'x' / 'draw' / null）と、そろった線
function judge(b) {
  for (const line of LINES) {
    const [a, c, d] = line;
    if (b[a] && b[a] === b[c] && b[a] === b[d]) {
      return { winner: b[a], line: line };
    }
  }
  if (b.every(function (v) { return v !== null; })) {
    return { winner: 'draw', line: [] };
  }
  return { winner: null, line: [] };
}

// あいているマスの番号
function emptyCells(b) {
  const list = [];
  b.forEach(function (v, i) { if (v === null) { list.push(i); } });
  return list;
}

// ミニマックス法：先の手を全部ためして、点数をつける
//  猫が勝つ → +10、あなたが勝つ → -10、ひきわけ → 0（早く勝つほど点を高く）
function minimax(b, isCat, depth) {
  const result = judge(b).winner;
  if (result === 'x') { return 10 - depth; }
  if (result === 'o') { return depth - 10; }
  if (result === 'draw') { return 0; }

  let best = isCat ? -Infinity : Infinity;
  for (const i of emptyCells(b)) {
    b[i] = isCat ? 'x' : 'o';
    const value = minimax(b, !isCat, depth + 1);
    b[i] = null;
    best = isCat ? Math.max(best, value) : Math.min(best, value);
  }
  return best;
}

// いちばん点数が高いマス（同じ点数がいくつかあれば、その中からランダム）
function bestMove() {
  let bestValue = -Infinity;
  let choices = [];
  for (const i of emptyCells(board)) {
    board[i] = 'x';
    const value = minimax(board, false, 1);
    board[i] = null;
    if (value > bestValue) {
      bestValue = value;
      choices = [i];
    } else if (value === bestValue) {
      choices.push(i);
    }
  }
  return choices[Math.floor(Math.random() * choices.length)];
}

function randomMove() {
  const list = emptyCells(board);
  return list[Math.floor(Math.random() * list.length)];
}

// 猫の手：強さによって変える
function catMove() {
  if (level === 'easy') { return randomMove(); }
  if (level === 'normal' && Math.random() < 0.35) { return randomMove(); }   // ときどき、わざと間ちがえる
  return bestMove();
}

// マスにしるしをかく
function put(i, mark) {
  board[i] = mark;
  const svg = marks.content.querySelector('[data-mark="' + mark + '"]').cloneNode(true);
  cells[i].appendChild(svg);
  cells[i].disabled = true;
  cells[i].setAttribute('aria-label', (i + 1) + '番目のマス：' + (mark === 'o' ? 'あなた' : '猫'));
}

function setFace(face) {
  cat.dataset.face = face;
}

function drawScore() {
  document.getElementById('ox_win').textContent = score.win;
  document.getElementById('ox_draw').textContent = score.draw;
  document.getElementById('ox_lose').textContent = score.lose;
}

// 勝負がついたかを調べる。ついたら true
function checkEnd() {
  const result = judge(board);
  if (result.winner === null) { return false; }

  playing = false;
  cells.forEach(function (c) { c.disabled = true; });
  result.line.forEach(function (i) { cells[i].classList.add('is_line'); });

  if (result.winner === 'o') {
    score.win++;
    message.textContent = 'あなたの勝ち！';
    setFace('sad');
  } else if (result.winner === 'x') {
    score.lose++;
    message.textContent = '猫の勝ち…！';
    setFace('happy');
  } else {
    score.draw++;
    message.textContent = 'ひきわけ！';
    setFace('normal');
  }
  drawScore();
  return true;
}

function catTurn() {
  message.textContent = '猫が考えています…';
  cells.forEach(function (c) { c.disabled = true; });
  const thisRound = round;
  setTimeout(function () {
    if (thisRound !== round) { return; }   // もう次の勝負が始まっていたら、何もしない
    put(catMove(), 'x');
    if (checkEnd()) { return; }
    message.textContent = 'あなたの番です（○）';
    cells.forEach(function (c, i) { c.disabled = board[i] !== null; });
  }, 500);
}

function start() {
  round++;
  board = Array(9).fill(null);
  playing = true;
  setFace('normal');
  cells.forEach(function (c, i) {
    c.textContent = '';
    c.disabled = false;
    c.classList.remove('is_line');
    c.setAttribute('aria-label', (i + 1) + '番目のマス');
  });
  if (youFirst) {
    message.textContent = 'あなたが先です（○）';
  } else {
    catTurn();
  }
}

cells.forEach(function (cell, i) {
  cell.addEventListener('click', function () {
    if (!playing || board[i] !== null) { return; }
    put(i, 'o');
    if (checkEnd()) { return; }
    catTurn();
  });
});

levelButtons.forEach(function (button) {
  button.addEventListener('click', function () {
    level = button.dataset.level;
    levelButtons.forEach(function (b) { b.setAttribute('aria-pressed', String(b === button)); });
  });
});

resetButton.addEventListener('click', function () {
  youFirst = !youFirst;
  start();
});

start();
