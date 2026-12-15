// =========================================================
// ねこタッチ
//  1. スタートで30秒はかり始める
//  2. ランダムな穴から猫が顔を出す（時間がたつほど、早く・短くなる）
//  3. 顔を出している猫にタッチすると +1。猫はにっこりして、もどっていく
// =========================================================

const field = document.getElementById('wack_field');
const cats = document.querySelectorAll('.wack_cat');
const timeText = document.getElementById('wack_time');
const scoreText = document.getElementById('wack_score');
const bestText = document.getElementById('wack_best');
const message = document.getElementById('wack_msg');
const startButton = document.getElementById('wack_start');

const TIME = 30;
let best = 0;           // ベスト記録。ページを開いているあいだだけおぼえておく

let score = 0;
let left = TIME;
let playing = false;
let clock = null;       // 残り時間の setInterval
let nextTimer = null;   // 次の猫を出す setTimeout
let lastHole = -1;

function showBest() {
  bestText.textContent = best;
}

// 時間がたつほど、むずかしくする（0 → 1 に近づく）
function level() {
  return (TIME - left) / TIME;
}

// 猫を1匹出す
function popUp() {
  if (!playing) { return; }

  // 同じ穴が続かないように、えらびなおす
  let i = lastHole;
  while (i === lastHole) {
    i = Math.floor(Math.random() * cats.length);
  }
  lastHole = i;

  const cat = cats[i];
  const svg = cat.querySelector('.app_cat');
  svg.dataset.face = 'normal';
  cat.classList.remove('is_hit');
  cat.classList.add('is_up');
  cat.tabIndex = 0;

  // 出ている時間：はじめ 1秒 → さいご 0.55秒
  const stay = 1000 - level() * 450;
  setTimeout(function () {
    if (!cat.classList.contains('is_hit')) {
      cat.classList.remove('is_up');
      cat.tabIndex = -1;
    }
  }, stay);

  // 次の猫まで：はじめ 0.85秒 → さいご 0.4秒
  nextTimer = setTimeout(popUp, 850 - level() * 450);
}

cats.forEach(function (cat) {
  cat.addEventListener('pointerdown', function () { touch(cat); });
  // キーボード（Enter・スペース）でも遊べるように
  cat.addEventListener('keydown', function (event) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      touch(cat);
    }
  });
});

function touch(cat) {
  if (!playing || !cat.classList.contains('is_up') || cat.classList.contains('is_hit')) { return; }
  score++;
  scoreText.textContent = score;
  cat.classList.add('is_hit');
  cat.querySelector('.app_cat').dataset.face = 'happy';

  // 少しにっこりを見せてから、もどる
  setTimeout(function () {
    cat.classList.remove('is_up', 'is_hit');
    cat.tabIndex = -1;
  }, 300);
}

function end() {
  playing = false;
  clearInterval(clock);
  clearTimeout(nextTimer);
  field.classList.remove('is_playing');
  cats.forEach(function (cat) {
    cat.classList.remove('is_up', 'is_hit');
    cat.tabIndex = -1;
  });

  if (score > best) {
    best = score;
    message.textContent = 'ベスト記録！ ' + score + '匹の猫をにっこりさせました';
  } else {
    message.textContent = score + '匹の猫をにっこりさせました';
  }
  showBest();
  startButton.disabled = false;
  startButton.textContent = 'もう一回';
  if (vs === 'two') {
    message.textContent = twoPlayerEnd(score);
  }
}

function start() {
  score = 0;
  left = TIME;
  playing = true;
  scoreText.textContent = '0';
  timeText.textContent = left;
  message.textContent = (vs === 'two' ? (player + 1) + 'P：' : '') + '顔を出した猫にタッチ！';
  if (vs === 'two') {
    if (player === 0) { results = [null, null]; }   // 1Pから始めるときは、前の記録を消す
    drawPlayers();
  }
  startButton.disabled = true;
  field.classList.add('is_playing');

  clock = setInterval(function () {
    left--;
    timeText.textContent = left;
    if (left <= 0) { end(); }
  }, 1000);

  nextTimer = setTimeout(popUp, 500);
}


// ---------- ふたりで：1P → 2P の順に遊んで、くらべる ----------
let vs = 'solo';        // 'solo'（ひとりで）か 'two'（ふたりで）
let player = 0;         // 今遊んでいる人（0 = 1P、1 = 2P）
let results = [null, null];
const vsButtons = document.querySelectorAll('.app_vs_btn');
const playersBox = document.getElementById('wack_players');
const playerTags = [document.getElementById('wack_p1'), document.getElementById('wack_p2')];
const bestBox = document.getElementById('wack_best_box');

function drawPlayers() {
  playerTags.forEach(function (tag, i) {
    tag.querySelector('strong').textContent = results[i] === null ? '-' : results[i];
    tag.classList.toggle('is_now', i === player);
  });
}

// 1人分が終わったときに呼ぶ。ふたりの結果がそろったら、勝ち負けの文を返す
function twoPlayerEnd(value) {
  results[player] = value;
  let text = '';
  if (player === 0) {
    player = 1;
    text = '1Pは ' + value + '匹！ 次は2Pの番です';
    startButton.textContent = '2Pスタート';
  } else {
    if (results[0] === results[1]) {
      text = 'ひきわけ！（' + results[0] + '匹 ずつ）';
    } else {
      text = (results[0] > results[1] ? '1P' : '2P') + 'の勝ち！（' + results[0] + ' 対 ' + results[1] + '）';
    }
    player = 0;
    startButton.textContent = 'もう一回（1Pから）';
  }
  drawPlayers();
  return text;
}

vsButtons.forEach(function (button) {
  button.addEventListener('click', function () {
    if (playing) { return; }   // 遊んでいる最中は切りかえない
    vs = button.dataset.vs;
    vsButtons.forEach(function (b) { b.setAttribute('aria-pressed', String(b === button)); });
    const two = vs === 'two';
    playersBox.hidden = !two;
    bestBox.hidden = two;
    player = 0;
    results = [null, null];
    drawPlayers();
    startButton.textContent = two ? '1Pスタート' : 'スタート';
  });
});

startButton.addEventListener('click', start);

showBest();
