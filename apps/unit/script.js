// =========================================================
// 単位変換
//  単位ごとに「基準の単位の何倍か」を表にしておく
//  （長さなら m が基準。1 km = 1000 m なので km は 1000）
//  変換：数 × 前の単位の倍率 ÷ 後の単位の倍率
//  温度だけは倍ではないので、℃ にいったん直してから変換する
// =========================================================

const valueInput = document.getElementById('unit_value');
const fromSelect = document.getElementById('unit_from');
const toSelect = document.getElementById('unit_to');
const output = document.getElementById('unit_out');
const table = document.getElementById('unit_table');
const swapButton = document.getElementById('unit_swap');
const catButtons = document.querySelectorAll('.unit_cat');

const UNITS = {
  length: {
    base: 'm',
    from: 'm', to: 'cm',
    list: [
      ['mm', 'ミリ', 0.001], ['cm', 'センチ', 0.01], ['m', 'メートル', 1],
      ['km', 'キロ', 1000], ['in', 'インチ', 0.0254], ['ft', 'フィート', 0.3048],
      ['yd', 'ヤード', 0.9144], ['mi', 'マイル', 1609.344], ['尺', '尺', 10 / 33]
    ]
  },
  weight: {
    from: 'kg', to: 'g',
    list: [
      ['mg', 'ミリグラム', 0.000001], ['g', 'グラム', 0.001], ['kg', 'キロ', 1],
      ['t', 'トン', 1000], ['oz', 'オンス', 0.028349523125], ['lb', 'ポンド', 0.45359237]
    ]
  },
  temp: {
    from: '℃', to: '℉',
    list: [['℃', '摂氏', 0], ['℉', '華氏', 0], ['K', 'ケルビン', 0]]
  },
  data: {
    from: 'GB', to: 'MB',
    list: [
      ['bit', 'ビット', 1 / 8], ['B', 'バイト', 1], ['KB', 'キロ', 1024],
      ['MB', 'メガ', 1024 ** 2], ['GB', 'ギガ', 1024 ** 3], ['TB', 'テラ', 1024 ** 4]
    ]
  },
  time: {
    from: '時間', to: '分',
    list: [
      ['ミリ秒', 'ミリ秒', 0.001], ['秒', '秒', 1], ['分', '分', 60], ['時間', '時間', 3600],
      ['日', '日', 86400], ['週', '週', 604800], ['年', '年（365日）', 31536000]
    ]
  }
};

let cat = 'length';

// 温度：℃ に直す ／ ℃ から直す
function toCelsius(v, unit) {
  if (unit === '℉') { return (v - 32) / 1.8; }
  if (unit === 'K') { return v - 273.15; }
  return v;
}

function fromCelsius(c, unit) {
  if (unit === '℉') { return c * 1.8 + 32; }
  if (unit === 'K') { return c + 273.15; }
  return c;
}

function rateOf(unit) {
  return UNITS[cat].list.find(function (u) { return u[0] === unit; })[2];
}

function convert(v, from, to) {
  if (cat === 'temp') { return fromCelsius(toCelsius(v, from), to); }
  return v * rateOf(from) / rateOf(to);
}

// 数を読みやすく（大きすぎ・小さすぎるときは 1.2e-7 のように）
function format(n) {
  if (!isFinite(n)) { return '-'; }
  const abs = Math.abs(n);
  if (abs !== 0 && (abs < 0.000001 || abs >= 1e15)) { return n.toExponential(4); }
  return Number(n.toPrecision(10)).toLocaleString('ja-JP', { maximumFractionDigits: 8 });
}

// 単位のえらぶ欄を作る
function fillSelects() {
  [fromSelect, toSelect].forEach(function (select) {
    select.textContent = '';
    UNITS[cat].list.forEach(function (u) {
      const option = document.createElement('option');
      option.value = u[0];
      option.textContent = u[0] === u[1] ? u[0] : u[0] + '（' + u[1] + '）';
      select.appendChild(option);
    });
  });
  fromSelect.value = UNITS[cat].from;
  toSelect.value = UNITS[cat].to;
}

function calc() {
  const v = Number(valueInput.value);
  if (valueInput.value === '' || isNaN(v)) {
    output.textContent = '-';
    table.textContent = '';
    return;
  }
  output.textContent = format(convert(v, fromSelect.value, toSelect.value));

  // ほかの単位では、いくつになるか
  table.textContent = '';
  UNITS[cat].list.forEach(function (u) {
    const li = document.createElement('li');
    const num = document.createElement('span');
    num.textContent = format(convert(v, fromSelect.value, u[0]));
    const name = document.createElement('small');
    name.textContent = u[0];
    li.appendChild(num);
    li.appendChild(name);
    table.appendChild(li);
  });
}

catButtons.forEach(function (button) {
  button.addEventListener('click', function () {
    cat = button.dataset.cat;
    catButtons.forEach(function (b) { b.setAttribute('aria-pressed', String(b === button)); });
    fillSelects();
    calc();
  });
});

// 入れかえ：単位を入れかえて、今の答えを新しい「前の数」にする
swapButton.addEventListener('click', function () {
  const before = fromSelect.value;
  const answer = convert(Number(valueInput.value), fromSelect.value, toSelect.value);
  fromSelect.value = toSelect.value;
  toSelect.value = before;
  if (isFinite(answer)) { valueInput.value = Number(answer.toPrecision(10)); }
  calc();
});

valueInput.addEventListener('input', calc);
fromSelect.addEventListener('change', calc);
toSelect.addEventListener('change', calc);

fillSelects();
calc();
