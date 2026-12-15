// =========================================================
// BMI計算
//  BMI = 体重(kg) ÷ 身長(m) ÷ 身長(m)
//  判定は、日本肥満学会の基準（18.5・25・30・35・40 で区切る）
// =========================================================

const heightInput = document.getElementById('bmi_height');
const weightInput = document.getElementById('bmi_weight');
const valueText = document.getElementById('bmi_value');
const judgeText = document.getElementById('bmi_judge');
const stdText = document.getElementById('bmi_std');
const marker = document.getElementById('bmi_marker');
const segments = document.querySelectorAll('.bmi_seg');

// 判定の表：「この数より小さければ、この判定」
const LEVELS = [
  { max: 18.5, key: 'low', name: '低体重' },
  { max: 25, key: 'normal', name: 'ふつう体重' },
  { max: 30, key: 'o1', name: '肥満（1度）' },
  { max: 35, key: 'o2', name: '肥満（2度）' },
  { max: 40, key: 'o3', name: '肥満（3度）' },
  { max: Infinity, key: 'o4', name: '肥満（4度）' }
];

// メーターの左はし・右はしの BMI
const GAUGE_MIN = 15;
const GAUGE_MAX = 45;

function calc() {
  const cm = Number(heightInput.value);
  const kg = Number(weightInput.value);

  // ありえない数のときは計算しない
  if (!cm || !kg || cm < 50 || cm > 250 || kg < 10 || kg > 300) {
    valueText.textContent = '--';
    judgeText.textContent = '身長（50〜250cm）と体重（10〜300kg）を入れてください';
    stdText.textContent = '--';
    segments.forEach(function (s) { s.classList.remove('is_now'); });
    marker.style.opacity = '0';
    return;
  }

  const m = cm / 100;                 // cm を m に直す
  const bmi = kg / (m * m);
  valueText.textContent = bmi.toFixed(1);   // 小数第1位まで

  // 表を上から見ていって、最初に当てはまったものが判定
  let level = LEVELS[LEVELS.length - 1];
  for (let i = 0; i < LEVELS.length; i++) {
    if (bmi < LEVELS[i].max) {
      level = LEVELS[i];
      break;
    }
  }
  judgeText.textContent = level.name;
  segments.forEach(function (s) {
    s.classList.toggle('is_now', s.dataset.seg === level.key);
  });

  // ▼ の場所（メーターの外に出ないようにする）
  let rate = (bmi - GAUGE_MIN) / (GAUGE_MAX - GAUGE_MIN);
  rate = Math.min(Math.max(rate, 0), 1);
  marker.style.setProperty('--at', (rate * 100) + '%');
  marker.style.opacity = '1';

  // 標準体重（BMI が 22 になる体重）
  stdText.textContent = (22 * m * m).toFixed(1);
}

heightInput.addEventListener('input', calc);
weightInput.addEventListener('input', calc);

calc();
