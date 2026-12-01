// ボタンを取ってくる
const button = document.getElementById('mode_button');

// 今が黒モードかどうか（最初は白なので false）
let isDark = false;

// ボタンを押したときに動く処理
function changeMode() {
  if (isDark === false) {
    // 今は白 → 黒にする
    document.body.style.backgroundColor = 'black';
    document.body.style.color = 'white';
    button.textContent = '背景を白にする';
    isDark = true;
  } else {
    // 今は黒 → 白にする
    document.body.style.backgroundColor = 'white';
    document.body.style.color = 'black';
    button.textContent = '背景を黒にする';
    isDark = false;
  }
}

// ボタンがクリックされたら changeMode を動かす
button.addEventListener('click', changeMode);