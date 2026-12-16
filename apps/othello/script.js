// =========================================================
// オセロ（黒：あなた・1P ／ 白：猫・2P）
//  board は 64マスの配列。1 = 黒、-1 = 白、0 = 何もない
//  マスの番号は 0〜63（左上が0、右へ1ずつ、1行下は +8）
// =========================================================

const boardBox = document.getElementById('ot_board');
const message = document.getElementById('ot_msg');
const cat = document.getElementById('ot_cat');
const resetButton = document.getElementById('ot_reset');
const undoButton = document.getElementById('ot_undo');
const vsButtons = document.querySelectorAll('.app_vs_btn');
const tags = { 1: document.getElementById('ot_p1'), '-1': document.getElementById('ot_p2') };

const BLACK = 1;
const WHITE = -1;
const SIZE = 8;

// 8方向（たて・よこ・ななめ）の [行の動き, 列の動き]
const DIRS = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];

// 猫が使う、マスの点数表（角はとても強い、角のとなりは相手に角を取られやすいので弱い）
const WEIGHT = [
  100, -20, 10, 5, 5, 10, -20, 100,
  -20, -50, -2, -2, -2, -2, -50, -20,
  10, -2, 1, 1, 1, 1, -2, 10,
  5, -2, 1, 0, 0, 1, -2, 5,
  5, -2, 1, 0, 0, 1, -2, 5,
  10, -2, 1, 1, 1, 1, -2, 10,
  -20, -50, -2, -2, -2, -2, -50, -20,
  100, -20, 10, 5, 5, 10, -20, 100
];

let board = [];
let turn = BLACK;
let vs = 'cat';          // 'cat'（猫と）か 'two'（ふたりで）
let busy = false;        // 猫が考えている間は、押せないようにする
let lastMove = -1;
let history = [];        // 待った用：置く前のようす
let round = 0;
const cells = [];

// 64このマスを作る
for (let i = 0; i < SIZE * SIZE; i++) {
  const cell = document.createElement('button');
  cell.type = 'button';
  cell.className = 'ot_cell';
  cell.addEventListener('click', function () { clickCell(i); });
  boardBox.appendChild(cell);
  cells.push(cell);
}

// i のマスに c の石を置いたとき、ひっくり返る石の番号の一覧
function flips(b, i, c) {
  if (b[i] !== 0) { return []; }
  const row = Math.floor(i / SIZE);
  const col = i % SIZE;
  let result = [];
  for (const [dr, dc] of DIRS) {
    const line = [];
    let r = row + dr;
    let k = col + dc;
    // 相手の石が続くあいだ進む
    while (r >= 0 && r < SIZE && k >= 0 && k < SIZE && b[r * SIZE + k] === -c) {
      line.push(r * SIZE + k);
      r += dr;
      k += dc;
    }
    // その先に自分の石があれば、はさめる
    if (line.length > 0 && r >= 0 && r < SIZE && k >= 0 && k < SIZE && b[r * SIZE + k] === c) {
      result = result.concat(line);
    }
  }
  return result;
}

// c が置けるマスの一覧
function movesOf(b, c) {
  const list = [];
  for (let i = 0; i < SIZE * SIZE; i++) {
    if (flips(b, i, c).length > 0) { list.push(i); }
  }
  return list;
}

function countOf(b, c) {
  return b.filter(function (v) { return v === c; }).length;
}

function nameOf(c) {
  if (vs === 'two') { return c === BLACK ? '1P' : '2P'; }
  return c === BLACK ? 'あなた' : '猫';
}

function colorName(c) {
  return c === BLACK ? '黒' : '白';
}

// 画面を書きかえる（flipped：今ひっくり返った石）
function draw(flipped) {
  const hints = (vs === 'cat' && turn === WHITE) ? [] : movesOf(board, turn);
  cells.forEach(function (cell, i) {
    const v = board[i];
    let disc = cell.querySelector('.ot_disc');
    if (v === 0) {
      if (disc) { disc.remove(); }
    } else {
      if (!disc) {
        disc = document.createElement('span');
        disc.className = 'ot_disc';
        if (i === lastMove) { disc.classList.add('is_new'); }
        cell.appendChild(disc);
      }
      disc.classList.toggle('is_black', v === BLACK);
      disc.classList.toggle('is_white', v === WHITE);
      if (flipped && flipped.includes(i)) {
        disc.classList.remove('is_flip');
        void disc.offsetWidth;   // アニメーションをもう一度動かすため
        disc.classList.add('is_flip');
      }
    }
    const canPut = hints.includes(i) && !busy;
    cell.classList.toggle('is_hint', canPut);
    cell.classList.toggle('is_last', i === lastMove);
    cell.disabled = !canPut;
    const row = Math.floor(i / SIZE) + 1;
    const col = (i % SIZE) + 1;
    cell.setAttribute('aria-label', row + '行' + col + '列：' + (v === BLACK ? '黒' : v === WHITE ? '白' : canPut ? '置ける' : 'なし'));
  });
  document.getElementById('ot_count1').textContent = countOf(board, BLACK);
  document.getElementById('ot_count2').textContent = countOf(board, WHITE);
  tags[1].classList.toggle('is_now', turn === BLACK);
  tags[-1].classList.toggle('is_now', turn === WHITE);
  undoButton.disabled = history.length === 0 || busy;
}

// 石を置いて、はさんだ石をひっくり返す
function put(i, c) {
  history.push({ board: board.slice(), turn: c, lastMove: lastMove });
  const list = flips(board, i, c);
  board[i] = c;
  list.forEach(function (k) { board[k] = c; });
  lastMove = i;
  return list;
}

// 次の番へ（置けなければパス、どちらも置けなければ終わり）
function nextTurn() {
  const other = -turn;
  if (movesOf(board, other).length > 0) {
    turn = other;
  } else if (movesOf(board, turn).length > 0) {
    message.textContent = nameOf(other) + 'は置けるところがないので、パス！';
    draw();
    afterTurn(true);
    return;
  } else {
    finish();
    return;
  }
  message.textContent = nameOf(turn) + 'の番です（' + colorName(turn) + '）';
  draw();
  afterTurn(false);
}

// 番がかわったあと：猫の番なら猫が打つ
function afterTurn(passed) {
  if (vs === 'cat' && turn === WHITE) {
    busy = true;
    draw();
    const thisRound = round;
    setTimeout(function () {
      if (thisRound !== round) { return; }
      message.textContent = '猫が考えています…';
      setTimeout(function () {
        if (thisRound !== round) { return; }
        const move = bestMove();
        const flipped = put(move, WHITE);
        busy = false;
        draw(flipped);
        nextTurn();
      }, 350);
    }, passed ? 900 : 200);
  }
}

function clickCell(i) {
  if (busy || (vs === 'cat' && turn === WHITE)) { return; }
  if (flips(board, i, turn).length === 0) { return; }
  const flipped = put(i, turn);
  draw(flipped);
  nextTurn();
}

function finish() {
  draw();
  const b = countOf(board, BLACK);
  const w = countOf(board, WHITE);
  cells.forEach(function (cell) { cell.disabled = true; cell.classList.remove('is_hint'); });
  if (b === w) {
    message.textContent = 'ひきわけ！（' + b + ' 対 ' + w + '）';
    cat.dataset.face = 'normal';
  } else {
    const winner = b > w ? BLACK : WHITE;
    message.textContent = nameOf(winner) + 'の勝ち！（' + b + ' 対 ' + w + '）';
    if (vs === 'cat') {
      cat.dataset.face = winner === WHITE ? 'happy' : 'sad';
    } else {
      cat.dataset.face = 'happy';
    }
  }
}

// ---------- 猫の考え方（ミニマックス法 + アルファベータ法） ----------
// 白（猫）から見た、盤の点数
function evaluate(b) {
  let score = 0;
  for (let i = 0; i < 64; i++) {
    score += b[i] * WEIGHT[i];
  }
  // 置ける場所が多いほど有利
  score += (movesOf(b, WHITE).length - movesOf(b, BLACK).length) * 3;
  return -score;   // WEIGHT は黒が + なので、白から見ると反対
}

function search(b, c, depth, alpha, beta) {
  const moves = movesOf(b, c);
  if (depth === 0) { return evaluate(b); }
  if (moves.length === 0) {
    if (movesOf(b, -c).length === 0) {
      // 終わり：石の数で決まる（白から見て）
      const diff = countOf(b, WHITE) - countOf(b, BLACK);
      return diff * 1000;
    }
    return search(b, -c, depth - 1, alpha, beta);   // パス
  }
  if (c === WHITE) {
    let best = -Infinity;
    for (const m of moves) {
      const nb = b.slice();
      nb[m] = c;
      flips(b, m, c).forEach(function (k) { nb[k] = c; });
      best = Math.max(best, search(nb, -c, depth - 1, alpha, beta));
      alpha = Math.max(alpha, best);
      if (alpha >= beta) { break; }   // これ以上調べなくても結果が変わらない
    }
    return best;
  }
  let best = Infinity;
  for (const m of moves) {
    const nb = b.slice();
    nb[m] = c;
    flips(b, m, c).forEach(function (k) { nb[k] = c; });
    best = Math.min(best, search(nb, -c, depth - 1, alpha, beta));
    beta = Math.min(beta, best);
    if (alpha >= beta) { break; }
  }
  return best;
}

function bestMove() {
  const moves = movesOf(board, WHITE);
  const empty = countOf(board, 0);
  const depth = empty <= 8 ? 6 : 3;   // 終わりが近いときは、深く読む
  let best = -Infinity;
  let choices = [];
  for (const m of moves) {
    const nb = board.slice();
    nb[m] = WHITE;
    flips(board, m, WHITE).forEach(function (k) { nb[k] = WHITE; });
    const value = search(nb, BLACK, depth - 1, -Infinity, Infinity);
    if (value > best) {
      best = value;
      choices = [m];
    } else if (value === best) {
      choices.push(m);
    }
  }
  return choices[Math.floor(Math.random() * choices.length)];
}

// ---------- はじめから ----------
function start() {
  round++;
  board = Array(64).fill(0);
  board[27] = WHITE;
  board[28] = BLACK;
  board[35] = BLACK;
  board[36] = WHITE;
  turn = BLACK;
  busy = false;
  lastMove = -1;
  history = [];
  cells.forEach(function (cell) { cell.textContent = ''; });
  cat.dataset.face = 'normal';
  document.getElementById('ot_name1').textContent = nameOf(BLACK);
  document.getElementById('ot_name2').textContent = nameOf(WHITE);
  message.textContent = nameOf(BLACK) + 'の番です（黒）';
  draw();
}

vsButtons.forEach(function (button) {
  button.addEventListener('click', function () {
    vs = button.dataset.vs;
    vsButtons.forEach(function (b) { b.setAttribute('aria-pressed', String(b === button)); });
    start();
  });
});

// 待った：猫と遊んでいるときは、あなた（黒）の番になるまでもどす
undoButton.addEventListener('click', function () {
  if (busy || history.length === 0) { return; }
  let s = history.pop();
  while (vs === 'cat' && s.turn === WHITE && history.length > 0) { s = history.pop(); }
  round++;   // 猫が打つ予定があっても、取り消す
  board = s.board;
  turn = s.turn;
  lastMove = s.lastMove;
  cat.dataset.face = 'normal';
  message.textContent = '1手もどしました。' + nameOf(turn) + 'の番です（' + colorName(turn) + '）';
  draw();
});

resetButton.addEventListener('click', start);

start();
