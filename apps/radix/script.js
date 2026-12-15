// =========================================================
// 進数変換
//  どこかの欄に入力 → parseInt(文字, 進数) で数に直す
//  → その数を toString(進数) で、ほかの欄に書く
//  使える数は 0〜65535（16ビット）
// =========================================================

const inputs = document.querySelectorAll('.radix_input');
const bitButtons = document.querySelectorAll('.radix_bit');
const errorText = document.getElementById('radix_error');
const charText = document.getElementById('radix_char');
const clearButton = document.getElementById('radix_clear');

const MAX = 65535;

// 進数ごとに、使ってよい文字（正規表現）
const ALLOWED = {
  2: /^[01]+$/,
  8: /^[0-7]+$/,
  10: /^[0-9]+$/,
  16: /^[0-9a-fA-F]+$/
};
const NAMES = { 2: '2進数', 8: '8進数', 10: '10進数', 16: '16進数' };

let value = 0;

// 数を、全部の欄・ビット・文字に書く（skip の欄は、入力中なので書きかえない）
function drawAll(skip) {
  inputs.forEach(function (input) {
    if (input === skip) { return; }
    input.value = value.toString(Number(input.dataset.base)).toUpperCase();
    input.classList.remove('is_error');
  });
  bitButtons.forEach(function (button) {
    const bit = Number(button.dataset.bit);
    const on = (value >> bit) & 1;   // bit 番目が 1 かどうか
    button.textContent = on;
    button.classList.toggle('is_on', on === 1);
    button.setAttribute('aria-pressed', String(on === 1));
  });
  // 32〜126 は、ふつうの文字（ASCII）
  charText.textContent = value >= 32 && value <= 126 ? '「' + String.fromCharCode(value) + '」' : '-';
}

inputs.forEach(function (input) {
  input.addEventListener('input', function () {
    const base = Number(input.dataset.base);
    const text = input.value.trim();
    errorText.textContent = '';
    input.classList.remove('is_error');

    if (text === '') { return; }
    if (!ALLOWED[base].test(text)) {
      errorText.textContent = NAMES[base] + 'で使えない文字が入っています';
      input.classList.add('is_error');
      return;
    }
    const n = parseInt(text, base);
    if (n > MAX) {
      errorText.textContent = '0〜65535（16ビット）までの数にしてください';
      input.classList.add('is_error');
      return;
    }
    value = n;
    drawAll(input);
  });

  // 欄からはなれたら、まちがいや空っぽを、今の数の書き方にもどす
  input.addEventListener('blur', function () {
    errorText.textContent = '';
    drawAll();
  });
});

// ビットを押すと、そのビットだけ 0 ⇄ 1（^ は「ちがうときだけ 1」のビット演算）
bitButtons.forEach(function (button) {
  button.addEventListener('click', function () {
    value = value ^ (1 << Number(button.dataset.bit));
    errorText.textContent = '';
    drawAll();
  });
});

clearButton.addEventListener('click', function () {
  value = 0;
  errorText.textContent = '';
  drawAll();
});

value = 65;   // 最初は 65（文字にすると「A」）
drawAll();
