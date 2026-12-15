// =========================================================
// スライドパズル
//  tiles は、マスの順番にタイルの番号を入れた配列（0 は空きマス）
//  そろった形：[1, 2, 3, 4, 5, 6, 7, 8, 0]
//  まぜるときは、そろった形から「空きマスのとなりと入れかえる」をくり返す
//  （こうすると、かならずとける問題になる）
// =========================================================

const boardBox = document.getElementById('sl_board');
const movesText = document.getElementById('sl_moves');
const timeText = document.getElementById('sl_time');
const message = document.getElementById('sl_msg');
const startButton = document.getElementById('sl_start');
const sizeButtons = document.querySelectorAll('.sl_size');
const sizesBox = document.getElementById('sl_sizes');

let size = 3;
let tiles = [];
let moves = 0;
let seconds = 0;
let timer = null;
let playing = false;
let puzzle = null;       // ふたりのとき：1Pと同じ問題を2Pにも出すため、おぼえておく
const buttons = {};      // 番号 → タイルのボタン

const battle = createTurnBattle({
  players: 'sl_players',
  unit: '手',
  lowerIsBetter: true,   // 手数が少ない方が勝ち
  isBusy: function () { return playing; },
  onChange: function () {
    puzzle = null;
    sizesBox.hidden = false;
    startButton.textContent = battle.startLabel();
    message.textContent = battle.isTwo() ? '同じ問題を交代でといて、手数が少ない方の勝ち！' : 'スタートを押すと、タイルがまざります';
  }
});

function solved() {
  const list = [];
  for (let i = 1; i < size * size; i++) { list.push(i); }
  list.push(0);
  return list;
}

function isSolved() {
  return tiles.every(function (v, i) { return v === (i === tiles.length - 1 ? 0 : i + 1); });
}

// 空きマスのとなりのマス
function neighbors(i) {
  const r = Math.floor(i / size);
  const c = i % size;
  const list = [];
  if (r > 0) { list.push(i - size); }
  if (r < size - 1) { list.push(i + size); }
  if (c > 0) { list.push(i - 1); }
  if (c < size - 1) { list.push(i + 1); }
  return list;
}

function shuffle() {
  tiles = solved();
  let empty = tiles.length - 1;
  let last = -1;
  const steps = size === 3 ? 120 : 300;
  for (let k = 0; k < steps; k++) {
    // 1つ前にいたマスには、もどらないようにする
    const options = neighbors(empty).filter(function (i) { return i !== last; });
    const next = options[Math.floor(Math.random() * options.length)];
    tiles[empty] = tiles[next];
    tiles[next] = 0;
    last = empty;
    empty = next;
  }
  if (isSolved()) { shuffle(); }   // たまたまそろっていたら、まぜなおす
}

// タイルを作る（大きさが変わったときだけ）
function build() {
  boardBox.textContent = '';
  boardBox.style.setProperty('--size', size);
  Object.keys(buttons).forEach(function (k) { delete buttons[k]; });
  for (let n = 1; n < size * size; n++) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'sl_tile';
    b.textContent = n;
    b.addEventListener('click', function () { slide(tiles.indexOf(n)); });
    boardBox.appendChild(b);
    buttons[n] = b;
  }
}

// タイルを、配列のとおりの場所に置く
function draw() {
  tiles.forEach(function (n, i) {
    if (n === 0) { return; }
    const b = buttons[n];
    b.style.setProperty('--x', i % size);
    b.style.setProperty('--y', Math.floor(i / size));
    b.classList.toggle('is_right', n === i + 1);
    b.disabled = !playing;
    b.setAttribute('aria-label', n + 'のタイル');
  });
  movesText.textContent = moves;
}

function showTime() {
  timeText.textContent = Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
}

// i のタイルを、となりの空きマスへすべらせる
function slide(i) {
  if (!playing) { return; }
  const empty = tiles.indexOf(0);
  if (!neighbors(empty).includes(i)) { return; }
  tiles[empty] = tiles[i];
  tiles[i] = 0;
  moves++;
  draw();
  if (isSolved()) { finish(); }
}

function finish() {
  playing = false;
  clearInterval(timer);
  draw();
  if (battle.isTwo()) {
    message.textContent = battle.end(moves);
    if (battle.player === 0) { puzzle = null; }   // ふたりとも終わったら、次は新しい問題
    sizesBox.hidden = battle.player === 1;        // 2Pの番の前は、大きさを変えられない（同じ問題にするため）
  } else {
    sizesBox.hidden = false;
    message.textContent = 'そろった！ ' + moves + '手・' + timeText.textContent + ' でした';
  }
  startButton.textContent = battle.startLabel('もう一回');
  startButton.disabled = false;
}

function start() {
  if (battle.isTwo() && battle.player === 1 && puzzle) {
    tiles = puzzle.slice();          // 2Pは、1Pと同じ問題
  } else {
    shuffle();
    puzzle = tiles.slice();
  }
  battle.begin();
  moves = 0;
  seconds = 0;
  showTime();
  playing = true;
  sizesBox.hidden = true;            // といている間は、大きさを変えられない
  startButton.disabled = true;
  message.textContent = battle.who() + '空きマスのとなりのタイルを押して、1から順にならべよう';
  draw();
  clearInterval(timer);
  timer = setInterval(function () {
    seconds++;
    showTime();
  }, 1000);
}

// 矢印キー：空きマスに向かってタイルが動く（→ なら、空きマスの左のタイルが右へ）
document.addEventListener('keydown', function (event) {
  if (!playing) { return; }
  const empty = tiles.indexOf(0);
  const r = Math.floor(empty / size);
  const c = empty % size;
  let from = -1;
  if (event.key === 'ArrowLeft' && c < size - 1) { from = empty + 1; }
  if (event.key === 'ArrowRight' && c > 0) { from = empty - 1; }
  if (event.key === 'ArrowUp' && r < size - 1) { from = empty + size; }
  if (event.key === 'ArrowDown' && r > 0) { from = empty - size; }
  if (from >= 0) {
    event.preventDefault();
    slide(from);
  }
});

sizeButtons.forEach(function (button) {
  button.addEventListener('click', function () {
    if (playing) { return; }
    size = Number(button.dataset.size);
    sizeButtons.forEach(function (b) { b.setAttribute('aria-pressed', String(b === button)); });
    puzzle = null;
    build();
    tiles = solved();
    draw();
  });
});

startButton.addEventListener('click', start);

build();
tiles = solved();
draw();
