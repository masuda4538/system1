// 部品（ヘッダー・フッター・目次・プロフィール）を読み込んで、入れ物に入れる処理
async function loadParts() {
  // ヘッダーを読み込む
  const headerResponse = await fetch('parts/header.html');
  document.getElementById('site_header').innerHTML = await headerResponse.text();

  // フッターを読み込む
  const footerResponse = await fetch('parts/footer.html');
  document.getElementById('site_footer').innerHTML = await footerResponse.text();

  // 目次を読み込む（目次の入れ物があるページだけ）
  const tocBox = document.getElementById('site_toc');
  if (tocBox !== null) {
    const tocResponse = await fetch('parts/toc.html');
    tocBox.innerHTML = await tocResponse.text();
    setupToc();        // toc.js
  }

  // プロフィールを読み込む（プロフィールの入れ物があるページだけ）
  const profileBox = document.getElementById('site_profile');
  if (profileBox !== null) {
    const profileResponse = await fetch('parts/profile.html');
    profileBox.innerHTML = await profileResponse.text();
  }

  // 部品が入ったあとで、ボタンの準備をする
  setupModeButton();   // mode_button.js
  setupMenu();         // menu.js
  markCurrentPage();   // menu.js
}

loadParts();
