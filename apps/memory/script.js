// =========================================================
// 神経衰弱
//  1. 8しゅるいの絵を2枚ずつ（16枚）用意して、シャッフルする
//  2. 1枚目・2枚目をめくる → 同じならそのまま、ちがえば少し見せて裏にもどす
//  3. 全部そろったらクリア。手数が少なければベスト記録にする（ページを閉じると消える）
//  ふたりで：そろえたらもう一回、はずれたら交代。そろえた組が多い方の勝ち
// =========================================================

const grid = document.getElementById('mm_grid');
const movesText = document.getElementById('mm_moves');
const timeText = document.getElementById('mm_time');
const bestText = document.getElementById('mm_best');
const message = document.getElementById('mm_msg');
const resetButton = document.getElementById('mm_reset');
const icons = document.getElementById('mm_icons');
const vsButtons = document.querySelectorAll('.app_vs_btn');
const statusBox = document.getElementById('mm_status');
const playersBox = document.getElementById('mm_players');
const playerTags = [document.getElementById('mm_p1'), document.getElementById('mm_p2')];

const KINDS = ['fish', 'paw', 'star', 'heart', 'moon', 'yarn', 'bell', 'cat'];
const NAMES = { fish: '魚', paw: '肉球', star: '星', heart: 'ハート', moon: '月', yarn: '毛糸玉', bell: '鈴', cat: '猫' };
let best = null;      // ベスト記録（いちばん少ない手数）。ページを開いているあいだだけおぼえておく

let opened = [];       // 今めくっているカード（2枚まで）
let moves = 0;         // 手数（2枚めくったら1手）
let pairs = 0;         // そろった組の数
let seconds = 0;
let timer = null;
let locked = false;    // ちがったカードを見せている間は、押せないようにする
let vs = 'solo';       // 'solo'（ひとりで）か 'two'（ふたりで）
let player = 0;        // ふたりのとき：今の番（0 = 1P、1 = 2P）
let got = [0, 0];      // ふたりのとき：それぞれがそろえた組の数

// フィッシャー–イェーツのシャッフル（うしろから順に、ランダムな場所と入れかえる）
function shuffle(list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = list[i];
    list[i] = list[j];
    list[j] = tmp;
  }
  return list;
}

function icon(kind) {
  return icons.content.querySelector('[data-icon="' + kind + '"]').cloneNode(true);
}

function showTime() {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  timeText.textContent = m + ':' + String(s).padStart(2, '0');
}

function showBest() {
  bestText.textContent = best === null ? '--' : best + '手';
}

// カードを1枚作る
function makeCard(kind) {
  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'mm_card';
  card.dataset.kind = kind;
  card.setAttribute('aria-label', 'うらがえしのカード');

  const inner = document.createElement('span');
  inner.className = 'mm_inner';

  const back = document.createElement('span');
  back.className = 'mm_side mm_back';
  back.appendChild(icon('paw'));

  const front = document.createElement('span');
  front.className = 'mm_side mm_front';
  front.appendChild(icon(kind));

  inner.appendChild(back);
  inner.appendChild(front);
  card.appendChild(inner);
  card.addEventListener('click', function () { flip(card); });
  return card;
}

function flip(card) {
  if (locked || card.classList.contains('is_open')) { return; }

  // 最初の1枚をめくったら、時間をはかり始める（ひとりのときだけ）
  if (timer === null && vs === 'solo') {
    timer = setInterval(function () {
      seconds++;
      showTime();
    }, 1000);
  }

  card.classList.add('is_open');
  card.setAttribute('aria-label', NAMES[card.dataset.kind] + 'のカード');
  opened.push(card);
  if (opened.length < 2) { return; }

  moves++;
  movesText.textContent = moves;
  const [a, b] = opened;
  opened = [];

  if (a.dataset.kind === b.dataset.kind) {
    // そろった！
    a.classList.add('is_done');
    b.classList.add('is_done');
    a.disabled = true;
    b.disabled = true;
    pairs++;
    if (vs === 'two') {
      got[player]++;
      drawPlayers();
      message.textContent = (player + 1) + 'Pが' + NAMES[a.dataset.kind] + 'をそろえた！ もう一回どうぞ';
    } else {
      message.textContent = NAMES[a.dataset.kind] + 'がそろった！';
    }
    if (pairs === KINDS.length) { clear(); }
  } else {
    // ちがった → 少し見せてから、裏にもどす
    locked = true;
    message.textContent = vs === 'two' ? 'ざんねん… ' + (2 - player) + 'Pに交代' : 'ざんねん…';
    setTimeout(function () {
      a.classList.remove('is_open');
      b.classList.remove('is_open');
      a.setAttribute('aria-label', 'うらがえしのカード');
      b.setAttribute('aria-label', 'うらがえしのカード');
      locked = false;
      if (vs === 'two') {
        player = 1 - player;   // 交代
        drawPlayers();
      }
    }, 800);
  }
}

function clear() {
  clearInterval(timer);
  if (vs === 'two') {
    if (got[0] === got[1]) {
      message.textContent = 'ひきわけ！（' + got[0] + '組ずつ）';
    } else {
      const win = got[0] > got[1] ? 1 : 2;
      message.textContent = win + 'Pの勝ち！（' + got[0] + '組 対 ' + got[1] + '組）';
    }
    return;
  }
  if (best === null || moves < best) {
    best = moves;
    message.textContent = 'クリア！ ' + moves + '手で、ベスト記録です！';
  } else {
    message.textContent = 'クリア！ ' + moves + '手でした';
  }
  showBest();
}

function start() {
  clearInterval(timer);
  timer = null;
  opened = [];
  moves = 0;
  pairs = 0;
  seconds = 0;
  locked = false;
  movesText.textContent = '0';
  showTime();
  showBest();
  player = 0;
  got = [0, 0];
  drawPlayers();
  message.textContent = vs === 'two' ? '1Pからめくってね' : '同じ絵のカードを2枚そろえよう';

  grid.textContent = '';
  shuffle(KINDS.concat(KINDS)).forEach(function (kind) {
    grid.appendChild(makeCard(kind));
  });
}

// ふたりのとき：組の数と、今の番を表示する
function drawPlayers() {
  playerTags.forEach(function (tag, i) {
    tag.querySelector('strong').textContent = got[i];
    tag.classList.toggle('is_now', i === player);
  });
}

// あそび方の切りかえ
vsButtons.forEach(function (button) {
  button.addEventListener('click', function () {
    vs = button.dataset.vs;
    vsButtons.forEach(function (b) { b.setAttribute('aria-pressed', String(b === button)); });
    statusBox.hidden = vs === 'two';
    playersBox.hidden = vs !== 'two';
    start();
  });
});

resetButton.addEventListener('click', start);

start();
