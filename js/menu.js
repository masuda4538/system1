// ハンバーガーメニューの準備をする処理
// ヘッダーが読み込まれたあとに include.js から呼ばれる
function setupMenu() {
  // ボタンとメニューを取ってくる
  const menuButton = document.getElementById('menu_button');
  const navMenu = document.getElementById('nav_menu');

  // 今メニューが開いているかどうか
  let isOpen = false;

  // ボタンを押したときの処理
  function toggleMenu() {
    if (isOpen === false) {
      navMenu.classList.add('open');     // メニューを表示
      menuButton.textContent = '✕';      // ボタンを「閉じる」マークに
      isOpen = true;
    } else {
      navMenu.classList.remove('open');  // メニューを隠す
      menuButton.textContent = '☰';
      isOpen = false;
    }
  }

  menuButton.addEventListener('click', toggleMenu);
}
