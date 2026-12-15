// =========================================================
// ヘビゲーム
//  snake は体のマスの配列（[0] が頭）
//  1回進むごとに：頭の前に1マス足す → 魚を食べていなければ、しっぽを1マス消す
//  かべや自分の体にぶつかったら終わり
// =========================================================

const canvas = document.getElementById('sn_canvas');
const ctx = canvas.getContext('2d');
const scoreText = document.getElementById('sn_score');
const bestText = document.getElementById('sn_best');
const message = document.getElementById('sn_msg');
const startButton = document.getElementById('sn_start');
const dirButtons = document.querySelectorAll('.sn_dir');

const N = 16;                  // 16 × 16 マス
const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

let snake = [];
let dir = 'right';
let nextDirs = [];             // 押された向き（次に進むときに使う）
let fish = null;
let score = 0;
let best = 0;
let playing = false;
let timer = null;

const battle = createTurnBattle({
  players: 'sn_players',
  unit: '点',
  hide: [document.getElementById('sn_best_box')],
  isBusy: function () { return playing; },
  onChange: function () {
    startButton.textContent = battle.startLabel();
    message.textContent = battle.isTwo() ? '交代で遊んで、スコアが高い方の勝ち！' : '矢印キーかボタンで動かして、魚を食べよう';
  }
});

// canvas を、表示の大きさ × 画面の細かさ にする（ぼやけないように）
function fitCanvas() {
  const ratio = window.devicePixelRatio || 1;
  const size = Math.round(canvas.getBoundingClientRect().width * ratio);
  if (size > 0 && canvas.width !== size) {
    canvas.width = size;
    canvas.height = size;
  }
}

function colors() {
  const style = getComputedStyle(document.body);
  return { ink: style.getPropertyValue('--text').trim() || '#111', paper: style.getPropertyValue('--bg').trim() || '#fff' };
}

function placeFish() {
  const free = [];
  for (let x = 0; x < N; x++) {
    for (let y = 0; y < N; y++) {
      if (!snake.some(function (p) { return p[0] === x && p[1] === y; })) { free.push([x, y]); }
    }
  }
  fish = free[Math.floor(Math.random() * free.length)];
}

function draw() {
  fitCanvas();
  const cell = canvas.width / N;
  const c = colors();
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // 魚（だ円の体 + 三角のしっぽ）
  if (fish) {
    const fx = (fish[0] + 0.5) * cell;
    const fy = (fish[1] + 0.5) * cell;
    ctx.fillStyle = c.ink;
    ctx.beginPath();
    ctx.ellipse(fx - cell * 0.06, fy, cell * 0.3, cell * 0.2, 0, 0, Math.PI * 2);
    ctx.moveTo(fx + cell * 0.18, fy);
    ctx.lineTo(fx + cell * 0.42, fy - cell * 0.2);
    ctx.lineTo(fx + cell * 0.42, fy + cell * 0.2);
    ctx.fill();
  }

  // ヘビ（角の丸い四角をならべる）
  snake.forEach(function (p, i) {
    const pad = i === 0 ? cell * 0.04 : cell * 0.1;
    ctx.fillStyle = c.ink;
    ctx.beginPath();
    ctx.roundRect(p[0] * cell + pad, p[1] * cell + pad, cell - pad * 2, cell - pad * 2, cell * 0.25);
    ctx.fill();
  });

  // 頭の目
  if (snake.length > 0) {
    const [hx, hy] = snake[0];
    const [dx, dy] = DIRS[dir];
    ctx.fillStyle = c.paper;
    [-1, 1].forEach(function (s) {
      const ex = (hx + 0.5 + dx * 0.15 + dy * s * 0.2) * cell;
      const ey = (hy + 0.5 + dy * 0.15 + dx * s * 0.2) * cell;
      ctx.beginPath();
      ctx.arc(ex, ey, cell * 0.1, 0, Math.PI * 2);
      ctx.fill();
    });
  }
}

// 向きを変える（反対向きには、すぐには曲がれない）
function turn(newDir) {
  if (!playing) { return; }
  const last = nextDirs.length > 0 ? nextDirs[nextDirs.length - 1] : dir;
  const [ax, ay] = DIRS[last];
  const [bx, by] = DIRS[newDir];
  if (ax + bx === 0 && ay + by === 0) { return; }   // 反対向き
  if (newDir === last) { return; }
  if (nextDirs.length < 2) { nextDirs.push(newDir); }  // 速く2回押しても、順番に使う
}

// 速さ：はじめは 0.16秒に1マス、食べるほど速く（いちばん速くて 0.07秒）
function speed() {
  return Math.max(70, 160 - score * 6);
}

function step() {
  if (nextDirs.length > 0) { dir = nextDirs.shift(); }
  const [dx, dy] = DIRS[dir];
  const head = [snake[0][0] + dx, snake[0][1] + dy];

  const hitWall = head[0] < 0 || head[0] >= N || head[1] < 0 || head[1] >= N;
  const eating = fish && head[0] === fish[0] && head[1] === fish[1];
  // しっぽは同じときに動くので、食べないときは しっぽ以外とぶつかるかを調べる
  const body = eating ? snake : snake.slice(0, -1);
  const hitSelf = body.some(function (p) { return p[0] === head[0] && p[1] === head[1]; });
  if (hitWall || hitSelf) {
    gameOver();
    return;
  }

  snake.unshift(head);
  if (eating) {
    score++;
    scoreText.textContent = score;
    placeFish();
  } else {
    snake.pop();
  }
  draw();
  timer = setTimeout(step, speed());
}

function gameOver() {
  playing = false;
  clearTimeout(timer);
  draw();
  if (battle.isTwo()) {
    message.textContent = battle.end(score);
  } else {
    if (score > best) {
      best = score;
      bestText.textContent = best;
      message.textContent = 'ぶつかった！ ' + score + '点（ベスト記録！）';
    } else {
      message.textContent = 'ぶつかった！ ' + score + '点でした';
    }
  }
  startButton.disabled = false;
  startButton.textContent = battle.startLabel('もう一回');
}

function start() {
  clearTimeout(timer);
  battle.begin();
  snake = [[5, 8], [4, 8], [3, 8]];
  dir = 'right';
  nextDirs = [];
  score = 0;
  scoreText.textContent = '0';
  placeFish();
  playing = true;
  startButton.disabled = true;
  message.textContent = battle.who() + '魚を食べよう！（スペースキーで一時停止）';
  draw();
  timer = setTimeout(step, 400);
}

startButton.addEventListener('click', start);

// キーボード
let paused = false;
document.addEventListener('keydown', function (event) {
  const keys = {
    ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
    w: 'up', s: 'down', a: 'left', d: 'right'
  };
  if (keys[event.key] && playing) {
    event.preventDefault();
    turn(keys[event.key]);
  }
  // スペース：一時停止 ／ 再開
  if (event.key === ' ' && (playing || paused)) {
    event.preventDefault();
    if (playing) {
      playing = false;
      paused = true;
      clearTimeout(timer);
      message.textContent = '一時停止中（スペースで再開）';
    } else {
      playing = true;
      paused = false;
      message.textContent = battle.who() + '魚を食べよう！';
      timer = setTimeout(step, 300);
    }
  }
});

// 画面のボタン
dirButtons.forEach(function (button) {
  button.addEventListener('pointerdown', function (event) {
    event.preventDefault();
    turn(button.dataset.dir);
  });
});

// スワイプ
let startPoint = null;
canvas.addEventListener('pointerdown', function (event) { startPoint = [event.clientX, event.clientY]; });
canvas.addEventListener('pointerup', function (event) {
  if (!startPoint) { return; }
  const dx = event.clientX - startPoint[0];
  const dy = event.clientY - startPoint[1];
  startPoint = null;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) { return; }
  turn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
});

window.addEventListener('resize', draw);

// モードを切りかえたとき（body.dark）にも、色をかきなおす
new MutationObserver(draw).observe(document.body, { attributes: true, attributeFilter: ['class'] });

snake = [[5, 8], [4, 8], [3, 8]];
placeFish();
draw();
