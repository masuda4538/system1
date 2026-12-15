// =========================================================
// 数当てゲーム
//  1. 猫が 1〜100 の数を1つ決める（Math.random）
//  2. 予想を入れると「もっと大きい」「もっと小さい」と教えてくれる
//  3. 7回以内に当てたら勝ち
// =========================================================

const form = document.getElementById('guess_form');
const input = document.getElementById('guess_input');
const submitButton = document.getElementById('guess_submit');
const say = document.getElementById('guess_say');
const cat = document.getElementById('guess_cat');
const lowText = document.getElementById('guess_low');
const highText = document.getElementById('guess_high');
const fill = document.getElementById('guess_fill');
const leftText = document.getElementById('guess_left');
const history = document.getElementById('guess_history');
const resetButton = document.getElementById('guess_reset');

const MIN = 1;
const MAX = 100;
const TRIES = 7;

let answer = 0;
let low = MIN;      // 答えがありそうな範囲の、いちばん小さい数
let high = MAX;     // いちばん大きい数
let left = TRIES;
let tried = [];

function talk(text, face) {
  say.textContent = text;
  cat.dataset.face = face || 'normal';
  // 猫を、ぴょんとはねさせる（クラスをつけなおすとアニメーションがもう一度動く）
  cat.classList.remove('is_jump');
  void cat.getBoundingClientRect();
  cat.classList.add('is_jump');
}

// 範囲のバーと数字を書きかえる
function drawRange() {
  lowText.textContent = low;
  highText.textContent = high;
  const all = MAX - MIN + 1;
  fill.style.setProperty('--from', ((low - MIN) / all) * 100 + '%');
  fill.style.setProperty('--size', ((high - low + 1) / all) * 100 + '%');
  leftText.textContent = left;
}

function addHistory(n, mark, hit) {
  const li = document.createElement('li');
  li.textContent = n + ' ' + mark;
  if (hit) { li.classList.add('is_hit'); }
  history.appendChild(li);
}

function finish() {
  input.disabled = true;
  submitButton.disabled = true;
  resetButton.focus();
}

form.addEventListener('submit', function (event) {
  event.preventDefault();   // ページが読みこみなおされないようにする
  const n = Number(input.value);
  input.value = '';
  input.focus();

  // 回数をへらさないで教えるもの
  if (!Number.isInteger(n) || n < MIN || n > MAX) {
    talk(MIN + '〜' + MAX + 'の整数を入れてね', 'normal');
    return;
  }
  if (tried.includes(n)) {
    talk(n + 'は、もう言ったよ！', 'normal');
    return;
  }
  if (n < low || n > high) {
    talk('ヒント：答えは ' + low + '〜' + high + ' のどれかだよ', 'normal');
    return;
  }

  tried.push(n);
  left--;

  if (n === answer) {
    addHistory(n, '◎', true);
    low = n;
    high = n;
    drawRange();
    talk('あたり！ ' + (TRIES - left) + '回で当てたね。すごい！', 'sad');   // 猫はくやしい
    finish();
    return;
  }

  if (n < answer) {
    addHistory(n, '↑', false);
    low = n + 1;
    talk(n + 'より、もっと大きいよ', 'normal');
  } else {
    addHistory(n, '↓', false);
    high = n - 1;
    talk(n + 'より、もっと小さいよ', 'normal');
  }
  drawRange();

  if (left === 0) {
    talk('ざんねん！ 答えは ' + answer + ' でした', 'happy');   // 猫の勝ち
    finish();
  }
});

function start() {
  answer = Math.floor(Math.random() * (MAX - MIN + 1)) + MIN;
  low = MIN;
  high = MAX;
  left = TRIES;
  tried = [];
  history.textContent = '';
  input.disabled = false;
  submitButton.disabled = false;
  input.value = '';
  drawRange();
  talk(MIN + '〜' + MAX + 'の数を1つ思いうかべたよ。当ててみて！', 'normal');
}

resetButton.addEventListener('click', function () {
  start();
  input.focus();
});

start();
