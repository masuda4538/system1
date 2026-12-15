// =========================================================
// 将棋（先手：あなた・1P ／ 後手：猫・2P）
//  board は 81マスの配列。マスの番号 = 行 × 9 + 列（左上が0）
//  駒は { t: しゅるい, o: 持ち主（0 = 先手、1 = 後手）, p: 成っているか }
//  しゅるい：K 玉、R 飛、B 角、G 金、S 銀、N 桂、L 香、P 歩
// =========================================================

const boardBox = document.getElementById('sg_board');
const handBoxes = [document.getElementById('sg_hand0'), document.getElementById('sg_hand1')];
const message = document.getElementById('sg_msg');
const undoButton = document.getElementById('sg_undo');
const resetButton = document.getElementById('sg_reset');
const promoteBox = document.getElementById('sg_promote');
const vsButtons = document.querySelectorAll('.app_vs_btn');
const tags = [document.getElementById('sg_p1'), document.getElementById('sg_p2')];

const N = 9;

// 駒の字（成った駒は別の字）
const CHARS = { K: '玉', R: '飛', B: '角', G: '金', S: '銀', N: '桂', L: '香', P: '歩' };
const PROMOTED = { R: '竜', B: '馬', S: '全', N: '圭', L: '杏', P: 'と' };
const HAND_ORDER = ['R', 'B', 'G', 'S', 'N', 'L', 'P'];

// ---------- 駒の動き（先手から見た [行, 列] の向き。上が -1） ----------
const ALL8 = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
const ORTH = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const DIAG = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const GOLD = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, 0]];

// step：1マスだけ動ける向き ／ slide：どこまでも進める向き
const MOVES = {
  K: { step: ALL8, slide: [] },
  G: { step: GOLD, slide: [] },
  S: { step: [[-1, -1], [-1, 0], [-1, 1], [1, -1], [1, 1]], slide: [] },
  N: { step: [[-2, -1], [-2, 1]], slide: [] },
  L: { step: [], slide: [[-1, 0]] },
  P: { step: [[-1, 0]], slide: [] },
  R: { step: [], slide: ORTH },
  B: { step: [], slide: DIAG },
  '+R': { step: DIAG, slide: ORTH },   // 竜：飛車 + ななめに1マス
  '+B': { step: ORTH, slide: DIAG },   // 馬：角 + たてよこに1マス
  '+S': { step: GOLD, slide: [] },     // 成った銀・桂・香・歩は、金と同じ動き
  '+N': { step: GOLD, slide: [] },
  '+L': { step: GOLD, slide: [] },
  '+P': { step: GOLD, slide: [] }
};

// 猫が使う、駒の点数
const VALUE = { K: 0, R: 1000, B: 850, G: 600, S: 520, N: 380, L: 330, P: 100 };
const PVALUE = { R: 1300, B: 1100, S: 600, N: 600, L: 600, P: 600 };

let board = [];
let hands = [];
let turn = 0;
let vs = 'cat';
let history = [];        // 指した手の記録（「待った」用）
let selected = null;     // えらんでいる駒 { from } か { drop }
let targets = [];        // えらんだ駒が動ける手
let pending = null;      // 「成りますか？」を聞いている間の手
let lastTo = -1;
let over = false;
let busy = false;
let round = 0;
const cells = [];

// ---------- 盤のマスを作る ----------
for (let i = 0; i < N * N; i++) {
  const cell = document.createElement('button');
  cell.type = 'button';
  cell.className = 'sg_cell';
  cell.addEventListener('click', function () { clickCell(i); });
  boardBox.appendChild(cell);
  cells.push(cell);
}

function rowOf(i) { return Math.floor(i / N); }
function colOf(i) { return i % N; }

// 敵陣（先手は上の3行、後手は下の3行）
function inZone(o, row) {
  return o === 0 ? row <= 2 : row >= 6;
}

// これ以上前に進めない場所か（歩・香は最後の行、桂は最後の2行）
function deadEnd(t, o, row) {
  const r = o === 0 ? row : 8 - row;   // 先手から見た行
  if (t === 'P' || t === 'L') { return r === 0; }
  if (t === 'N') { return r <= 1; }
  return false;
}

function defOf(piece) {
  return MOVES[piece.p ? '+' + piece.t : piece.t];
}

// ---------- 手を作る ----------
// 決まりを守っていそうな手（王手を放っておく手なども、まだ入っている）
function pseudoMoves(side) {
  const list = [];
  for (let i = 0; i < N * N; i++) {
    const piece = board[i];
    if (!piece || piece.o !== side) { continue; }
    const def = defOf(piece);
    const sign = side === 0 ? 1 : -1;   // 後手は向きが反対
    const r0 = rowOf(i);
    const c0 = colOf(i);

    const add = function (to) {
      const canPromote = !piece.p && piece.t !== 'K' && piece.t !== 'G' &&
        (inZone(side, r0) || inZone(side, rowOf(to)));
      if (deadEnd(piece.t, side, rowOf(to)) && !piece.p) {
        list.push({ from: i, to: to, promote: true });   // 成らないと動けなくなるので、かならず成る
      } else if (canPromote) {
        list.push({ from: i, to: to, promote: true });
        list.push({ from: i, to: to, promote: false });
      } else {
        list.push({ from: i, to: to, promote: false });
      }
    };

    def.step.forEach(function (d) {
      const r = r0 + d[0] * sign;
      const c = c0 + d[1] * sign;
      if (r < 0 || r >= N || c < 0 || c >= N) { return; }
      const to = r * N + c;
      if (board[to] && board[to].o === side) { return; }
      add(to);
    });
    def.slide.forEach(function (d) {
      let r = r0 + d[0] * sign;
      let c = c0 + d[1] * sign;
      while (r >= 0 && r < N && c >= 0 && c < N) {
        const to = r * N + c;
        if (board[to] && board[to].o === side) { break; }
        add(to);
        if (board[to]) { break; }   // 相手の駒を取ったら、そこで止まる
        r += d[0] * sign;
        c += d[1] * sign;
      }
    });
  }

  // 持ち駒を打つ手
  HAND_ORDER.forEach(function (t) {
    if (hands[side][t] === 0) { return; }
    // 二歩：自分の（成っていない）歩がある列には、歩を打てない
    const pawnCols = [];
    if (t === 'P') {
      for (let i = 0; i < N * N; i++) {
        const p = board[i];
        if (p && p.o === side && p.t === 'P' && !p.p) { pawnCols.push(colOf(i)); }
      }
    }
    for (let i = 0; i < N * N; i++) {
      if (board[i]) { continue; }
      if (deadEnd(t, side, rowOf(i))) { continue; }
      if (t === 'P' && pawnCols.includes(colOf(i))) { continue; }
      list.push({ drop: t, to: i });
    }
  });
  return list;
}

// sq のマスに、side の駒が利いているか（取れるか）
function attacked(sq, side) {
  const r1 = rowOf(sq);
  const c1 = colOf(sq);
  for (let i = 0; i < N * N; i++) {
    const piece = board[i];
    if (!piece || piece.o !== side) { continue; }
    const def = defOf(piece);
    const sign = side === 0 ? 1 : -1;
    const r0 = rowOf(i);
    const c0 = colOf(i);
    for (const d of def.step) {
      if (r0 + d[0] * sign === r1 && c0 + d[1] * sign === c1) { return true; }
    }
    for (const d of def.slide) {
      let r = r0 + d[0] * sign;
      let c = c0 + d[1] * sign;
      while (r >= 0 && r < N && c >= 0 && c < N) {
        if (r === r1 && c === c1) { return true; }
        if (board[r * N + c]) { break; }
        r += d[0] * sign;
        c += d[1] * sign;
      }
    }
  }
  return false;
}

function kingOf(side) {
  for (let i = 0; i < N * N; i++) {
    const p = board[i];
    if (p && p.t === 'K' && p.o === side) { return i; }
  }
  return -1;
}

function inCheck(side) {
  return attacked(kingOf(side), 1 - side);
}

// ---------- 手を指す・もどす ----------
function make(m) {
  const side = turn;
  if (m.drop) {
    board[m.to] = { t: m.drop, o: side, p: false };
    hands[side][m.drop]--;
  } else {
    m.piece = board[m.from];
    m.captured = board[m.to];
    if (m.captured && m.captured.t !== 'K') { hands[side][m.captured.t]++; }   // 取った駒は、成る前の駒として持ち駒に
    board[m.to] = { t: m.piece.t, o: side, p: m.piece.p || m.promote };
    board[m.from] = null;
  }
  turn = 1 - turn;
}

function unmake(m) {
  turn = 1 - turn;
  const side = turn;
  if (m.drop) {
    board[m.to] = null;
    hands[side][m.drop]++;
  } else {
    board[m.from] = m.piece;
    board[m.to] = m.captured;
    if (m.captured && m.captured.t !== 'K') { hands[side][m.captured.t]--; }
  }
}

// 本当に指せる手（指したあと、自分の王が取られない手）
function legalMoves(side, checkUchifuzume) {
  const saved = turn;
  turn = side;
  const result = [];
  for (const m of pseudoMoves(side)) {
    make(m);
    let ok = !attacked(kingOf(side), 1 - side);
    // 打ち歩詰め：歩を打って相手の王を詰ませるのは反則
    if (ok && checkUchifuzume !== false && m.drop === 'P' && inCheck(1 - side)) {
      if (legalMoves(1 - side, false).length === 0) { ok = false; }
    }
    unmake(m);
    if (ok) { result.push(m); }
  }
  turn = saved;
  return result;
}

// ---------- 猫の考え方（2手先まで読む） ----------
// 後手（猫）から見た点数
function evaluate() {
  let score = 0;
  for (let i = 0; i < N * N; i++) {
    const p = board[i];
    if (!p) { continue; }
    const v = p.p ? PVALUE[p.t] : VALUE[p.t];
    score += p.o === 1 ? v : -v;
  }
  HAND_ORDER.forEach(function (t) {
    score += (hands[1][t] - hands[0][t]) * VALUE[t] * 1.1;   // 持ち駒は、少し高めに
  });
  return score;
}

function catMove() {
  const moves = legalMoves(1);
  let best = -Infinity;
  let choices = [];
  for (const m of moves) {
    make(m);
    const replies = legalMoves(0);
    let worst;
    if (replies.length === 0) {
      worst = 100000;   // 相手が指せない＝詰み（猫の勝ち）
    } else {
      worst = Infinity;
      for (const r of replies) {
        make(r);
        let v = evaluate();
        // 王手をかけられたときは、逃げられるかも調べる（詰まされる手はさける）
        if (inCheck(1) && legalMoves(1, false).length === 0) { v = -100000; }
        unmake(r);
        if (v < worst) { worst = v; }
        if (worst <= best) { break; }   // これ以上調べても、この手はえらばれない
      }
    }
    unmake(m);
    worst += Math.random() * 20;   // 同じくらいの手から、少しランダムにえらぶ
    if (worst > best) {
      best = worst;
      choices = [m];
    }
  }
  return choices[0];
}

// ---------- 画面 ----------
function nameOf(side) {
  if (vs === 'two') { return side === 0 ? '1P' : '2P'; }
  return side === 0 ? 'あなた' : '猫';
}

function pieceChar(p) {
  if (p.t === 'K') { return p.o === 0 ? '玉' : '王'; }
  return p.p ? PROMOTED[p.t] : CHARS[p.t];
}

function draw() {
  const targetSet = targets.map(function (m) { return m.to; });
  cells.forEach(function (cell, i) {
    const p = board[i];
    cell.textContent = '';
    if (p) {
      const piece = document.createElement('span');
      piece.className = 'sg_piece' + (p.o === 1 ? ' is_gote' : '') + (p.p ? ' is_promoted' : '');
      piece.textContent = pieceChar(p);
      cell.appendChild(piece);
    }
    cell.classList.toggle('is_selected', selected !== null && selected.from === i);
    cell.classList.toggle('is_target', targetSet.includes(i));
    cell.classList.toggle('is_last', i === lastTo);
    const file = 9 - colOf(i);
    const rank = '一二三四五六七八九'[rowOf(i)];
    cell.setAttribute('aria-label', file + rank + (p ? '：' + (p.o === 0 ? '先手の' : '後手の') + pieceChar(p) : ''));
  });

  // 持ち駒
  [0, 1].forEach(function (side) {
    const box = handBoxes[side];
    box.textContent = '';
    HAND_ORDER.forEach(function (t) {
      const n = hands[side][t];
      if (n === 0) { return; }
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'sg_hand_piece';
      if (selected !== null && selected.drop === t && selected.side === side) { b.classList.add('is_selected'); }
      b.innerHTML = '<span class="sg_piece' + (side === 1 ? ' is_gote' : '') + '"></span>';
      b.querySelector('.sg_piece').textContent = CHARS[t];
      if (n > 1) {
        const count = document.createElement('small');
        count.textContent = n;
        b.appendChild(count);
      }
      b.setAttribute('aria-label', '持ち駒の' + CHARS[t] + ' ' + n + 'まい');
      b.addEventListener('click', function () { clickHand(side, t); });
      box.appendChild(b);
    });
    if (box.children.length === 0) {
      box.innerHTML = '<span class="sg_none">持ち駒なし</span>';
    }
  });

  tags[0].classList.toggle('is_now', turn === 0 && !over);
  tags[1].classList.toggle('is_now', turn === 1 && !over);
  undoButton.disabled = history.length === 0 || busy || over;
}

function isHumanTurn() {
  return !over && !busy && pending === null && (vs === 'two' || turn === 0);
}

function select(sel) {
  selected = sel;
  const all = legalMoves(turn);
  targets = all.filter(function (m) {
    return sel.drop ? m.drop === sel.drop : m.from === sel.from;
  });
  // 成る・成らないの2つがあるときは、マスは1つとして数える
  const seen = {};
  targets = targets.filter(function (m) {
    if (seen[m.to]) { return false; }
    seen[m.to] = true;
    return true;
  });
  if (targets.length === 0) {
    message.textContent = sel.drop ? 'その駒を打てる場所がありません' : 'その駒は動かせません';
  }
  draw();
}

function clearSelect() {
  selected = null;
  targets = [];
}

function clickCell(i) {
  if (!isHumanTurn()) { return; }
  const p = board[i];

  // 動けるマスを押した → 指す
  if (selected !== null && targets.some(function (m) { return m.to === i; })) {
    const options = legalMoves(turn).filter(function (m) {
      return m.to === i && (selected.drop ? m.drop === selected.drop : m.from === selected.from);
    });
    if (options.length === 2) {
      // 成るか成らないか、えらんでもらう
      pending = options;
      promoteBox.hidden = false;
      message.textContent = '成りますか？';
      return;
    }
    play(options[0]);
    return;
  }

  // 自分の駒を押した → えらぶ
  if (p && p.o === turn) {
    if (selected !== null && selected.from === i) {
      clearSelect();
      draw();
      return;
    }
    select({ from: i });
    return;
  }

  clearSelect();
  draw();
}

function clickHand(side, t) {
  if (!isHumanTurn() || side !== turn) { return; }
  if (selected !== null && selected.drop === t) {
    clearSelect();
    draw();
    return;
  }
  select({ drop: t, side: side });
}

function choosePromote(yes) {
  const options = pending;
  pending = null;
  promoteBox.hidden = true;
  play(options.find(function (m) { return m.promote === yes; }));
}

document.getElementById('sg_yes').addEventListener('click', function () { choosePromote(true); });
document.getElementById('sg_no').addEventListener('click', function () { choosePromote(false); });

// 手を指して、次の番へ
function play(m) {
  make(m);
  history.push(m);
  lastTo = m.to;
  clearSelect();
  afterMove();
}

function afterMove() {
  // 相手が1手も指せなければ、詰み
  if (legalMoves(turn).length === 0) {
    over = true;
    message.textContent = '詰み！ ' + nameOf(1 - turn) + 'の勝ち！';
    draw();
    return;
  }
  const check = inCheck(turn) ? '王手！ ' : '';
  message.textContent = check + nameOf(turn) + 'の番です';
  draw();

  if (vs === 'cat' && turn === 1) {
    busy = true;
    message.textContent = check + '猫が考えています…';
    draw();
    const thisRound = round;
    setTimeout(function () {
      if (thisRound !== round) { return; }
      const m = catMove();
      busy = false;
      play(m);
    }, 300);
  }
}

// 待った：猫と遊んでいるときは、猫の手とあなたの手の2手をもどす
undoButton.addEventListener('click', function () {
  if (busy || over || history.length === 0) { return; }
  const count = (vs === 'cat' && turn === 0) ? 2 : 1;
  for (let k = 0; k < count && history.length > 0; k++) {
    unmake(history.pop());
  }
  const last = history[history.length - 1];
  lastTo = last ? last.to : -1;
  clearSelect();
  pending = null;
  promoteBox.hidden = true;
  message.textContent = nameOf(turn) + 'の番です（1手もどしました）';
  draw();
});

// ---------- はじめから（駒をならべる） ----------
function start() {
  round++;
  board = Array(N * N).fill(null);
  hands = [{}, {}];
  HAND_ORDER.forEach(function (t) { hands[0][t] = 0; hands[1][t] = 0; });
  const back = ['L', 'N', 'S', 'G', 'K', 'G', 'S', 'N', 'L'];
  for (let c = 0; c < N; c++) {
    board[0 * N + c] = { t: back[c], o: 1, p: false };
    board[2 * N + c] = { t: 'P', o: 1, p: false };
    board[6 * N + c] = { t: 'P', o: 0, p: false };
    board[8 * N + c] = { t: back[c], o: 0, p: false };
  }
  board[1 * N + 1] = { t: 'R', o: 1, p: false };   // 後手の飛車（先手から見て左）
  board[1 * N + 7] = { t: 'B', o: 1, p: false };   // 後手の角
  board[7 * N + 1] = { t: 'B', o: 0, p: false };   // 先手の角
  board[7 * N + 7] = { t: 'R', o: 0, p: false };   // 先手の飛車
  turn = 0;
  history = [];
  lastTo = -1;
  over = false;
  busy = false;
  pending = null;
  promoteBox.hidden = true;
  clearSelect();
  document.getElementById('sg_name1').textContent = nameOf(0);
  document.getElementById('sg_name2').textContent = nameOf(1);
  message.textContent = nameOf(0) + 'の番です。動かす駒を押してください';
  draw();
}

vsButtons.forEach(function (button) {
  button.addEventListener('click', function () {
    vs = button.dataset.vs;
    vsButtons.forEach(function (b) { b.setAttribute('aria-pressed', String(b === button)); });
    start();
  });
});

resetButton.addEventListener('click', start);

start();
