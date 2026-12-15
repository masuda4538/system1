// =========================================================
// メトロノーム
//  setTimeout だけで音を鳴らすと、少しずつずれてしまう。
//  そこで Web Audio API の「時刻を予約して鳴らす」しくみを使う：
//   ・25ミリ秒ごとに見回って、0.1秒先までの音を予約しておく
//   ・ふりこと点は、予約した音の時刻になったら動かす
// =========================================================

const bpmText = document.getElementById('mt_bpm');
const nameText = document.getElementById('mt_name');
const range = document.getElementById('mt_range');
const minusButton = document.getElementById('mt_minus');
const plusButton = document.getElementById('mt_plus');
const beatsBox = document.getElementById('mt_beats');
const meterButtons = document.querySelectorAll('.mt_meter');
const tapButton = document.getElementById('mt_tap');
const startButton = document.getElementById('mt_start');
const arm = document.getElementById('mt_arm');

const LOOKAHEAD = 0.1;   // 何秒先まで予約するか
const MIN = 40;
const MAX = 208;

// テンポの名前（だいたいのめやす）
const NAMES = [
  [60, 'ラルゴ（とてもゆっくり）'], [76, 'アダージョ（ゆっくり）'], [108, 'アンダンテ（歩くように）'],
  [120, 'モデラート（ふつうの速さ）'], [168, 'アレグロ（速く）'], [Infinity, 'プレスト（とても速く）']
];

let bpm = 120;
let beats = 4;
let audio = null;       // AudioContext（最初にスタートを押したときに作る）
let playing = false;
let nextTime = 0;       // 次の音を鳴らす時刻
let beatNo = 0;         // 次は何拍目か
let timer = null;
let queue = [];         // 予約した音 { time, beat }
let swing = 1;          // ふりこの向き（1 と -1 を交代）
let taps = [];

function setBpm(n) {
  bpm = Math.min(MAX, Math.max(MIN, Math.round(n)));
  bpmText.textContent = bpm;
  range.value = bpm;
  nameText.textContent = NAMES.find(function (x) { return bpm < x[0]; })[1];
}

function drawDots() {
  beatsBox.textContent = '';
  for (let i = 0; i < beats; i++) {
    const dot = document.createElement('span');
    dot.className = 'mt_dot' + (i === 0 ? ' is_first' : '');
    beatsBox.appendChild(dot);
  }
}

// 「ピッ」を1回予約する（1拍目は高い音）
function click(time, first) {
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.frequency.value = first ? 1500 : 1000;
  gain.gain.setValueAtTime(0.0001, time);
  gain.gain.exponentialRampToValueAtTime(0.5, time + 0.002);
  gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.06);
  osc.connect(gain);
  gain.connect(audio.destination);
  osc.start(time);
  osc.stop(time + 0.07);
}

// 見回り：0.1秒先までの音を予約する
function schedule() {
  while (nextTime < audio.currentTime + LOOKAHEAD) {
    click(nextTime, beatNo === 0);
    queue.push({ time: nextTime, beat: beatNo });
    nextTime += 60 / bpm;
    beatNo = (beatNo + 1) % beats;
  }
}

// 画面：予約した音の時刻がきたら、点とふりこを動かす
function drawLoop() {
  if (!playing) { return; }
  while (queue.length > 0 && queue[0].time <= audio.currentTime) {
    const now = queue.shift();
    beatsBox.querySelectorAll('.mt_dot').forEach(function (dot, i) {
      dot.classList.toggle('is_now', i === now.beat);
    });
    swing = -swing;
    arm.style.transitionDuration = (60 / bpm) + 's';
    arm.style.transform = 'rotate(' + (swing * 28) + 'deg)';
  }
  requestAnimationFrame(drawLoop);
}

function start() {
  if (!audio) { audio = new (window.AudioContext || window.webkitAudioContext)(); }
  audio.resume();
  playing = true;
  beatNo = 0;
  queue = [];
  nextTime = audio.currentTime + 0.05;
  schedule();
  timer = setInterval(schedule, 25);
  startButton.textContent = 'ストップ';
  requestAnimationFrame(drawLoop);
}

function stop() {
  playing = false;
  clearInterval(timer);
  queue = [];
  startButton.textContent = 'スタート';
  arm.style.transitionDuration = '0.3s';
  arm.style.transform = 'rotate(0deg)';
  beatsBox.querySelectorAll('.mt_dot').forEach(function (dot) { dot.classList.remove('is_now'); });
}

startButton.addEventListener('click', function () {
  if (playing) { stop(); } else { start(); }
});

range.addEventListener('input', function () { setBpm(Number(range.value)); });
minusButton.addEventListener('click', function () { setBpm(bpm - 1); });
plusButton.addEventListener('click', function () { setBpm(bpm + 1); });

meterButtons.forEach(function (button) {
  button.addEventListener('click', function () {
    beats = Number(button.dataset.beats);
    meterButtons.forEach(function (b) { b.setAttribute('aria-pressed', String(b === button)); });
    beatNo = 0;
    drawDots();
  });
});

// タップ：最後の4回の間かくの平均から BPM を出す（2秒あいたら、やりなおし）
tapButton.addEventListener('click', function () {
  const now = performance.now();
  if (taps.length > 0 && now - taps[taps.length - 1] > 2000) { taps = []; }
  taps.push(now);
  taps = taps.slice(-5);
  if (taps.length >= 2) {
    const gaps = [];
    for (let i = 1; i < taps.length; i++) { gaps.push(taps[i] - taps[i - 1]); }
    const average = gaps.reduce(function (a, b) { return a + b; }, 0) / gaps.length;
    setBpm(60000 / average);
  }
});

setBpm(120);
drawDots();
