// =========================================================
// チェッカー（白：あなた・1P ／ 黒：猫・2P）
//  board は 64マスの配列。駒は { c: 'w' か 'b', k: キングか }
//  駒は黒いマス（行 + 列 が奇数のマス）だけを使う。白は上へ、黒は下へ進む
//  ・取れる駒があるときは、かならず取る。続けて取れるときは、続けて取る
//  ・いちばん奥まで行くとキング（うしろにも動ける）
// =========================================================

const boardBox = document.getElementById('ck_board');
const message = document.getElementById('ck_msg');
const levelBox = document.getElementById('ck_levels');
const levelButtons = document.querySelectorAll('.ck_level');
const undoButton = document.getElementById('ck_undo');
const resetButton = document.getElementById('ck_reset');
const vsButtons = document.querySelectorAll('.app_vs_btn');
const tags = { w: document.getElementById('ck_p1'), b: document.getElementById('ck_p2') };
const counts = { w: document.getElementById('ck_count1'), b: document.getElementById('ck_count2') };

const DEPTHS = { 1: 2, 2: 4, 3: 7 };   // 何手先まで読むか
const DRAW_LIMIT = 80;                 // 80手のあいだ、どちらも駒を取らなかったら、ひきわけ

let board = [];
let turn = 'w';
let vs = 'cat';
let depth = 4;
let over = false;
let busy = false;
let quiet = 0;          // 駒を取らなかった手が、何手続いているか
let history = [];
let selected = -1;
let targets = [];
let lastPath = [];
let round = 0;
const cells = [];

for (let i = 0; i < 64; i++) {
  const cell = document.createElement('button');
  cell.type = 'button';
  const dark = ((i >> 3) + (i & 7)) % 2 === 1;
  cell.className = 'ck_cell ' + (dark ? 'is_dark' : 'is_light');
  if (!dark) { cell.disabled = true; cell.tabIndex = -1; }
  cell.addEventListener('click', function () { clickCell(i); });
  boardBox.appendChild(cell);
  cells.push(cell);
}

const other = function (c) { return c === 'w' ? 'b' : 'w'; };

// 駒が進める向き（白は上 = 行が -1、黒は下 = 行が +1。キングは両方）
function dirsOf(p) {
  const forward = p.c === 'w' ? -1 : 1;
  const list = [[forward, -1], [forward, 1]];
  if (p.k) { list.push([-forward, -1], [-forward, 1]); }
  return list;
}

function lastRow(c) {
  return c === 'w' ? 0 : 7;
}

// 続けて取る道すじを全部さがす（再帰）
//  at：今いるマス、p：動いている駒、path：通ったマス、caught：取った駒のマス
function jumps(at, p, path, caught, out) {
  const r = at >> 3;
  const c = at & 7;
  let found = false;
  for (const [dr, dc] of dirsOf(p)) {
    const mr = r + dr;
    const mc = c + dc;
    const lr = r + dr * 2;
    const lc = c + dc * 2;
    if (lr < 0 || lr > 7 || lc < 0 || lc > 7) { continue; }
    const mid = mr * 8 + mc;
    const land = lr * 8 + lc;
    const enemy = board[mid];
    if (!enemy || enemy.c === p.c || caught.includes(mid) || board[land]) { continue; }
    found = true;
    // キングになったら、そこで取るのをやめる（アメリカ式のルール）
    if (!p.k && lr === lastRow(p.c)) {
      out.push({ path: path.concat([land]), caught: caught.concat([mid]) });
    } else {
      jumps(land, p, path.concat([land]), caught.concat([mid]), out);
    }
  }
  if (!found && caught.length > 0) {
    out.push({ path: path, caught: caught });
  }
}

// side が指せる手の一覧（取れるときは、取る手だけ）
function movesOf(side) {
  const captures = [];
  const steps = [];
  for (let i = 0; i < 64; i++) {
    const p = board[i];
    if (!p || p.c !== side) { continue; }
    // 取る手（動く駒は、いったん盤からどかして調べる）
    const found = [];
    board[i] = null;
    jumps(i, p, [i], [], found);
    board[i] = p;
    found.forEach(function (f) { captures.push({ from: i, to: f.path[f.path.length - 1], path: f.path, caught: f.caught }); });
    // ふつうに1マス進む手
    const r = i >> 3;
    const c = i & 7;
    for (const [dr, dc] of dirsOf(p)) {
      const rr = r + dr;
      const cc = c + dc;
      if (rr < 0 || rr > 7 || cc < 0 || cc > 7) { continue; }
      if (!board[rr * 8 + cc]) { steps.push({ from: i, to: rr * 8 + cc, path: [i, rr * 8 + cc], caught: [] }); }
    }
  }
  return captures.length > 0 ? captures : steps;
}

function make(m) {
  const p = board[m.from];
  m.piece = p;
  m.taken = m.caught.map(function (sq) { return board[sq]; });
  board[m.from] = null;
  m.caught.forEach(function (sq) { board[sq] = null; });
  const crown = !p.k && (m.to >> 3) === lastRow(p.c);
  board[m.to] = crown ? { c: p.c, k: true } : p;
  m.crown = crown;
  turn = other(turn);
}

function unmake(m) {
  turn = other(turn);
  board[m.to] = null;
  board[m.from] = m.piece;
  m.caught.forEach(function (sq, k) { board[sq] = m.taken[k]; });
}

// ---------- 猫の考え方 ----------
function evaluate(side) {
  let score = 0;
  for (let i = 0; i < 64; i++) {
    const p = board[i];
    if (!p) { continue; }
    const r = i >> 3;
    const c = i & 7;
    let v = p.k ? 170 : 100;
    if (!p.k) { v += (p.c === 'w' ? 7 - r : r) * 4; }      // 前に進んでいるほど高い
    if (c >= 2 && c <= 5 && r >= 2 && r <= 5) { v += 6; }  // まん中は少し高い
    if ((r === 0 || r === 7) && !p.k) { v += 5; }          // 自分のいちばんうしろの段を守る
    score += p.c === side ? v : -v;
  }
  return score;
}

function search(side, d, alpha, beta, ply) {
  const moves = movesOf(side);
  if (moves.length === 0) { return -100000 + ply; }   // 動けない＝負け
  if (d === 0) { return evaluate(side); }
  moves.sort(function (a, b) { return b.caught.length - a.caught.length; });
  for (const m of moves) {
    make(m);
    const v = -search(other(side), d - 1, -beta, -alpha, ply + 1);
    unmake(m);
    if (v > alpha) { alpha = v; }
    if (alpha >= beta) { break; }
  }
  return alpha;
}

function catMove() {
  const moves = movesOf(turn);
  let best = -Infinity;
  let choice = moves[0];
  for (const m of moves) {
    make(m);
    const v = -search(turn, depth - 1, -Infinity, -best + 10, 1) + Math.random() * 10;
    unmake(m);
    if (v > best) {
      best = v;
      choice = m;
    }
  }
  return choice;
}

// ---------- 画面 ----------
function nameOf(c) {
  if (vs === 'two') { return c === 'w' ? '1P' : '2P'; }
  return c === 'w' ? 'あなた' : '猫';
}

function colorName(c) {
  return c === 'w' ? '白' : '黒';
}

function draw() {
  const movable = (over || busy || (vs === 'cat' && turn === 'b')) ? [] : movesOf(turn);
  const fromSet = movable.map(function (m) { return m.from; });
  const targetSet = targets.map(function (m) { return m.to; });
  cells.forEach(function (cell, i) {
    if (cell.classList.contains('is_light')) { return; }
    const p = board[i];
    cell.textContent = '';
    if (p) {
      const piece = document.createElement('span');
      piece.className = 'ck_piece is_' + p.c + (p.k ? ' is_king' : '');
      if (p.k) { piece.textContent = '♛︎'; }
      cell.appendChild(piece);
    }
    cell.classList.toggle('can_move', fromSet.includes(i));
    cell.classList.toggle('is_selected', i === selected);
    cell.classList.toggle('is_target', targetSet.includes(i));
    cell.classList.toggle('is_last', lastPath.includes(i));
    const name = 'abcdefgh'[i & 7] + (8 - (i >> 3));
    cell.setAttribute('aria-label', name + (p ? '：' + colorName(p.c) + (p.k ? 'のキング' : 'の駒') : ''));
  });
  ['w', 'b'].forEach(function (c) {
    counts[c].textContent = board.filter(function (p) { return p && p.c === c; }).length;
    tags[c].classList.toggle('is_now', turn === c && !over);
  });
  undoButton.disabled = history.length === 0 || busy;
}

function clickCell(i) {
  if (over || busy || (vs === 'cat' && turn === 'b')) { return; }
  const option = targets.find(function (m) { return m.to === i; });
  if (selected >= 0 && option) {
    play(option);
    return;
  }
  const p = board[i];
  if (p && p.c === turn && i !== selected) {
    selected = i;
    targets = movesOf(turn).filter(function (m) { return m.from === i; });
    if (targets.length === 0) {
      const must = movesOf(turn)[0];
      message.textContent = must && must.caught.length > 0 ? '取れる駒があるときは、かならず取ります' : 'その駒は動かせません';
    }
  } else {
    selected = -1;
    targets = [];
  }
  draw();
}

function play(m) {
  history.push({ board: board.slice(), turn: turn, quiet: quiet, lastPath: lastPath, over: over });
  make(m);
  quiet = m.caught.length > 0 ? 0 : quiet + 1;
  lastPath = m.path;
  selected = -1;
  targets = [];
  afterMove(m);
}

function afterMove(m) {
  if (movesOf(turn).length === 0) {
    over = true;
    message.textContent = nameOf(other(turn)) + 'の勝ち！（' + nameOf(turn) + 'は動けません）';
    draw();
    return;
  }
  if (quiet >= DRAW_LIMIT) {
    over = true;
    message.textContent = '長いあいだ駒を取らなかったので、ひきわけ！';
    draw();
    return;
  }
  let note = '';
  if (m && m.caught.length >= 2) { note = m.caught.length + 'こ続けて取った！ '; }
  else if (m && m.caught.length === 1) { note = '取った！ '; }
  if (m && m.crown) { note += 'キングになった！ '; }
  message.textContent = note + nameOf(turn) + 'の番です（' + colorName(turn) + '）';
  draw();

  if (vs === 'cat' && turn === 'b') {
    busy = true;
    draw();
    const thisRound = round;
    setTimeout(function () {
      if (thisRound !== round) { return; }
      const move = catMove();
      busy = false;
      play(move);
    }, 450);
  }
}

// 待った：猫と遊んでいるときは、あなたの番になるまでもどす
undoButton.addEventListener('click', function () {
  if (busy || history.length === 0) { return; }
  let s = history.pop();
  while (vs === 'cat' && s.turn === 'b' && history.length > 0) { s = history.pop(); }
  board = s.board;
  turn = s.turn;
  quiet = s.quiet;
  lastPath = s.lastPath;
  over = false;
  selected = -1;
  targets = [];
  message.textContent = '1手もどしました。' + nameOf(turn) + 'の番です（' + colorName(turn) + '）';
  draw();
});

function start() {
  round++;
  board = Array(64).fill(null);
  for (let i = 0; i < 64; i++) {
    const r = i >> 3;
    if (((r + (i & 7)) % 2) !== 1) { continue; }
    if (r <= 2) { board[i] = { c: 'b', k: false }; }
    if (r >= 5) { board[i] = { c: 'w', k: false }; }
  }
  turn = 'w';
  over = false;
  busy = false;
  quiet = 0;
  history = [];
  selected = -1;
  targets = [];
  lastPath = [];
  document.getElementById('ck_name1').textContent = nameOf('w');
  document.getElementById('ck_name2').textContent = nameOf('b');
  message.textContent = nameOf('w') + 'の番です（白）。動かす駒を押してね';
  draw();
}

levelButtons.forEach(function (button) {
  button.addEventListener('click', function () {
    depth = DEPTHS[button.dataset.level];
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
