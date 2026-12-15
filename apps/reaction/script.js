// =========================================================
// 反射神経テスト
//  ひとりで：押す → ランダムな時間（1.5〜4.5秒）待つ → 黒くなる → 押すまでの時間をはかる
//            5回の平均と、いちばん速い記録を出す
//  ふたりで：左が1P（A キー）、右が2P（L キー）。黒くなったら、先に押した方が勝ち
//            黒くなる前に押したら、フライングで相手の勝ち。先に3勝した方の勝ち
// =========================================================

const sides = [document.getElementById('rx_side1'), document.getElementById('rx_side2')];
const bigs = [document.getElementById('rx_big1'), document.getElementById('rx_big2')];
const smalls = [document.getElementById('rx_small1'), document.getElementById('rx_small2')];
const soloStatus = document.getElementById('rx_solo_status');
const twoStatus = document.getElementById('rx_two_status');
const roundText = document.getElementById('rx_round');
const avgText = document.getElementById('rx_avg');
const bestText = document.getElementById('rx_best');
const winTexts = [document.getElementById('rx_win1'), document.getElementById('rx_win2')];
const log = document.getElementById('rx_log');
const vsButtons = document.querySelectorAll('.app_vs_btn');

const ROUNDS = 5;
const WIN_COUNT = 3;

let vs = 'solo';
let state = 'idle';     // idle（待ち）／ wait（黒くなるのを待っている）／ go（黒い）／ done（終わった）
let goAt = 0;           // 黒くなった時刻
let waitTimer = null;
let times = [];         // ひとりの記録（ミリ秒）
let wins = [0, 0];      // ふたりの勝ち数

function setSides(cls) {
  sides.forEach(function (s) {
    s.classList.remove('is_wait', 'is_go', 'is_win');
    if (cls) { s.classList.add(cls); }
  });
}

function say(i, big, small) {
  bigs[i].textContent = big;
  smalls[i].textContent = small;
}

function addLog(text) {
  const li = document.createElement('li');
  li.textContent = text;
  log.appendChild(li);
}

// 待ち始める（ランダムな時間のあと、黒くする）
function startWait() {
  state = 'wait';
  setSides('is_wait');
  if (vs === 'solo') {
    say(0, 'まだ…', '黒くなったら押す！');
  } else {
    say(0, 'まだ…', '1P：A キー / ここ');
    say(1, 'まだ…', '2P：L キー / ここ');
  }
  const ms = 1500 + Math.random() * 3000;
  waitTimer = setTimeout(function () {
    state = 'go';
    goAt = performance.now();
    setSides('is_go');
    say(0, '今！', vs === 'solo' ? '押して！' : '1P');
    if (vs === 'two') { say(1, '今！', '2P'); }
  }, ms);
}

// ---------- ひとりで ----------
function soloPress() {
  if (state === 'idle' || state === 'done') {
    if (state === 'done') { reset(); }
    startWait();
    return;
  }
  if (state === 'wait') {
    // フライング：この回は数えないで、やりなおし
    clearTimeout(waitTimer);
    state = 'idle';
    setSides('');
    say(0, 'フライング！', 'もう一度押して、やりなおし');
    return;
  }
  if (state === 'go') {
    const ms = Math.round(performance.now() - goAt);
    times.push(ms);
    addLog(times.length + '回目 ' + ms + 'ms');
    roundText.textContent = times.length;
    const avg = Math.round(times.reduce(function (a, b) { return a + b; }, 0) / times.length);
    avgText.textContent = avg + 'ms';
    bestText.textContent = Math.min.apply(null, times) + 'ms';
    setSides('');
    if (times.length >= ROUNDS) {
      state = 'done';
      say(0, '平均 ' + avg + 'ms', rank(avg) + '（押すと、もう一回）');
    } else {
      state = 'idle';
      say(0, ms + 'ms', '押すと、次の回へ');
    }
  }
}

// 平均のめやす
function rank(ms) {
  if (ms < 220) { return 'すごく速い！'; }
  if (ms < 280) { return '速い！'; }
  if (ms < 350) { return 'ふつう'; }
  return 'もう少し！';
}

// ---------- ふたりで ----------
function twoPress(p) {
  if (state === 'idle' || state === 'done') {
    if (state === 'done') { reset(); }
    startWait();
    return;
  }
  const other = 1 - p;
  if (state === 'wait') {
    clearTimeout(waitTimer);
    roundEnd(other, (p + 1) + 'Pがフライング！');
    return;
  }
  if (state === 'go') {
    const ms = Math.round(performance.now() - goAt);
    roundEnd(p, (p + 1) + 'Pが速い！（' + ms + 'ms）');
  }
}

function roundEnd(winner, text) {
  wins[winner]++;
  winTexts[0].textContent = wins[0];
  winTexts[1].textContent = wins[1];
  addLog(text);
  setSides('');
  sides[winner].classList.add('is_win');
  if (wins[winner] >= WIN_COUNT) {
    state = 'done';
    say(winner, (winner + 1) + 'Pの勝ち！', 'おめでとう！（押すと、もう一回）');
    say(1 - winner, 'ざんねん…', '押すと、もう一回');
  } else {
    state = 'idle';
    say(winner, '○ 1勝', 'どちらかを押すと、次の回へ');
    say(1 - winner, '×', text);
  }
}

// ---------- 共通 ----------
function reset() {
  clearTimeout(waitTimer);
  state = 'idle';
  times = [];
  wins = [0, 0];
  log.textContent = '';
  roundText.textContent = '0';
  avgText.textContent = '-';
  bestText.textContent = '-';
  winTexts[0].textContent = '0';
  winTexts[1].textContent = '0';
  setSides('');
  if (vs === 'solo') {
    say(0, '押してスタート', '画面が黒くなったら、すぐに押そう');
  } else {
    say(0, '1P', 'A キー / ここをタッチ');
    say(1, '2P', 'L キー / ここをタッチ');
  }
}

// 押したとき（pointerdown の方が click より速く反応する）
sides.forEach(function (side, i) {
  side.addEventListener('pointerdown', function (event) {
    event.preventDefault();
    if (vs === 'solo') { soloPress(); } else { twoPress(i); }
  });
  // キーボードで Enter・スペースを押したとき
  side.addEventListener('keydown', function (event) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (vs === 'solo') { soloPress(); } else { twoPress(i); }
    }
  });
});

document.addEventListener('keydown', function (event) {
  if (vs !== 'two' || event.repeat) { return; }
  if (event.key === 'a' || event.key === 'A') { twoPress(0); }
  if (event.key === 'l' || event.key === 'L') { twoPress(1); }
});

vsButtons.forEach(function (button) {
  button.addEventListener('click', function () {
    vs = button.dataset.vs;
    vsButtons.forEach(function (b) { b.setAttribute('aria-pressed', String(b === button)); });
    const two = vs === 'two';
    sides[1].hidden = !two;
    soloStatus.hidden = two;
    twoStatus.hidden = !two;
    reset();
  });
});

reset();
