// =========================================================
// 数当てゲーム
//  1. 猫が 1〜100 の数を1つ決める（Math.random）
//  2. 予想を入れると「もっと大きい」「もっと小さい」と教えてくれる
//  3. 7回以内に当てたら勝ち
//  ふたりで：数を決める人が、相手に見えないように数を入れる → もう1人が当てる
//            「もう一回」で、決める人と当てる人を交代する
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
const vsButtons = document.querySelectorAll('.app_vs_btn');

const MIN = 1;
const MAX = 100;
const TRIES = 7;

let answer = 0;
let low = MIN;      // 答えがありそうな範囲の、いちばん小さい数
let high = MAX;     // いちばん大きい数
let left = TRIES;
let tried = [];
let vs = 'cat';       // 'cat'（猫と）か 'two'（ふたりで）
let phase = 'guess';  // ふたりのとき：'set'（数を決める）か 'guess'（当てる）
let setter = 1;       // ふたりのとき：数を決める人（1 か 2）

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

  // ふたりで：まず、数を決める
  if (phase === 'set') {
    if (!Number.isInteger(n) || n < MIN || n > MAX) {
      talk(setter + 'P：' + MIN + '〜' + MAX + 'の整数を入れてね', 'normal');
      return;
    }
    answer = n;
    phase = 'guess';
    input.type = 'number';   // ここからは、ふつうに見えるようにする
    input.placeholder = '数を入力';
    talk(guesser() + 'P：' + setter + 'Pが決めた数を当ててね！', 'normal');
    return;
  }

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
    if (vs === 'two') {
      talk('あたり！ ' + guesser() + 'Pの勝ち！（' + (TRIES - left) + '回で当てた）', 'happy');
    } else {
      talk('あたり！ ' + (TRIES - left) + '回で当てたね。すごい！', 'sad');   // 猫はくやしい
    }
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
    if (vs === 'two') {
      talk('ざんねん！ 答えは ' + answer + '。' + setter + 'Pの勝ち！', 'happy');
    } else {
      talk('ざんねん！ 答えは ' + answer + ' でした', 'happy');   // 猫の勝ち
    }
    finish();
  }
});

// ふたりのとき：当てる人の番号
function guesser() {
  return setter === 1 ? 2 : 1;
}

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
  if (vs === 'two') {
    // 数を決める人の入力は ●●● でかくす（type="password"）
    phase = 'set';
    input.type = 'password';
    input.autocomplete = 'off';
    input.placeholder = setter + 'Pが数を入力';
    talk(setter + 'P：' + guesser() + 'Pに見られないように、' + MIN + '〜' + MAX + 'の数を入れてね', 'normal');
  } else {
    phase = 'guess';
    input.type = 'number';
    input.placeholder = '数を入力';
    talk(MIN + '〜' + MAX + 'の数を1つ思いうかべたよ。当ててみて！', 'normal');
  }
}

// あそび方の切りかえ
vsButtons.forEach(function (button) {
  button.addEventListener('click', function () {
    vs = button.dataset.vs;
    vsButtons.forEach(function (b) { b.setAttribute('aria-pressed', String(b === button)); });
    setter = 1;
    start();
  });
});

resetButton.addEventListener('click', function () {
  if (vs === 'two') {
    setter = guesser();   // 決める人と当てる人を交代
  }
  start();
  input.focus();
});

start();
