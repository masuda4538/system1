// =========================================================
// 電卓
//  「前の数」「記号（＋−×÷）」「今の数」の3つを覚えておき、
//  ＝ や次の記号が押されたときに計算する。
// =========================================================

const exprText = document.getElementById('calc_expr');   // 上の小さい式
const nowText = document.getElementById('calc_now');     // 下の大きい数

let current = '0';        // 今入力している数（文字として持つ。"0.5" などを入力とちゅうで消さないため）
let previous = null;      // ひとつ前の数
let operator = null;      // 選んでいる記号（'+', '−', '×', '÷'）
let waitingNext = false;  // 記号を押したあと、次の数を待っているかどうか
let justCalculated = false;   // ＝ を押した直後かどうか

// 計算する
function calc(a, op, b) {
  let result = 0;
  if (op === '+') { result = a + b; }
  if (op === '−') { result = a - b; }
  if (op === '×') { result = a * b; }
  if (op === '÷') {
    if (b === 0) {
      return NaN;   // 0 でわることはできない
    }
    result = a / b;
  }
  // 0.1 + 0.2 = 0.30000000000000004 のようなずれを、12けたでまるめて直す
  return parseFloat(result.toPrecision(12));
}

// 数を見やすい文字にする（3けたごとにカンマ）
function format(text) {
  if (text === 'エラー') {
    return text;
  }
  // マイナスは先に取り出しておく
  let sign = '';
  if (text.startsWith('-')) {
    sign = '-';
    text = text.slice(1);
  }
  const parts = text.split('.');                          // 整数の部分と、小数の部分に分ける
  const intPart = Number(parts[0]).toLocaleString('ja-JP');   // 1234567 → 1,234,567
  if (parts.length === 2) {
    return sign + intPart + '.' + parts[1];
  }
  return sign + intPart;
}

// 画面を書きかえる
function update() {
  const shown = format(current);
  nowText.textContent = shown;
  nowText.classList.toggle('is_long', shown.length > 11);

  if (operator !== null && previous !== null) {
    exprText.textContent = format(previous) + ' ' + operator;
  } else {
    exprText.innerHTML = '&nbsp;';
  }

  // 選んでいる記号のボタンを、白黒反転させる
  document.querySelectorAll('.calc_key.is_op').forEach(function (key) {
    key.classList.toggle('is_selected', waitingNext && key.dataset.value === operator);
  });
}

// 数字を押したとき
function inputNumber(n) {
  if (current === 'エラー' || justCalculated || waitingNext) {
    current = '0';
    justCalculated = false;
    waitingNext = false;
  }
  if (current.replace('-', '').replace('.', '').length >= 12) {
    return;   // 12けたまで
  }
  if (current === '0') {
    current = n;
  } else if (current === '-0') {
    current = '-' + n;
  } else {
    current = current + n;
  }
  update();
}

// 小数点を押したとき
function inputDot() {
  if (current === 'エラー' || justCalculated || waitingNext) {
    current = '0';
    justCalculated = false;
    waitingNext = false;
  }
  if (current.includes('.') === false) {
    current = current + '.';
  }
  update();
}

// ＋−×÷ を押したとき
function chooseOperator(op) {
  if (current === 'エラー') {
    return;
  }
  // 「3 + 4 ×」のように続けたときは、先に「3 + 4」を計算しておく
  if (operator !== null && waitingNext === false) {
    const result = calc(Number(previous), operator, Number(current));
    current = isNaN(result) ? 'エラー' : String(result);
  }
  previous = current;
  operator = op;
  waitingNext = true;
  justCalculated = false;
  update();
}

// ＝ を押したとき
function equal() {
  if (operator === null || previous === null || current === 'エラー') {
    return;
  }
  const b = waitingNext ? previous : current;   // 「5 × =」なら 5 × 5
  const result = calc(Number(previous), operator, Number(b));
  exprText.textContent = format(previous) + ' ' + operator + ' ' + format(b) + ' =';
  current = isNaN(result) ? 'エラー' : String(result);
  previous = null;
  operator = null;
  waitingNext = false;
  justCalculated = true;
  nowText.textContent = format(current);
  nowText.classList.toggle('is_long', format(current).length > 11);
  document.querySelectorAll('.calc_key.is_op').forEach(function (key) {
    key.classList.remove('is_selected');
  });
}

// C：ぜんぶ消す
function clearAll() {
  current = '0';
  previous = null;
  operator = null;
  waitingNext = false;
  justCalculated = false;
  update();
}

// ⌫：1文字消す
function backspace() {
  if (justCalculated || waitingNext || current === 'エラー') {
    return;
  }
  current = current.slice(0, -1);
  if (current === '' || current === '-') {
    current = '0';
  }
  update();
}

// ±：プラスとマイナスを入れかえる
function toggleSign() {
  if (current === 'エラー' || current === '0') {
    return;
  }
  current = current.startsWith('-') ? current.slice(1) : '-' + current;
  update();
}

// %：100 でわる
function percent() {
  if (current === 'エラー') {
    return;
  }
  current = String(parseFloat((Number(current) / 100).toPrecision(12)));
  update();
}

// ボタンが押されたとき、data-action を見て、どの処理をするか決める
function press(action, value) {
  if (action === 'num') { inputNumber(value); }
  if (action === 'dot') { inputDot(); }
  if (action === 'op') { chooseOperator(value); }
  if (action === 'equal') { equal(); }
  if (action === 'clear') { clearAll(); }
  if (action === 'back') { backspace(); }
  if (action === 'sign') { toggleSign(); }
  if (action === 'percent') { percent(); }
}

document.querySelectorAll('.calc_key').forEach(function (key) {
  key.addEventListener('click', function () {
    press(key.dataset.action, key.dataset.value);
  });
});

// キーボードでも操作できるようにする
const keyMap = {
  '+': ['op', '+'], '-': ['op', '−'], '*': ['op', '×'], '/': ['op', '÷'],
  'Enter': ['equal'], '=': ['equal'], 'Backspace': ['back'], 'Escape': ['clear'],
  '.': ['dot'], '%': ['percent']
};

document.addEventListener('keydown', function (event) {
  let action = null;
  let value = null;
  if (event.key >= '0' && event.key <= '9') {
    action = 'num';
    value = event.key;
  } else if (keyMap[event.key] !== undefined) {
    action = keyMap[event.key][0];
    value = keyMap[event.key][1];
  }
  if (action === null) {
    return;
  }
  event.preventDefault();
  press(action, value);

  // 押したボタンを、少しへこませて見せる
  const selector = value ? '.calc_key[data-value="' + value + '"]' : '.calc_key[data-action="' + action + '"]';
  const key = document.querySelector(selector);
  if (key !== null) {
    key.classList.add('is_pressed');
    setTimeout(function () { key.classList.remove('is_pressed'); }, 100);
  }
});

update();
