// =========================================================
// お絵かき
//  canvas（絵をかける紙）に、Pointer Events（マウス・指・ペンをまとめて
//  あつかえるしくみ）で線をかく
//  ・かき始める前の絵を「もどす用」に保存しておく
//  ・保存ボタンで、PNG画像としてダウンロードする
// =========================================================

const canvas = document.getElementById('draw_canvas');
const ctx = canvas.getContext('2d');
const toolButtons = document.querySelectorAll('.draw_tool');
const sizeButtons = document.querySelectorAll('.draw_size');
const undoButton = document.getElementById('draw_undo');
const clearButton = document.getElementById('draw_clear');
const saveButton = document.getElementById('draw_save');

const PAPER = '#FFFFFF';
let color = '#111111';
let size = 8;
let drawing = false;
let last = null;              // 1つ前の点
const history = [];           // もどす用の絵（最大20まい）
const HISTORY_MAX = 20;

// 紙をまっ白にする
function fillPaper() {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.restore();
}

// canvas の大きさを、画面に表示されている大きさ × 画面の細かさ に合わせる（線がぼやけないように）
function fitCanvas() {
  const ratio = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  const w = Math.round(rect.width * ratio);
  const h = Math.round(rect.height * ratio);
  if (canvas.width === w && canvas.height === h) { return; }

  // 大きさを変えると絵が消えるので、いったんコピーしておく
  const old = document.createElement('canvas');
  old.width = canvas.width;
  old.height = canvas.height;
  old.getContext('2d').drawImage(canvas, 0, 0);

  canvas.width = w;
  canvas.height = h;
  fillPaper();
  ctx.drawImage(old, 0, 0);
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);   // これから先は CSS の px で座標を指定できる
}

// 押した場所（canvas の左上からの位置）
function pointOf(event) {
  const rect = canvas.getBoundingClientRect();
  return { x: event.clientX - rect.left, y: event.clientY - rect.top };
}

function saveHistory() {
  history.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
  if (history.length > HISTORY_MAX) { history.shift(); }
  undoButton.disabled = false;
}

function line(from, to) {
  ctx.strokeStyle = color === 'eraser' ? PAPER : color;
  ctx.lineWidth = color === 'eraser' ? size * 2.5 : size;
  ctx.lineCap = 'round';     // 線のはしを丸く
  ctx.lineJoin = 'round';    // 線のつなぎ目を丸く
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.lineTo(to.x, to.y);
  ctx.stroke();
}

canvas.addEventListener('pointerdown', function (event) {
  saveHistory();
  drawing = true;
  last = pointOf(event);
  line(last, last);                       // 押しただけでも点がかけるように
  canvas.setPointerCapture(event.pointerId);   // canvas の外に出ても、かき続けられるように
});

canvas.addEventListener('pointermove', function (event) {
  if (!drawing) { return; }
  const now = pointOf(event);
  line(last, now);
  last = now;
});

function stop() {
  drawing = false;
  last = null;
}
canvas.addEventListener('pointerup', stop);
canvas.addEventListener('pointercancel', stop);

// 道具（色・消しゴム）
toolButtons.forEach(function (button) {
  button.addEventListener('click', function () {
    color = button.dataset.color;
    toolButtons.forEach(function (b) { b.setAttribute('aria-pressed', String(b === button)); });
  });
});

// 太さ
sizeButtons.forEach(function (button) {
  button.addEventListener('click', function () {
    size = Number(button.dataset.size);
    sizeButtons.forEach(function (b) { b.setAttribute('aria-pressed', String(b === button)); });
  });
});

// 1つもどす
undoButton.addEventListener('click', function () {
  const image = history.pop();
  if (image) {
    ctx.putImageData(image, 0, 0);
  }
  undoButton.disabled = history.length === 0;
});

// ぜんぶ消す（これも「もどす」で元にもどせる）
clearButton.addEventListener('click', function () {
  saveHistory();
  fillPaper();
});

// 画像で保存（<a download> を作って、押したことにする）
saveButton.addEventListener('click', function () {
  const link = document.createElement('a');
  link.href = canvas.toDataURL('image/png');
  link.download = 'oekaki.png';
  link.click();
});

// 画面の大きさが変わったら、canvas も合わせる（大きさが変わると、もどす用の絵は使えなくなる）
window.addEventListener('resize', function () {
  const before = canvas.width;
  fitCanvas();
  if (canvas.width !== before) {
    history.length = 0;
    undoButton.disabled = true;
  }
});

fitCanvas();
fillPaper();
