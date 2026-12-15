// =========================================================
// パスワード生成
//  1. えらんだ種類の文字を、1つの「使える文字」にまとめる
//  2. crypto.getRandomValues() で、予想されにくい乱数を作って文字をえらぶ
//  3. えらんだ種類の文字が、かならず1文字は入るようにする
// =========================================================

const output = document.getElementById('pw_text');
const copyButton = document.getElementById('pw_copy');
const meter = document.getElementById('pw_meter');
const strengthText = document.getElementById('pw_strength');
const lengthInput = document.getElementById('pw_len');
const lengthOut = document.getElementById('pw_len_out');
const makeButton = document.getElementById('pw_make');
const options = {
  upper: document.getElementById('pw_upper'),
  lower: document.getElementById('pw_lower'),
  number: document.getElementById('pw_number'),
  symbol: document.getElementById('pw_symbol')
};
const simpleBox = document.getElementById('pw_simple');

const CHARS = {
  upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  lower: 'abcdefghijklmnopqrstuvwxyz',
  number: '0123456789',
  symbol: '!@#$%&*+-=?_'
};
const CONFUSING = '0O1lI';   // 見まちがえやすい文字

// 0 〜 max-1 の乱数（crypto を使う）
function randomInt(max) {
  const array = new Uint32Array(1);
  crypto.getRandomValues(array);
  return array[0] % max;
}

// 文字列の中から、ランダムに1文字えらぶ
function pick(text) {
  return text[randomInt(text.length)];
}

// 種類ごとの文字（まぎらわしい文字をのぞく設定なら、ここでのぞく）
function charsOf(kind) {
  let text = CHARS[kind];
  if (simpleBox.checked) {
    text = text.split('').filter(function (c) { return !CONFUSING.includes(c); }).join('');
  }
  return text;
}

function make() {
  const length = Number(lengthInput.value);
  lengthOut.textContent = length;

  const kinds = Object.keys(options).filter(function (k) { return options[k].checked; });

  // 1つもえらんでいないとき
  if (kinds.length === 0) {
    output.textContent = '使う文字を1つ以上えらんでください';
    meter.style.setProperty('--rate', '0%');
    strengthText.textContent = '--';
    copyButton.disabled = true;
    return;
  }
  copyButton.disabled = false;

  let pool = '';
  kinds.forEach(function (k) { pool += charsOf(k); });

  // まず、種類ごとに1文字ずつ入れる → のこりは全部の文字からえらぶ
  const result = kinds.map(function (k) { return pick(charsOf(k)); });
  while (result.length < length) {
    result.push(pick(pool));
  }

  // 順番をまぜる（最初の数文字が、いつも大文字・小文字…の順にならないように）
  for (let i = result.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    const tmp = result[i];
    result[i] = result[j];
    result[j] = tmp;
  }

  output.textContent = result.join('');

  // 強さ：どれくらい当てにくいか（ビット数）= 長さ × log2(使える文字の数)
  const bits = length * Math.log2(pool.length);
  let label = '弱い';
  if (bits >= 100) { label = 'とても強い'; }
  else if (bits >= 70) { label = '強い'; }
  else if (bits >= 45) { label = 'ふつう'; }
  meter.style.setProperty('--rate', Math.min(bits / 120, 1) * 100 + '%');
  strengthText.textContent = label;
  copyButton.textContent = 'コピー';
}

// コピー
copyButton.addEventListener('click', async function () {
  try {
    await navigator.clipboard.writeText(output.textContent);
    copyButton.textContent = 'コピーした！';
  } catch (error) {
    // コピーできない環境（file:// など）では、文字をえらんだ状態にする
    const range = document.createRange();
    range.selectNodeContents(output);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    copyButton.textContent = '選択しました';
  }
  setTimeout(function () { copyButton.textContent = 'コピー'; }, 1500);
});

makeButton.addEventListener('click', make);
lengthInput.addEventListener('input', make);
Object.values(options).forEach(function (box) { box.addEventListener('change', make); });
simpleBox.addEventListener('change', make);

make();
