// 背景の白黒切り替えの準備をする処理
// ヘッダーが読み込まれたあとに include.js から呼ばれる
function setupModeButton() {
  // ボタンを取ってくる
  const button = document.getElementById('mode_button');

  // 今が黒モードかどうか
  let isDark = false;

  // 黒モードにする処理
  // （色やアイコンの切り替えは、CSS の body.dark がやってくれる）
  function setDark() {
    document.body.classList.add('dark');
    button.setAttribute('aria-label', '背景を白にする');   // 読み上げ用の説明を変える
    isDark = true;
    localStorage.setItem('mode', 'dark');    // 「黒」とメモしておく
    setNekoNight(true);                      // 猫たちも夜にする（neko.js）
  }

  // 白モードにする処理
  function setLight() {
    document.body.classList.remove('dark');
    button.setAttribute('aria-label', '背景を黒にする');
    isDark = false;
    localStorage.setItem('mode', 'light');   // 「白」とメモしておく
    setNekoNight(false);                     // 猫たちを昼にもどす（neko.js）
  }

  // ボタンを押したときに動く処理
  function changeMode() {
    if (isDark === false) {
      setDark();
    } else {
      setLight();
    }
  }

  // ボタンがクリックされたら changeMode を動かす
  button.addEventListener('click', changeMode);

  // ページを開いたときに、前回のメモを見る
  if (localStorage.getItem('mode') === 'dark') {
    setDark();
  }
}
