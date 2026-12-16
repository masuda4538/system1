// =========================================================
// チェス（白：あなた・1P ／ 黒：猫・2P）
//  board は 64マスの配列。マスの番号 = 行 × 8 + 列（左上 a8 が 0、右下 h1 が 63）
//  駒は { t: しゅるい, c: 色 }  しゅるい：K キング、Q クイーン、R ルーク、B ビショップ、N ナイト、P ポーン
//  色：'w'（白）・'b'（黒）
// =========================================================

const boardBox = document.getElementById('ch_board');
const message = document.getElementById('ch_msg');
const takenBoxes = { w: document.getElementById('ch_taken0'), b: document.getElementById('ch_taken1') };
const tags = { w: document.getElementById('ch_p1'), b: document.getElementById('ch_p2') };
const levelBox = document.getElementById('ch_levels');
const levelButtons = document.querySelectorAll('.ch_level');
const undoButton = document.getElementById('ch_undo');
const resetButton = document.getElementById('ch_reset');
const promoteBox = document.getElementById('ch_promote');
const promoteButtons = document.querySelectorAll('.ch_pro');
const vsButtons = document.querySelectorAll('.app_vs_btn');

// 駒の絵（文字）。白も黒も同じ形の字を使い、色は CSS でぬる（︎ は「絵文字にしない」しるし）
const GLYPH = { K: '♚︎', Q: '♛︎', R: '♜︎', B: '♝︎', N: '♞︎', P: '♟︎' };
const NAME = { K: 'キング', Q: 'クイーン', R: 'ルーク', B: 'ビショップ', N: 'ナイト', P: 'ポーン' };
const VALUE = { K: 0, Q: 900, R: 500, B: 330, N: 320, P: 100 };

// 動く向き [行, 列]
const KNIGHT = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
const KING = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
const DIAG = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const ORTH = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const SLIDES = { B: DIAG, R: ORTH, Q: DIAG.concat(ORTH) };

let board = [];
let turn = 'w';
let rights = {};          // キャスリングできるか { wK, wQ, bK, bQ }（K = キング側、Q = クイーン側）
let ep = -1;              // アンパッサンで取れるマス（なければ -1）
let taken = { w: [], b: [] };   // それぞれが取った駒
let history = [];         // 待った用：指す前のようす
let last = null;          // 最後の手 { from, to }
let selected = -1;
let targets = [];
let pendingPromo = null;  // 昇格をえらんでいる間の手の一覧
let vs = 'cat';
let depth = 2;
const DEPTHS = { 1: 1, 2: 2, 3: 4 };   // よわい：1手、ふつう：2手、つよい：4手 先まで読む
let over = false;
let busy = false;
let round = 0;
const cells = [];

for (let i = 0; i < 64; i++) {
  const cell = document.createElement('button');
  cell.type = 'button';
  cell.className = 'ch_cell ' + (((i >> 3) + (i & 7)) % 2 === 0 ? 'is_light' : 'is_dark');
  cell.addEventListener('click', function () { clickCell(i); });
  boardBox.appendChild(cell);
  cells.push(cell);
}

const other = function (c) { return c === 'w' ? 'b' : 'w'; };
const rowOf = function (i) { return i >> 3; };
const colOf = function (i) { return i & 7; };
const inside = function (r, c) { return r >= 0 && r < 8 && c >= 0 && c < 8; };

// マスの名前（a1〜h8）
function squareName(i) {
  return 'abcdefgh'[colOf(i)] + (8 - rowOf(i));
}

// ---------- 利き（そのマスを取れるか） ----------
function attacked(sq, by) {
  const r = rowOf(sq);
  const c = colOf(sq);
  // ポーン：白は上へ、黒は下へ取る → 白のポーンは sq の1つ下の行にいる
  const pr = by === 'w' ? r + 1 : r - 1;
  for (const dc of [-1, 1]) {
    if (inside(pr, c + dc)) {
      const p = board[pr * 8 + c + dc];
      if (p && p.c === by && p.t === 'P') { return true; }
    }
  }
  for (const [dr, dc] of KNIGHT) {
    if (inside(r + dr, c + dc)) {
      const p = board[(r + dr) * 8 + c + dc];
      if (p && p.c === by && p.t === 'N') { return true; }
    }
  }
  for (const [dr, dc] of KING) {
    if (inside(r + dr, c + dc)) {
      const p = board[(r + dr) * 8 + c + dc];
      if (p && p.c === by && p.t === 'K') { return true; }
    }
  }
  for (const [dr, dc] of DIAG.concat(ORTH)) {
    const diag = dr !== 0 && dc !== 0;
    let rr = r + dr;
    let cc = c + dc;
    while (inside(rr, cc)) {
      const p = board[rr * 8 + cc];
      if (p) {
        if (p.c === by && (p.t === 'Q' || (diag && p.t === 'B') || (!diag && p.t === 'R'))) { return true; }
        break;
      }
      rr += dr;
      cc += dc;
    }
  }
  return false;
}

function kingOf(c) {
  for (let i = 0; i < 64; i++) {
    if (board[i] && board[i].t === 'K' && board[i].c === c) { return i; }
  }
  return -1;
}

function inCheck(c) {
  return attacked(kingOf(c), other(c));
}

// ---------- 手を作る ----------
function pseudoMoves(side) {
  const list = [];
  const add = function (from, to, extra) {
    const m = { from: from, to: to };
    if (extra) { Object.assign(m, extra); }
    list.push(m);
  };
  for (let i = 0; i < 64; i++) {
    const p = board[i];
    if (!p || p.c !== side) { continue; }
    const r = rowOf(i);
    const c = colOf(i);

    if (p.t === 'P') {
      const dir = side === 'w' ? -1 : 1;
      const startRow = side === 'w' ? 6 : 1;
      const lastRow = side === 'w' ? 0 : 7;
      const pawnTo = function (to, extra) {
        if (rowOf(to) === lastRow) {
          ['Q', 'R', 'B', 'N'].forEach(function (t) { add(i, to, Object.assign({ promo: t }, extra || {})); });
        } else {
          add(i, to, extra);
        }
      };
      const one = (r + dir) * 8 + c;
      if (inside(r + dir, c) && !board[one]) {
        pawnTo(one);
        const two = (r + dir * 2) * 8 + c;
        if (r === startRow && !board[two]) { add(i, two, { double: true }); }
      }
      for (const dc of [-1, 1]) {
        if (!inside(r + dir, c + dc)) { continue; }
        const to = (r + dir) * 8 + c + dc;
        if (board[to] && board[to].c !== side) { pawnTo(to); }
        if (to === ep) { add(i, to, { enPassant: true }); }
      }
      continue;
    }

    if (p.t === 'N' || p.t === 'K') {
      for (const [dr, dc] of (p.t === 'N' ? KNIGHT : KING)) {
        if (!inside(r + dr, c + dc)) { continue; }
        const to = (r + dr) * 8 + c + dc;
        if (!board[to] || board[to].c !== side) { add(i, to); }
      }
      // キャスリング：キングもルークも動いていない・あいだが空き・チェックされていない・通るマスが取られない
      if (p.t === 'K') {
        const home = side === 'w' ? 60 : 4;
        if (i === home && !attacked(home, other(side))) {
          if (rights[side + 'K'] && !board[home + 1] && !board[home + 2] &&
            !attacked(home + 1, other(side)) && !attacked(home + 2, other(side))) {
            add(i, home + 2, { castle: 'K' });
          }
          if (rights[side + 'Q'] && !board[home - 1] && !board[home - 2] && !board[home - 3] &&
            !attacked(home - 1, other(side)) && !attacked(home - 2, other(side))) {
            add(i, home - 2, { castle: 'Q' });
          }
        }
      }
      continue;
    }

    for (const [dr, dc] of SLIDES[p.t]) {
      let rr = r + dr;
      let cc = c + dc;
      while (inside(rr, cc)) {
        const to = rr * 8 + cc;
        if (board[to]) {
          if (board[to].c !== side) { add(i, to); }
          break;
        }
        add(i, to);
        rr += dr;
        cc += dc;
      }
    }
  }
  return list;
}

// 指す（もどすための情報を m にしまう）
function make(m) {
  const p = board[m.from];
  m.piece = p;
  m.captured = board[m.to];
  m.oldEp = ep;
  m.oldRights = Object.assign({}, rights);

  if (m.enPassant) {
    const capSq = m.to + (p.c === 'w' ? 8 : -8);
    m.captured = board[capSq];
    m.capSq = capSq;
    board[capSq] = null;
  }
  board[m.to] = m.promo ? { t: m.promo, c: p.c } : p;
  board[m.from] = null;

  if (m.castle) {
    const rookFrom = m.castle === 'K' ? m.from + 3 : m.from - 4;
    const rookTo = m.castle === 'K' ? m.from + 1 : m.from - 1;
    board[rookTo] = board[rookFrom];
    board[rookFrom] = null;
  }

  ep = m.double ? (m.from + m.to) / 2 : -1;

  // キャスリングの権利：キングやルークが動いたら（取られたら）なくなる
  if (p.t === 'K') {
    rights[p.c + 'K'] = false;
    rights[p.c + 'Q'] = false;
  }
  [[63, 'wK'], [56, 'wQ'], [7, 'bK'], [0, 'bQ']].forEach(function (x) {
    if (m.from === x[0] || m.to === x[0]) { rights[x[1]] = false; }
  });
  turn = other(turn);
}

function unmake(m) {
  turn = other(turn);
  board[m.from] = m.piece;
  board[m.to] = m.enPassant ? null : m.captured;
  if (m.enPassant) { board[m.capSq] = m.captured; }
  if (m.castle) {
    const rookFrom = m.castle === 'K' ? m.from + 3 : m.from - 4;
    const rookTo = m.castle === 'K' ? m.from + 1 : m.from - 1;
    board[rookFrom] = board[rookTo];
    board[rookTo] = null;
  }
  ep = m.oldEp;
  rights = m.oldRights;
}

// 本当に指せる手（指したあと、自分のキングが取られない手）
function legalMoves(side) {
  const saved = turn;
  turn = side;
  const result = [];
  for (const m of pseudoMoves(side)) {
    make(m);
    if (!attacked(kingOf(side), other(side))) { result.push(m); }
    unmake(m);
  }
  turn = saved;
  return result;
}

// 駒が足りなくて、どちらもチェックメイトできない（キングだけ・キング + ビショップかナイト1つ）
function notEnough() {
  const rest = board.filter(function (p) { return p && p.t !== 'K'; });
  return rest.length === 0 || (rest.length === 1 && (rest[0].t === 'B' || rest[0].t === 'N'));
}

// ---------- 猫の考え方 ----------
// 位置の点：まん中に近いほど高い（ナイト・ビショップ）、ポーンは前に進むほど高い
function placeBonus(p, i) {
  const r = rowOf(i);
  const c = colOf(i);
  const center = 7 - (Math.abs(3.5 - r) + Math.abs(3.5 - c));   // 0〜6
  if (p.t === 'N') { return center * 6; }
  if (p.t === 'B') { return center * 3; }
  if (p.t === 'Q') { return center * 1; }
  if (p.t === 'P') {
    const advance = p.c === 'w' ? 6 - r : r - 1;
    return advance * 8 + (c >= 2 && c <= 5 ? advance * 3 : 0);
  }
  if (p.t === 'K') {
    return (p.c === 'w' ? r : 7 - r) * 4;   // キングは、はじめは奥にいる方が安全
  }
  return 0;
}

// side から見た点数
function evaluate(side) {
  let score = 0;
  for (let i = 0; i < 64; i++) {
    const p = board[i];
    if (!p) { continue; }
    const v = VALUE[p.t] + placeBonus(p, i);
    score += p.c === side ? v : -v;
  }
  return score;
}

// 先に調べる手の順番：取る手（高い駒を安い駒で取る手）を先に
function order(moves) {
  return moves.sort(function (a, b) {
    const va = (a.captured ? VALUE[a.captured.t] * 10 - VALUE[board[a.from].t] : 0) + (a.promo === 'Q' ? 8000 : 0);
    const vb = (b.captured ? VALUE[b.captured.t] * 10 - VALUE[board[b.from].t] : 0) + (b.promo === 'Q' ? 8000 : 0);
    return vb - va;
  });
}

// ネガマックス法（自分から見た点数を返す。相手の点数は −にする）+ アルファベータ法
function search(side, d, alpha, beta, ply) {
  const moves = legalMoves(side);
  if (moves.length === 0) {
    return inCheck(side) ? -100000 + ply : 0;   // チェックメイト ／ ステイルメイト
  }
  if (d === 0) { return evaluate(side); }
  moves.forEach(function (m) { m.captured = board[m.to]; });
  for (const m of order(moves)) {
    make(m);
    const v = -search(other(side), d - 1, -beta, -alpha, ply + 1);
    unmake(m);
    if (v > alpha) { alpha = v; }
    if (alpha >= beta) { break; }
  }
  return alpha;
}

function catMove() {
  const moves = legalMoves(turn).filter(function (m) { return !m.promo || m.promo === 'Q'; });
  moves.forEach(function (m) { m.captured = board[m.to]; });
  let best = -Infinity;
  let choice = moves[0];
  for (const m of order(moves)) {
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

function pieceSpan(p) {
  const span = document.createElement('span');
  span.className = 'ch_piece is_' + p.c;
  span.textContent = GLYPH[p.t];
  return span;
}

function draw() {
  const targetSet = targets.map(function (m) { return m.to; });
  const checkSq = inCheck(turn) ? kingOf(turn) : -1;   // チェックされているキングのマス
  cells.forEach(function (cell, i) {
    const p = board[i];
    cell.textContent = '';
    if (p) { cell.appendChild(pieceSpan(p)); }
    // 盤のはしに、列（a〜h）と行（1〜8）の名前
    if (rowOf(i) === 7) {
      const s = document.createElement('small');
      s.className = 'ch_file';
      s.textContent = 'abcdefgh'[colOf(i)];
      cell.appendChild(s);
    }
    if (colOf(i) === 0) {
      const s = document.createElement('small');
      s.className = 'ch_rank';
      s.textContent = 8 - rowOf(i);
      cell.appendChild(s);
    }
    cell.classList.toggle('is_selected', i === selected);
    cell.classList.toggle('is_target', targetSet.includes(i));
    cell.classList.toggle('has_piece', !!p);
    cell.classList.toggle('is_last', !!last && (i === last.from || i === last.to));
    cell.classList.toggle('is_check', i === checkSq);
    cell.setAttribute('aria-label', squareName(i) + (p ? '：' + colorName(p.c) + 'の' + NAME[p.t] : ''));
  });

  // 取った駒と、駒の点数の差
  ['w', 'b'].forEach(function (c) {
    const box = takenBoxes[c];
    box.textContent = '';
    taken[c].slice().sort(function (a, b) { return VALUE[b.t] - VALUE[a.t]; }).forEach(function (p) {
      box.appendChild(pieceSpan(p));
    });
    const mine = taken[c].reduce(function (s, p) { return s + VALUE[p.t]; }, 0);
    const theirs = taken[other(c)].reduce(function (s, p) { return s + VALUE[p.t]; }, 0);
    if (mine > theirs) {
      const plus = document.createElement('small');
      plus.textContent = '+' + Math.round((mine - theirs) / 100);
      box.appendChild(plus);
    }
  });

  tags.w.classList.toggle('is_now', turn === 'w' && !over);
  tags.b.classList.toggle('is_now', turn === 'b' && !over);
  undoButton.disabled = history.length === 0 || busy;
}

function humanTurn() {
  return !over && !busy && pendingPromo === null && (vs === 'two' || turn === 'w');
}

function clickCell(i) {
  if (!humanTurn()) { return; }
  const p = board[i];
  const options = targets.filter(function (m) { return m.to === i; });

  if (selected >= 0 && options.length > 0) {
    if (options.length > 1) {
      // 昇格：何になるかえらんでもらう
      pendingPromo = options;
      promoteButtons.forEach(function (b) {
        b.textContent = GLYPH[b.dataset.t];
        b.className = 'ch_pro is_' + turn;
      });
      promoteBox.hidden = false;
      message.textContent = 'ポーンを何にしますか？';
      return;
    }
    play(options[0]);
    return;
  }

  if (p && p.c === turn && i !== selected) {
    selected = i;
    targets = legalMoves(turn).filter(function (m) { return m.from === i; });
    if (targets.length === 0) { message.textContent = 'その駒は動かせません'; }
  } else {
    selected = -1;
    targets = [];
  }
  draw();
}

promoteButtons.forEach(function (button) {
  button.addEventListener('click', function () {
    const m = pendingPromo.find(function (x) { return x.promo === button.dataset.t; });
    pendingPromo = null;
    promoteBox.hidden = true;
    play(m);
  });
});

// 待った用に、今のようすをまるごと写しておく
function snapshot() {
  return {
    board: board.slice(), turn: turn, rights: Object.assign({}, rights), ep: ep,
    taken: { w: taken.w.slice(), b: taken.b.slice() }, last: last, over: over
  };
}

function restore(s) {
  board = s.board;
  turn = s.turn;
  rights = s.rights;
  ep = s.ep;
  taken = s.taken;
  last = s.last;
  over = s.over;
}

function play(m) {
  history.push(snapshot());
  const mover = turn;
  const target = m.enPassant ? board[m.to + (mover === 'w' ? 8 : -8)] : board[m.to];
  make(m);
  if (target) { taken[mover].push(target); }
  last = { from: m.from, to: m.to };
  selected = -1;
  targets = [];
  afterMove();
}

function afterMove() {
  const moves = legalMoves(turn);
  if (moves.length === 0) {
    over = true;
    if (inCheck(turn)) {
      message.textContent = 'チェックメイト！ ' + nameOf(other(turn)) + 'の勝ち！';
    } else {
      message.textContent = 'ステイルメイト（動ける手がない）… ひきわけ！';
    }
    draw();
    return;
  }
  if (notEnough()) {
    over = true;
    message.textContent = 'どちらもチェックメイトできないので、ひきわけ！';
    draw();
    return;
  }
  const check = inCheck(turn) ? 'チェック！ ' : '';
  message.textContent = check + nameOf(turn) + 'の番です（' + colorName(turn) + '）';
  draw();

  if (vs === 'cat' && turn === 'b') {
    busy = true;
    message.textContent = check + '猫が考えています…';
    draw();
    const thisRound = round;
    setTimeout(function () {
      if (thisRound !== round) { return; }
      const m = catMove();
      busy = false;
      play(m);
    }, 350);
  }
}

// 待った：猫と遊んでいるときは、あなたの番になるまでもどす（ふつうは2手）
undoButton.addEventListener('click', function () {
  if (busy || history.length === 0) { return; }
  restore(history.pop());
  while (vs === 'cat' && turn === 'b' && history.length > 0) {
    restore(history.pop());
  }
  selected = -1;
  targets = [];
  pendingPromo = null;
  promoteBox.hidden = true;
  over = false;
  message.textContent = '1手もどしました。' + nameOf(turn) + 'の番です（' + colorName(turn) + '）';
  draw();
  if (vs === 'cat' && turn === 'b') { afterMove(); }   // 最初の手だけ猫だったとき
});

function start() {
  round++;
  board = Array(64).fill(null);
  const back = ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R'];
  for (let c = 0; c < 8; c++) {
    board[c] = { t: back[c], c: 'b' };
    board[8 + c] = { t: 'P', c: 'b' };
    board[48 + c] = { t: 'P', c: 'w' };
    board[56 + c] = { t: back[c], c: 'w' };
  }
  turn = 'w';
  rights = { wK: true, wQ: true, bK: true, bQ: true };
  ep = -1;
  taken = { w: [], b: [] };
  history = [];
  last = null;
  selected = -1;
  targets = [];
  pendingPromo = null;
  promoteBox.hidden = true;
  over = false;
  busy = false;
  document.getElementById('ch_name1').textContent = nameOf('w');
  document.getElementById('ch_name2').textContent = nameOf('b');
  message.textContent = nameOf('w') + 'の番です（白）';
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
