// =========================================================
// タイマー
//  「終わる時刻」を覚えておき、今の時刻との差で残り時間を出す。
//  （1秒ごとに -1 するやり方だと、少しずつずれてしまうため）
// =========================================================

const timerBox = document.querySelector('.timer');
const timeText = document.getElementById('timer_time');
const stateText = document.getElementById('timer_state');
const bar = document.getElementById('timer_bar');
const minInput = document.getElementById('timer_min');
const secInput = document.getElementById('timer_sec');
const startButton = document.getElementById('timer_start');
const resetButton = document.getElementById('timer_reset');

// 輪の長さ（円周 = 2 × 3.14 × 半径）
const RING = 2 * Math.PI * 88;
bar.style.strokeDasharray = RING;

let totalMs = 180 * 1000;   // 決めた時間（ミリ秒）
let leftMs = totalMs;       // 残り時間（ミリ秒）
let endTime = 0;            // 終わる時刻
let timerId = null;         // setInterval の番号（動いていないときは null）

// 秒を「03:00」の形にする
function toText(ms) {
  const sec = Math.ceil(ms / 1000);
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
}

// 画面を書きかえる
function draw() {
  timeText.textContent = toText(leftMs);
  document.title = (timerId !== null ? toText(leftMs) + ' - ' : '') + 'タイマー | miffy の作成物';
  const rate = totalMs > 0 ? leftMs / totalMs : 0;   // 残りの割合（1 → 0）
  bar.style.strokeDashoffset = RING * (1 - rate);
}

// 入力欄の分・秒から、時間を決める
function setFromInputs() {
  const m = Math.min(Math.max(Number(minInput.value) || 0, 0), 99);
  const s = Math.min(Math.max(Number(secInput.value) || 0, 0), 59);
  minInput.value = m;
  secInput.value = s;
  totalMs = (m * 60 + s) * 1000;
  leftMs = totalMs;
  timerBox.classList.remove('is_done');
  stateText.textContent = 'とまっています';
  draw();
}

// ピピピッ という音を鳴らす（音のファイルは使わず、ブラウザで音を作る）
function beep() {
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (AudioContext === undefined) {
    return;
  }
  const ctx = new AudioContext();
  for (let i = 0; i < 3; i++) {
    const osc = ctx.createOscillator();   // 音のもと
    const gain = ctx.createGain();        // 音の大きさ
    osc.type = 'sine';
    osc.frequency.value = 880;            // ラの音（高め）
    osc.connect(gain);
    gain.connect(ctx.destination);
    const t = ctx.currentTime + i * 0.25;
    gain.gain.setValueAtTime(0.25, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    osc.start(t);
    osc.stop(t + 0.2);
  }
}

// 0.1秒ごとに、残り時間を計算しなおす
function tick() {
  leftMs = Math.max(endTime - Date.now(), 0);
  draw();
  if (leftMs === 0) {
    stop();
    timerBox.classList.add('is_done');
    stateText.textContent = '時間です！';
    startButton.textContent = 'スタート';
    beep();
  }
}

function start() {
  if (leftMs <= 0) {
    setFromInputs();
  }
  if (leftMs <= 0) {
    return;   // 0秒のときは始めない
  }
  endTime = Date.now() + leftMs;
  timerId = setInterval(tick, 100);
  timerBox.classList.add('is_running');
  timerBox.classList.remove('is_done');
  startButton.textContent = '一時停止';
  stateText.textContent = 'カウント中…';
}

function stop() {
  clearInterval(timerId);
  timerId = null;
  timerBox.classList.remove('is_running');
}

// スタート／一時停止ボタン
startButton.addEventListener('click', function () {
  if (timerId === null) {
    start();
  } else {
    stop();
    startButton.textContent = '再開';
    stateText.textContent = '一時停止中';
    draw();
  }
});

// リセットボタン
resetButton.addEventListener('click', function () {
  stop();
  startButton.textContent = 'スタート';
  setFromInputs();
});

// 分・秒を書きかえたとき
minInput.addEventListener('change', setFromInputs);
secInput.addEventListener('change', setFromInputs);

// よく使う時間のボタン
document.querySelectorAll('.timer_preset').forEach(function (button) {
  button.addEventListener('click', function () {
    const sec = Number(button.dataset.sec);
    minInput.value = Math.floor(sec / 60);
    secInput.value = sec % 60;
    setFromInputs();
  });
});

setFromInputs();
