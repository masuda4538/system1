// =========================================================
// ルーレット
//  1. 項目の数で円を等分して、扇形をかく（SVG の path）
//  2. 回すときは、先に当たりを Math.random() で決める
//  3. 当たりが上の▼の所で止まる角度を計算して、何周かして止める
// =========================================================

const wheel = document.getElementById('rl_wheel');
const spinButton = document.getElementById('rl_spin');
const result = document.getElementById('rl_result');
const itemsInput = document.getElementById('rl_items');

const SVG_NS = 'http://www.w3.org/2000/svg';
const R = 100;          // 円の半径

let items = [];
let angle = 0;          // 今の回転の角度（ずっと足していく）
let spinning = false;

// 項目を読みこむ（空の行は使わない・長すぎる文字は切る）
function readItems() {
  return itemsInput.value.split('\n')
    .map(function (s) { return s.trim(); })
    .filter(function (s) { return s !== ''; })
    .slice(0, 12)
    .map(function (s) { return s.length > 8 ? s.slice(0, 8) + '…' : s; });
}

// 角度（度）から、円のふちの位置を出す（0度 = 真上、時計回り）
function point(deg, r) {
  const rad = (deg - 90) * Math.PI / 180;
  return [Math.cos(rad) * r, Math.sin(rad) * r];
}

function make(tag, attrs) {
  const el = document.createElementNS(SVG_NS, tag);
  Object.keys(attrs).forEach(function (k) { el.setAttribute(k, attrs[k]); });
  return el;
}

// ルーレットをかく
function drawWheel() {
  items = readItems();
  wheel.textContent = '';
  const n = items.length;
  if (n < 2) {
    wheel.appendChild(make('circle', { class: 'rl_slice is_b', cx: 0, cy: 0, r: R }));
    result.textContent = '項目を2つ以上入れてください';
    spinButton.disabled = true;
    return;
  }
  spinButton.disabled = spinning;
  const size = 360 / n;
  items.forEach(function (text, i) {
    const start = i * size;
    const end = start + size;
    const [x1, y1] = point(start, R);
    const [x2, y2] = point(end, R);
    const large = size > 180 ? 1 : 0;
    // 扇形：まん中 → ふちの始め → 弧 → まん中
    wheel.appendChild(make('path', {
      class: 'rl_slice ' + (i % 2 === 0 ? 'is_a' : 'is_b'),
      'data-i': i,
      d: 'M0 0 L' + x1.toFixed(2) + ' ' + y1.toFixed(2) + ' A' + R + ' ' + R + ' 0 ' + large + ' 1 ' + x2.toFixed(2) + ' ' + y2.toFixed(2) + ' Z'
    }));
    // 文字：扇形のまん中の向きにならべる
    const mid = start + size / 2;
    const [tx, ty] = point(mid, R * 0.62);
    const label = make('text', {
      class: 'rl_text',
      'data-i': i,
      x: tx.toFixed(2),
      y: ty.toFixed(2),
      'text-anchor': 'middle',
      transform: 'rotate(' + (mid - 90 + (mid > 180 ? 180 : 0)) + ' ' + tx.toFixed(2) + ' ' + ty.toFixed(2) + ')'
    });
    label.textContent = text;
    wheel.appendChild(label);
  });
  wheel.appendChild(make('circle', { class: 'rl_rim', cx: 0, cy: 0, r: R }));
}

function spin() {
  if (spinning || items.length < 2) { return; }
  spinning = true;
  spinButton.disabled = true;
  itemsInput.disabled = true;
  wheel.querySelectorAll('.is_hit').forEach(function (el) { el.classList.remove('is_hit'); });
  result.textContent = '回っています…';

  // 当たりを先に決める
  const n = items.length;
  const hit = Math.floor(Math.random() * n);
  const size = 360 / n;
  // 当たりの扇形の中の、どこで止まるか（ふちの線ぴったりにならないように）
  const inside = size * (0.15 + Math.random() * 0.7);
  const target = 360 - (hit * size + inside);   // ▼（0度）にくるための角度

  // 今の角度から、5〜7周してから target で止まるようにする
  const now = ((angle % 360) + 360) % 360;
  let add = target - now;
  if (add < 0) { add += 360; }
  angle += add + 360 * (5 + Math.floor(Math.random() * 3));
  wheel.style.transform = 'rotate(' + angle + 'deg)';

  setTimeout(function () {
    spinning = false;
    spinButton.disabled = false;
    itemsInput.disabled = false;
    wheel.querySelectorAll('[data-i="' + hit + '"]').forEach(function (el) { el.classList.add('is_hit'); });
    result.textContent = '「' + items[hit] + '」に決まり！';
  }, 4300);
}

spinButton.addEventListener('click', spin);

itemsInput.addEventListener('input', function () {
  drawWheel();
  if (items.length >= 2) { result.textContent = 'まん中を押すと回ります'; }
});

drawWheel();
