// =========================================================
// タイピング練習
//  1. スタートを押すと、30秒はかり始める
//  2. 出てきたことばを打つ。まちがえた文字は入らず、ミスとして数える
//  3. 打ち終わったら、次のことばへ。時間が終わったら結果を出す
// =========================================================

const timeText = document.getElementById('type_time');
const countText = document.getElementById('type_count');
const missText = document.getElementById('type_miss');
const doneText = document.getElementById('type_done');
const restText = document.getElementById('type_rest');
const meaningText = document.getElementById('type_meaning');
const card = document.querySelector('.type_card');
const input = document.getElementById('type_input');
const startButton = document.getElementById('type_start');
const bestText = document.getElementById('type_best');

const TIME = 30;
let best = 0;          // ベスト記録。ページを開いているあいだだけおぼえておく

// 打つことばと、その意味
const WORDS = [
  { word: 'html', meaning: 'ホームページの骨組みを書くことば' },
  { word: 'css', meaning: 'ホームページの見た目を決めることば' },
  { word: 'javascript', meaning: 'ホームページに動きをつけることば' },
  { word: 'function', meaning: '関数（ひとまとまりの処理）' },
  { word: 'const', meaning: 'あとから変えない入れ物（定数）' },
  { word: 'let', meaning: 'あとから変えられる入れ物（変数）' },
  { word: 'return', meaning: '関数の答えを返す' },
  { word: 'array', meaning: '配列（データをならべたもの）' },
  { word: 'object', meaning: 'オブジェクト（名前と値のセット）' },
  { word: 'string', meaning: '文字列' },
  { word: 'number', meaning: '数' },
  { word: 'boolean', meaning: 'true か false か' },
  { word: 'true', meaning: '正しい（はい）' },
  { word: 'false', meaning: 'まちがい（いいえ）' },
  { word: 'null', meaning: '何も入っていない' },
  { word: 'if', meaning: 'もし〜なら' },
  { word: 'else', meaning: 'そうでなければ' },
  { word: 'for', meaning: 'くり返す' },
  { word: 'while', meaning: '〜のあいだ、くり返す' },
  { word: 'console', meaning: '開発者ツールの画面（console.log）' },
  { word: 'document', meaning: 'ページ全体（document.getElementById）' },
  { word: 'window', meaning: 'ブラウザの画面' },
  { word: 'event', meaning: 'クリックなどの出来事' },
  { word: 'click', meaning: 'クリック' },
  { word: 'button', meaning: 'ボタン' },
  { word: 'input', meaning: '入力欄' },
  { word: 'style', meaning: '見た目' },
  { word: 'class', meaning: 'クラス（CSS で見た目をつける目印）' },
  { word: 'display', meaning: '表示のしかた（CSS）' },
  { word: 'margin', meaning: '外がわのすき間（CSS）' },
  { word: 'padding', meaning: '内がわのすき間（CSS）' },
  { word: 'git', meaning: 'ファイルの変更を記録するツール' },
  { word: 'commit', meaning: '変更を記録する（git）' },
  { word: 'push', meaning: 'GitHub に送る（git）' },
  { word: 'linux', meaning: 'サーバーでよく使う OS' },
  { word: 'python', meaning: 'AI やデータ分析でよく使うことば' },
  { word: 'java', meaning: '大きなシステムでよく使うことば' },
  { word: 'database', meaning: 'データベース（データをしまう場所）' },
  { word: 'server', meaning: 'サーバー（データを返すコンピューター）' },
  { word: 'browser', meaning: 'ホームページを見るソフト（Chrome など）' }
];

let current = null;     // 今のことば
let typed = 0;          // 今のことばを何文字打ったか
let count = 0;          // 正しく打った文字の合計
let miss = 0;
let left = TIME;
let timer = null;
let playing = false;

function showBest() {
  bestText.textContent = best;
}

// 打った文字と、まだの文字を分けて表示
function drawWord() {
  doneText.textContent = current.word.slice(0, typed);
  restText.textContent = current.word.slice(typed);
}

// 次のことば（同じことばが続かないように）
function nextWord() {
  let next = current;
  while (next === current) {
    next = WORDS[Math.floor(Math.random() * WORDS.length)];
  }
  current = next;
  typed = 0;
  meaningText.textContent = current.meaning;
  drawWord();
}

input.addEventListener('input', function () {
  if (!playing) { return; }
  const value = input.value.toLowerCase();

  // 打った文字が、ことばの始めと同じなら OK
  if (current.word.startsWith(value)) {
    if (value.length > typed) {
      count += value.length - typed;
      countText.textContent = count;
    }
    typed = value.length;
    drawWord();
    if (typed === current.word.length) {
      input.value = '';
      nextWord();
    }
  } else {
    // まちがい：入れた文字を消して、ミスを数える
    miss++;
    missText.textContent = miss;
    input.value = current.word.slice(0, typed);
    card.classList.remove('is_miss');
    void card.getBoundingClientRect();   // アニメーションをもう一度動かすため
    card.classList.add('is_miss');
  }
});

function end() {
  playing = false;
  clearInterval(timer);
  input.disabled = true;
  input.value = '';
  startButton.disabled = false;
  startButton.textContent = 'もう一回';

  doneText.textContent = count + '文字';
  restText.textContent = '';
  if (count > best) {
    best = count;
    meaningText.textContent = 'ベスト記録！ ミスは ' + miss + ' 回でした';
  } else {
    meaningText.textContent = 'おつかれさま！ ミスは ' + miss + ' 回でした';
  }
  showBest();
  startButton.focus();
}

function start() {
  count = 0;
  miss = 0;
  left = TIME;
  current = null;
  countText.textContent = '0';
  missText.textContent = '0';
  timeText.textContent = left;
  playing = true;
  input.disabled = false;
  input.value = '';
  input.placeholder = 'ここに打ってください（半角の英字で）';
  input.focus();
  startButton.disabled = true;
  nextWord();

  timer = setInterval(function () {
    left--;
    timeText.textContent = left;
    if (left <= 0) { end(); }
  }, 1000);
}

startButton.addEventListener('click', start);

showBest();
