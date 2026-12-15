// =========================================================
// 文字数カウンター
//  文章が書きかわるたび（input イベント）に、数えなおして表示する。
// =========================================================

const textArea = document.getElementById('counter_text');
const maxInput = document.getElementById('counter_max');
const counterBox = document.querySelector('.counter');
const bar = document.getElementById('counter_bar');
const leftText = document.getElementById('counter_left');
const statAll = document.getElementById('stat_all');
const statNoSpace = document.getElementById('stat_nospace');
const statLines = document.getElementById('stat_lines');
const statPaper = document.getElementById('stat_paper');

// 文字の数を数える
//  [...text] にすると、絵文字のように「2文字分」になってしまう文字も、1文字として数えられる
function countChars(text) {
  return [...text].length;
}

function update() {
  const text = textArea.value;
  const all = countChars(text);
  const noSpace = countChars(text.replace(/\s/g, ''));   // \s ＝ 空白・改行・タブ（全角の空白もふくむ）
  const lines = text === '' ? 0 : text.split('\n').length;
  const max = Math.max(Number(maxInput.value) || 0, 1);

  statAll.textContent = all.toLocaleString('ja-JP');
  statNoSpace.textContent = noSpace.toLocaleString('ja-JP');
  statLines.textContent = lines.toLocaleString('ja-JP');
  statPaper.textContent = Math.ceil(all / 400) + ' 枚';

  // 上限までの割合（こえても、バーは100%まで）
  bar.style.width = Math.min(all / max, 1) * 100 + '%';

  if (all > max) {
    counterBox.classList.add('is_over');
    leftText.textContent = (all - max) + ' 字 オーバー！';
  } else {
    counterBox.classList.remove('is_over');
    leftText.textContent = 'あと ' + (max - all) + ' 字';
  }
}

textArea.addEventListener('input', update);
maxInput.addEventListener('input', update);

// 上限のボタン（200・400・800）
document.querySelectorAll('.counter_preset').forEach(function (button) {
  button.addEventListener('click', function () {
    maxInput.value = button.dataset.max;
    update();
  });
});

// 文章を消す
document.getElementById('counter_clear').addEventListener('click', function () {
  textArea.value = '';
  update();
  textArea.focus();
});

update();
