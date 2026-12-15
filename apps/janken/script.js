// =========================================================
// じゃんけん
//  ・猫と：手をえらぶ → 「じゃん・けん・ぽん！」→ 猫の手を Math.random() で決める
//  ・ふたりで：1P がえらぶ（手はかくしておく）→ 2P がえらぶ → 同時に出す
//  勝ち負けを決めて、成績（と猫の顔）を変える
// =========================================================

const box = document.querySelector('.jk');
const youHand = document.getElementById('jk_you');
const catHand = document.getElementById('jk_cat');
const message = document.getElementById('jk_message');
const choiceButtons = document.querySelectorAll('.jk_choice');
const handTemplate = document.getElementById('jk_hands');
const catFace = catHand.querySelector('.jk_cat');   // 最初に入っている猫の顔
const vsButtons = document.querySelectorAll('.app_vs_btn');

const HANDS = ['rock', 'scissors', 'paper'];
const NAMES = { rock: 'グー', scissors: 'チョキ', paper: 'パー' };

// 勝ち負けの表：「左の手」が「右の手」に勝つ
const WINS = { rock: 'scissors', scissors: 'paper', paper: 'rock' };

const score = { win: 0, draw: 0, lose: 0 };
let vs = 'cat';          // 'cat'（猫と）か 'two'（ふたりで）
let firstHand = null;    // ふたりのとき：1P がえらんだ手（2P がえらぶまで、かくしておく）

// 手の絵を、template からコピーしてくる
function handImage(hand) {
  return handTemplate.content.querySelector('[data-hand="' + hand + '"] svg').cloneNode(true);
}

// 猫の顔を変える（normal / happy / sad）
function setFace(face) {
  catHand.dataset.face = face;
}

// 成績を書きかえる
function drawScore() {
  document.getElementById('jk_win').textContent = score.win;
  document.getElementById('jk_draw').textContent = score.draw;
  document.getElementById('jk_lose').textContent = score.lose;
}

// 少し待つ（「じゃん」「けん」の間をつくる）
function wait(ms) {
  return new Promise(function (resolve) {
    setTimeout(resolve, ms);
  });
}

// 手を出す前の、まっさらな状態にする
function resetHands() {
  youHand.classList.remove('is_winner', 'is_pop');
  catHand.classList.remove('is_winner', 'is_pop');
  youHand.innerHTML = '<span class="jk_q">?</span>';
  catHand.innerHTML = '';
  if (vs === 'cat') {
    catHand.appendChild(catFace);   // 猫は顔だけにもどす
    setFace('normal');
  } else {
    catHand.innerHTML = '<span class="jk_q">?</span>';
  }
}

// 勝負する（left：左の人の手、right：右の人の手）
async function play(left, right) {
  // 勝負のあいだは、ボタンを押せないようにする
  choiceButtons.forEach(function (b) { b.disabled = true; });
  resetHands();

  box.classList.add('is_shaking');
  message.textContent = 'じゃん…';
  await wait(450);
  message.textContent = 'けん…';
  await wait(450);
  box.classList.remove('is_shaking');

  // おたがいの手を出す（猫と勝負するときは、猫の手のすみに小さく猫の顔）
  youHand.innerHTML = '';
  youHand.appendChild(handImage(left));
  catHand.innerHTML = '';
  catHand.appendChild(handImage(right));
  if (vs === 'cat') {
    const smallFace = catFace.cloneNode(true);
    smallFace.classList.add('jk_cat_small');
    catHand.appendChild(smallFace);
  }
  youHand.classList.add('is_pop');
  catHand.classList.add('is_pop');

  // 勝ち負けを決める
  const leftName = vs === 'cat' ? 'あなた' : '1P';
  const rightName = vs === 'cat' ? '猫' : '2P';
  let text = 'ぽん！ ';
  if (left === right) {
    score.draw++;
    text += 'あいこ！もう一回！';
    setFace('normal');
  } else if (WINS[left] === right) {
    score.win++;
    text += leftName + 'の勝ち！';
    youHand.classList.add('is_winner');
    setFace('sad');
  } else {
    score.lose++;
    text += rightName + 'の勝ち！';
    catHand.classList.add('is_winner');
    setFace('happy');
  }
  message.textContent = text + '（' + NAMES[left] + ' と ' + NAMES[right] + '）';
  drawScore();

  choiceButtons.forEach(function (b) { b.disabled = false; });
}

choiceButtons.forEach(function (button) {
  button.addEventListener('click', function () {
    const hand = button.dataset.hand;

    if (vs === 'cat') {
      // 猫の手をランダムに決める（0, 1, 2 のどれか）
      play(hand, HANDS[Math.floor(Math.random() * 3)]);
      return;
    }

    // ふたりで：1人目は手をかくしておき、2人目がえらんだら勝負
    if (firstHand === null) {
      firstHand = hand;
      resetHands();
      youHand.innerHTML = '<span class="jk_q">✓</span>';   // えらんだことだけ分かるように
      message.textContent = '2Pの番です（1Pは見ないでね）';
    } else {
      const left = firstHand;
      firstHand = null;
      play(left, hand).then(function () {
        // 結果を少し見せてから、次の番を出す（その前に1Pがえらんだら、何もしない）
        setTimeout(function () {
          if (vs === 'two' && firstHand === null) {
            message.textContent = '1Pの番です（2Pは見ないでね）';
          }
        }, 1800);
      });
    }
  });
});

// 最初のメッセージ
function firstMessage() {
  message.textContent = vs === 'cat' ? '出す手をえらんでね！' : '1Pの番です（2Pは見ないでね）';
}

// あそび方の切りかえ（成績もリセット）
vsButtons.forEach(function (button) {
  button.addEventListener('click', function () {
    vs = button.dataset.vs;
    vsButtons.forEach(function (b) { b.setAttribute('aria-pressed', String(b === button)); });
    const two = vs === 'two';
    document.getElementById('jk_who_you').textContent = two ? '1P' : 'あなた';
    document.getElementById('jk_who_cat').textContent = two ? '2P' : '黒猫';
    document.getElementById('jk_win_label').textContent = two ? '1Pの勝ち' : 'かち';
    document.getElementById('jk_lose_label').textContent = two ? '2Pの勝ち' : 'まけ';
    firstHand = null;
    score.win = 0;
    score.draw = 0;
    score.lose = 0;
    drawScore();
    resetHands();
    firstMessage();
  });
});

// 成績をリセット
document.getElementById('jk_reset').addEventListener('click', function () {
  score.win = 0;
  score.draw = 0;
  score.lose = 0;
  firstHand = null;
  drawScore();
  resetHands();
  firstMessage();
});

setFace('normal');
drawScore();
