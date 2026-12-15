// =========================================================
// 時計
//  1. new Date() で今の時刻を取り出す
//  2. 針の角度を計算して回す（時計は 360度 なので、1分 = 6度、1時間 = 30度）
//  3. デジタル表示と日付も書きかえる
//  これを requestAnimationFrame で、画面の書きかえに合わせてくり返す
// =========================================================

const hourHand = document.getElementById('clock_hour');
const minHand = document.getElementById('clock_min');
const secHand = document.getElementById('clock_sec');
const digital = document.getElementById('clock_digital');
const dateText = document.getElementById('clock_date');
const modeButtons = document.querySelectorAll('.clock_mode');

const WEEK = ['日', '月', '火', '水', '木', '金', '土'];
let mode = '24';          // '24' か '12'
let lastSecond = -1;      // デジタル表示は、秒が変わったときだけ書きかえる

// 数字を「05」のように2けたにする
function two(n) {
  return String(n).padStart(2, '0');
}

// 針を回す（時計のまん中 100,100 を中心にする）
function turn(hand, deg) {
  hand.setAttribute('transform', 'rotate(' + deg + ' 100 100)');
}

function draw() {
  const now = new Date();
  const h = now.getHours();
  const m = now.getMinutes();
  const s = now.getSeconds();
  const ms = now.getMilliseconds();

  // 秒針はミリ秒まで使って、なめらかに動かす
  const sec = s + ms / 1000;
  const min = m + sec / 60;
  const hour = (h % 12) + min / 60;
  turn(secHand, sec * 6);
  turn(minHand, min * 6);
  turn(hourHand, hour * 30);

  if (s !== lastSecond) {
    lastSecond = s;
    let text = '';
    if (mode === '12') {
      const ampm = h < 12 ? '午前' : '午後';
      const h12 = h % 12 === 0 ? 12 : h % 12;
      text = '<span class="clock_ampm">' + ampm + '</span>' + h12 + ':' + two(m);
    } else {
      text = two(h) + ':' + two(m);
    }
    // 中身はプログラムで作った文字だけなので innerHTML を使っている
    digital.innerHTML = text + '<span>:' + two(s) + '</span>';
    dateText.textContent = now.getFullYear() + '年' + (now.getMonth() + 1) + '月' + now.getDate() + '日（' + WEEK[now.getDay()] + '）';
  }

  requestAnimationFrame(draw);
}

// 24時間・12時間の切りかえ
modeButtons.forEach(function (button) {
  button.addEventListener('click', function () {
    mode = button.dataset.mode;
    modeButtons.forEach(function (b) {
      b.setAttribute('aria-pressed', String(b === button));
    });
    lastSecond = -1;   // すぐに書きかえる
  });
});

draw();
