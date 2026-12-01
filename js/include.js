// 部品を読み込んで、入れ物に入れる処理
async function loadParts() {
  // ヘッダーを読み込む
  const headerResponse = await fetch('parts/header.html');
  document.getElementById('site_header').innerHTML = await headerResponse.text();

  // フッターを読み込む
  const footerResponse = await fetch('parts/footer.html');
  document.getElementById('site_footer').innerHTML = await footerResponse.text();

  // 部品が入ったあとで、ボタンの準備をする
  setupModeButton();
  setupMenu();
}

loadParts();