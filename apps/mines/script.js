// =========================================================
// マインスイーパー
//  ・最初にマスを開けたときに、地雷を置く（そのマスとまわりには置かない）
//  ・数字は、まわり8マスにある地雷の数
//  ・0 のマスを開けたら、つながっている 0 のマスもまとめて開ける
//  ふたりで：交代で1マスずつ開ける。地雷をふんだ方の負け
// =========================================================

const boardBox = document.getElementById('ms_board');
const leftText = document.getElementById('ms_left');
const timeText = document.getElementById('ms_time');
const timeBox = document.getElementById('ms_time_box');
const message = document.getElementById('ms_msg');
const cat = document.getElementById('ms_cat');
const flagButton = document.getElementById('ms_flag');
const resetButton = document.getElementById('ms_reset');
const levelButtons = document.querySelectorAll('.ms_level');
const vsButtons = document.querySelectorAll('.app_vs_btn');
const playersBox = document.getElementById('ms_players');
const playerTags = [document.getElementById('ms_p1'), document.getElementById('ms_p2')];

const LEVELS = {
  easy: { n: 9, mines: 10 },
  normal: { n: 12, mines: 24 }
};

let level = 'easy';
let n = 9;
let mineCount = 10;
let mines = [];       // true なら地雷
let open = [];        // true なら開いている
let flags = [];       // true なら旗
let placed = false;   // もう地雷を置いたか
let over = false;
let flagMode = false;
let seconds = 0;
let timer = null;
let vs = 'solo';
let player = 0;       // ふたりのとき：今の番（0 = 1P、1 = 2P）
let cells = [];

const MINE = '<svg viewBox="-10 -10 20 20" width="70%" height="70%" aria-hidden="true"><circle r="5.5" fill="currentColor"></circle><path d="M0 -9 V9 M-9 0 H9 M-6 -6 L6 6 M6 -6 L-6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"></path></svg>';
const FLAG = '<svg viewBox="0 0 20 20" width="62%" height="62%" aria-hidden="true"><path d="M5 18 V2" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"></path><path d="M6 2 L16 6 L6 10 Z" fill="currentColor"></path></svg>';

// まわり8マスの番号
function around(i) {
  const r = Math.floor(i / n);
  const c = i % n;
  const list = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) { continue; }
      const rr = r + dr;
      const cc = c + dc;
      if (rr >= 0 && rr < n && cc >= 0 && cc < n) { list.push(rr * n + cc); }
    }
  }
  return list;
}

function countAround(i) {
  return around(i).filter(function (k) { return mines[k]; }).length;
}

// 地雷を置く（first のマスとそのまわりには置かない）
function placeMines(first) {
  const safe = around(first).concat([first]);
  let put = 0;
  while (put < mineCount) {
    const i = Math.floor(Math.random() * n * n);
    if (mines[i] || safe.includes(i)) { continue; }
    mines[i] = true;
    put++;
  }
  placed = true;
  if (vs === 'solo') {
    timer = setInterval(function () {
      seconds++;
      timeText.textContent = seconds;
    }, 1000);
  }
}

// 開ける。0 のマスなら、まわりもどんどん開ける（stack を使ったくり返し）
function openFrom(start) {
  const stack = [start];
  while (stack.length > 0) {
    const i = stack.pop();
    if (open[i] || flags[i]) { continue; }
    open[i] = true;
    if (countAround(i) === 0) {
      around(i).forEach(function (k) {
        if (!open[k]) { stack.push(k); }
      });
    }
  }
}

function draw() {
  cells.forEach(function (cell, i) {
    cell.className = 'ms_cell';
    cell.removeAttribute('data-n');
    cell.innerHTML = '';
    if (open[i]) {
      cell.classList.add('is_open');
      if (mines[i]) {
        cell.classList.add('is_mine');
        cell.innerHTML = MINE;
      } else {
        const k = countAround(i);
        if (k > 0) {
          cell.textContent = k;
          cell.dataset.n = k;
        }
      }
    } else if (flags[i]) {
      cell.innerHTML = FLAG;
    }
    cell.setAttribute('aria-label', (Math.floor(i / n) + 1) + '行' + (i % n + 1) + '列' +
      (open[i] ? (mines[i] ? '：地雷' : '：' + countAround(i)) : flags[i] ? '：旗' : ''));
  });
  const flagCount = flags.filter(Boolean).length;
  leftText.textContent = mineCount - flagCount;
  playerTags.forEach(function (tag, i) { tag.classList.toggle('is_now', i === player && !over); });
}

function lose(at) {
  over = true;
  clearInterval(timer);
  // 地雷を全部見せる
  mines.forEach(function (m, i) { if (m) { open[i] = true; } });
  draw();
  cells[at].classList.add('is_boom');
  cat.dataset.face = 'sad';
  message.textContent = vs === 'two'
    ? (player + 1) + 'Pが地雷をふみました… ' + (2 - player) + 'Pの勝ち！'
    : '地雷をふんでしまった…！ もう一回やってみよう';
}

function checkWin() {
  const safeOpened = open.filter(function (o, i) { return o && !mines[i]; }).length;
  if (safeOpened === n * n - mineCount) {
    over = true;
    clearInterval(timer);
    // のこりの地雷に旗を立てる
    mines.forEach(function (m, i) { if (m) { flags[i] = true; } });
    draw();
    cat.dataset.face = 'happy';
    message.textContent = vs === 'two'
      ? '全部開いた！ ひきわけ！'
      : 'クリア！ ' + seconds + '秒でした';
    return true;
  }
  return false;
}

function clickCell(i, wantFlag) {
  if (over || open[i]) { return; }

  // 旗を立てる・とる（番は交代しない）
  if (wantFlag) {
    flags[i] = !flags[i];
    draw();
    return;
  }
  if (flags[i]) { return; }

  if (!placed) { placeMines(i); }
  if (mines[i]) {
    open[i] = true;
    lose(i);
    return;
  }
  openFrom(i);
  if (checkWin()) { return; }
  if (vs === 'two') {
    player = 1 - player;
    message.textContent = (player + 1) + 'Pの番です。1マス開けてね';
  }
  draw();
}

function start() {
  n = LEVELS[level].n;
  mineCount = LEVELS[level].mines;
  mines = Array(n * n).fill(false);
  open = Array(n * n).fill(false);
  flags = Array(n * n).fill(false);
  placed = false;
  over = false;
  player = 0;
  seconds = 0;
  clearInterval(timer);
  timeText.textContent = '0';
  cat.dataset.face = 'normal';
  message.textContent = vs === 'two'
    ? '1Pから、交代で1マスずつ開けよう。地雷をふんだら負け！'
    : 'マスを押して開けよう。右クリック（スマホは旗モード）で旗を立てられます';

  boardBox.style.setProperty('--n', n);
  boardBox.textContent = '';
  cells = [];
  for (let i = 0; i < n * n; i++) {
    const cell = document.createElement('button');
    cell.type = 'button';
    cell.addEventListener('click', function () { clickCell(i, flagMode); });
    // 右クリックで旗
    cell.addEventListener('contextmenu', function (event) {
      event.preventDefault();
      clickCell(i, true);
    });
    boardBox.appendChild(cell);
    cells.push(cell);
  }
  draw();
}

flagButton.addEventListener('click', function () {
  flagMode = !flagMode;
  flagButton.setAttribute('aria-pressed', String(flagMode));
  flagButton.textContent = flagMode ? '旗モード中' : '旗モード';
});

levelButtons.forEach(function (button) {
  button.addEventListener('click', function () {
    level = button.dataset.level;
    levelButtons.forEach(function (b) { b.setAttribute('aria-pressed', String(b === button)); });
    start();
  });
});

vsButtons.forEach(function (button) {
  button.addEventListener('click', function () {
    vs = button.dataset.vs;
    vsButtons.forEach(function (b) { b.setAttribute('aria-pressed', String(b === button)); });
    playersBox.hidden = vs !== 'two';
    timeBox.hidden = vs === 'two';
    start();
  });
});

resetButton.addEventListener('click', start);

start();
