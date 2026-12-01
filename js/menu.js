// ハンバーガーメニューの準備をする処理
// ヘッダーが読み込まれたあとに include.js から呼ばれる
function setupMenu() {
  // ボタンとメニューを取ってくる
  const menuButton = document.getElementById('menu_button');
  const navMenu = document.getElementById('nav_menu');

  // 今メニューが開いているかどうか
  let isOpen = false;

  // メニューを開く
  function openMenu() {
    navMenu.classList.add('open');             // メニューを表示（CSSでふわっと出る）
    menuButton.classList.add('is_open');       // ☰ を ✕ の形にする（CSSで変形）
    menuButton.setAttribute('aria-expanded', 'true');
    menuButton.setAttribute('aria-label', 'メニューを閉じる');
    document.documentElement.classList.add('menu_open');   // うしろのページをスクロールさせない
    isOpen = true;
  }

  // メニューを閉じる
  function closeMenu() {
    navMenu.classList.remove('open');
    menuButton.classList.remove('is_open');
    menuButton.setAttribute('aria-expanded', 'false');
    menuButton.setAttribute('aria-label', 'メニューを開く');
    document.documentElement.classList.remove('menu_open');
    isOpen = false;
  }

  // ボタンを押したときの処理
  function toggleMenu() {
    if (isOpen === false) {
      openMenu();
    } else {
      closeMenu();
    }
  }

  menuButton.addEventListener('click', toggleMenu);

  // メニューの外（暗くなった所）を押したら閉じる
  document.addEventListener('click', function (event) {
    if (isOpen === false) {
      return;
    }
    // 暗くなった所（メニューより右側）を押したら閉じる
    const navRight = navMenu.getBoundingClientRect().right;
    if (event.clientX > navRight && !menuButton.contains(event.target)) {
      closeMenu();
    }
  });

  // メニューの中のリンクを押したら閉じる
  const links = navMenu.querySelectorAll('a');   // メニューの中の <a> を全部取ってくる
  links.forEach(function (link) {                 // 1つずつ順番に処理する
    link.addEventListener('click', closeMenu);
  });
}

// 今いるページのリンクに印を付ける処理
function markCurrentPage() {
  // 今のページのファイル名を取り出す（例："about.html"）
  let currentPage = location.pathname.split('/').pop();

  // ファイル名がない（"/" で終わる）ときは index.html とみなす
  if (currentPage === '') {
    currentPage = 'index.html';
  }

  const links = document.querySelectorAll('#nav_menu a');
  links.forEach(function (link) {
    if (link.getAttribute('href') === currentPage) {
      link.classList.add('is_current');
      link.setAttribute('aria-current', 'page');   // 読み上げソフトに「今のページ」と伝える
    }
  });
}
