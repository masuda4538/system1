// ボタンを取ってくる
const button = document.getElementById('mode_button');

// 今が黒モードかどうか（最初は白なので false）
let isDark = false;

// ボタンを押したときに動く処理
function changeMode() {
  if (isDark === false) {
    document.body.classList.add('dark');      // darkクラスを付ける
    button.textContent = '背景を白にする';
    isDark = true;
  } else {
    document.body.classList.remove('dark');   // darkクラスを外す
    button.textContent = '背景を黒にする';
    isDark = false;
  }
}

// ボタンがクリックされたら changeMode を動かす
button.addEventListener('click', changeMode);