// =========================================================
// じゃんけん
//  1. 手をえらぶ → 2. 「じゃん・けん・ぽん！」→ 3. 猫の手を Math.random() で決める
//  4. 勝ち負けを決めて、成績と猫の顔を変える
// =========================================================

const box = document.querySelector('.jk');
const youHand = document.getElementById('jk_you');
const catHand = document.getElementById('jk_cat');
const message = document.getElementById('jk_message');
const choiceButtons = document.querySelectorAll('.jk_choice');
const handTemplate = document.getElementById('jk_hands');
const catFace = catHand.querySelector('.jk_cat');   // 最初に入っている猫の顔

const HANDS = ['rock', 'scissors', 'paper'];
const NAMES = { rock: 'グー', scissors: 'チョキ', paper: 'パー' };

// 勝ち負けの表：「左の手」が「右の手」に勝つ
const WINS = { rock: 'scissors', scissors: 'paper', paper: 'rock' };

const score = { win: 0, draw: 0, lose: 0 };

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

// 勝負する
async function play(you) {
  // 勝負のあいだは、ボタンを押せないようにする
  choiceButtons.forEach(function (b) { b.disabled = true; });
  youHand.classList.remove('is_winner', 'is_pop');
  catHand.classList.remove('is_winner', 'is_pop');

  // 猫は顔だけにもどす
  catHand.innerHTML = '';
  catHand.appendChild(catFace);
  setFace('normal');
  youHand.innerHTML = '<span class="jk_q">?</span>';

  box.classList.add('is_shaking');
  message.textContent = 'じゃん…';
  await wait(450);
  message.textContent = 'けん…';
  await wait(450);
  box.classList.remove('is_shaking');

  // 猫の手をランダムに決める（0, 1, 2 のどれか）
  const cat = HANDS[Math.floor(Math.random() * 3)];

  // おたがいの手を出す（猫の手のすみに、小さく猫の顔）
  youHand.innerHTML = '';
  youHand.appendChild(handImage(you));
  catHand.innerHTML = '';
  catHand.appendChild(handImage(cat));
  const smallFace = catFace.cloneNode(true);
  smallFace.classList.add('jk_cat_small');
  catHand.appendChild(smallFace);
  youHand.classList.add('is_pop');
  catHand.classList.add('is_pop');

  // 勝ち負けを決める
  let text = 'ぽん！ ';
  if (you === cat) {
    score.draw++;
    text += 'あいこ！もう一回！';
    setFace('normal');
  } else if (WINS[you] === cat) {
    score.win++;
    text += 'あなたの勝ち！';
    youHand.classList.add('is_winner');
    setFace('sad');
  } else {
    score.lose++;
    text += '猫の勝ち！';
    catHand.classList.add('is_winner');
    setFace('happy');
  }
  message.textContent = text + '（' + NAMES[you] + ' と ' + NAMES[cat] + '）';
  drawScore();

  choiceButtons.forEach(function (b) { b.disabled = false; });
}

choiceButtons.forEach(function (button) {
  button.addEventListener('click', function () {
    play(button.dataset.hand);
  });
});

// 成績をリセット
document.getElementById('jk_reset').addEventListener('click', function () {
  score.win = 0;
  score.draw = 0;
  score.lose = 0;
  drawScore();
  message.textContent = '出す手をえらんでね！';
});

setFace('normal');
drawScore();
