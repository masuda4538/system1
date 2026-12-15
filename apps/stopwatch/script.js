// =========================================================
// ストップウォッチ
//  「スタートした時刻」と「それまでにたまった時間」から、経過時間を出す。
// =========================================================

const timeText = document.getElementById('sw_time');
const startButton = document.getElementById('sw_start');
const lapButton = document.getElementById('sw_lap');
const resetButton = document.getElementById('sw_reset');
const lapList = document.getElementById('sw_laps');
const emptyText = document.getElementById('sw_empty');

let startTime = 0;     // スタートを押した時刻
let stored = 0;        // 止めるまでにたまった時間（ミリ秒）
let running = false;   // 動いているかどうか
let frameId = null;    // requestAnimationFrame の番号
let laps = [];         // ラップの記録（それぞれの区間の時間）

// 今の経過時間（ミリ秒）
function elapsed() {
  if (running) {
    return stored + (Date.now() - startTime);
  }
  return stored;
}

// ミリ秒を「分:秒.100分の1秒」の文字にする
function parts(ms) {
  const cs = Math.floor(ms / 10) % 100;            // 100分の1秒
  const s = Math.floor(ms / 1000) % 60;
  const m = Math.floor(ms / 60000);
  return {
    main: String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0'),
    small: '.' + String(cs).padStart(2, '0')
  };
}

function toText(ms) {
  const p = parts(ms);
  return p.main + p.small;
}

// 画面を書きかえる（動いているあいだは、画面の書きかえごとにくり返す）
function draw() {
  const p = parts(elapsed());
  timeText.innerHTML = p.main + '<span class="sw_small">' + p.small + '</span>';
  if (running) {
    frameId = requestAnimationFrame(draw);
  }
}

// ラップの一覧を書きかえる
function drawLaps() {
  lapList.innerHTML = '';
  emptyText.hidden = laps.length > 0;

  // いちばん速い・おそいラップを探す（2つ以上あるときだけ）
  let best = -1;
  let worst = -1;
  if (laps.length >= 2) {
    best = laps.indexOf(Math.min(...laps));
    worst = laps.indexOf(Math.max(...laps));
  }

  let total = 0;
  const rows = [];
  laps.forEach(function (lap, i) {
    total += lap;
    const li = document.createElement('li');
    let mark = '';
    if (i === best) {
      li.classList.add('is_best');
      mark = '<span class="sw_mark">最速</span>';
    } else if (i === worst) {
      mark = '<span class="sw_mark">最遅</span>';
    }
    li.innerHTML =
      '<span class="sw_lap_no">ラップ ' + (i + 1) + '</span>' +
      '<span class="sw_lap_time">' + toText(lap) + mark + '</span>' +
      '<span class="sw_lap_total">' + toText(total) + '</span>';
    rows.push(li);
  });

  // 新しいものを上に
  rows.reverse().forEach(function (li) {
    lapList.appendChild(li);
  });
}

// スタート／ストップ
startButton.addEventListener('click', function () {
  if (running) {
    stored = elapsed();
    running = false;
    cancelAnimationFrame(frameId);
    startButton.textContent = 'スタート';
    lapButton.disabled = true;
  } else {
    startTime = Date.now();
    running = true;
    startButton.textContent = 'ストップ';
    lapButton.disabled = false;
    resetButton.disabled = false;
    draw();
  }
});

// ラップ：前のラップからの時間を記録する
lapButton.addEventListener('click', function () {
  const sum = laps.reduce(function (a, b) { return a + b; }, 0);
  laps.push(elapsed() - sum);
  drawLaps();
});

// リセット
resetButton.addEventListener('click', function () {
  running = false;
  cancelAnimationFrame(frameId);
  stored = 0;
  laps = [];
  startButton.textContent = 'スタート';
  lapButton.disabled = true;
  resetButton.disabled = true;
  draw();
  drawLaps();
});

draw();
drawLaps();
