// =========================================================
// 割り勘計算
//  合計金額 ÷ 人数 を、えらんだ単位（100円など）でまとめる
//  ・切り上げ（Math.ceil）… 全員が少し多めに払う → おつりが出る
//  ・切り捨て（Math.floor）… 足りない分は、幹事が多めに払う
// =========================================================

const totalInput = document.getElementById('wari_total');
const peopleOut = document.getElementById('wari_people');
const minusButton = document.getElementById('wari_minus');
const plusButton = document.getElementById('wari_plus');
const unitButtons = document.querySelectorAll('.wari_unit');
const eachText = document.getElementById('wari_each');
const noteText = document.getElementById('wari_note');
const subText = document.getElementById('wari_sub');

let people = 4;
let unit = 100;

// 3けたごとに「,」を入れる（3000 → 3,000）
function yen(n) {
  return n.toLocaleString('ja-JP');
}

function calc() {
  const total = Math.floor(Number(totalInput.value));
  peopleOut.textContent = people;
  minusButton.disabled = people <= 1;
  plusButton.disabled = people >= 99;

  // 金額が入っていない・マイナスのときは計算しない
  if (!total || total < 0) {
    eachText.textContent = '0';
    noteText.textContent = '合計金額を入れてください';
    subText.textContent = '';
    return;
  }

  const exact = total / people;                         // ぴったり割った金額（小数になることもある）
  const up = Math.ceil(exact / unit) * unit;            // 単位で切り上げ
  const down = Math.floor(exact / unit) * unit;         // 単位で切り捨て

  eachText.textContent = yen(up);

  if (up * people === total) {
    noteText.textContent = 'ちょうど割り切れます';
    subText.textContent = '';
    return;
  }

  const change = up * people - total;                   // 集めすぎた分（おつり）
  noteText.textContent = '全員 ' + yen(up) + '円 → ' + yen(change) + '円 あまります';

  // 幹事が多めに払うやり方（2人以上のとき）
  if (people >= 2 && down > 0) {
    const leader = total - down * (people - 1);
    subText.textContent = 'または：' + (people - 1) + '人が ' + yen(down) + '円、幹事が ' + yen(leader) + '円';
  } else {
    subText.textContent = '';
  }
}

minusButton.addEventListener('click', function () {
  if (people > 1) { people = people - 1; }
  calc();
});

plusButton.addEventListener('click', function () {
  if (people < 99) { people = people + 1; }
  calc();
});

unitButtons.forEach(function (button) {
  button.addEventListener('click', function () {
    unit = Number(button.dataset.unit);
    unitButtons.forEach(function (b) {
      b.setAttribute('aria-pressed', String(b === button));
    });
    calc();
  });
});

// 金額を入れるたびに計算しなおす
totalInput.addEventListener('input', calc);

calc();
