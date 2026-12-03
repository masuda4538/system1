// =========================================================
// ページ移動のアニメーション
//  サイトの中のページへのリンクを押すと、押した場所から円が広がって画面をおおい、
//  そのあとで次のページへ移動する。
//  次のページでは、同じ場所へ向かって円が小さくなり、中身が見えてくる（各ページの <head> の小さな script と body.css）
// =========================================================

function setupPageTransition() {
  // 動きを減らす設定の人には、アニメーションしない
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return;
  }

  // ヘッダーのリンクは後から読み込まれるので、ページ全体でクリックを見張る
  document.addEventListener('click', function (event) {
    const link = event.target.closest('a');
    if (link === null) {
      return;
    }

    // ほかの処理がすでに止めたクリック（目次でのページ内スクロールなど）は、何もしない
    if (event.defaultPrevented) {
      return;
    }

    // アニメーションしないリンク：新しいタブで開く・ページ内の移動（#〜）・ほかのサイト・
    // Ctrl や Shift を押しながらのクリック
    const href = link.getAttribute('href');
    if (
      link.target === '_blank' ||
      href === null ||
      href.startsWith('#') ||
      link.origin !== location.origin ||
      event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0
    ) {
      return;
    }

    event.preventDefault();   // すぐには移動しない

    // 円の中心：押した場所（キーボードで押したときはリンクのまんなか）
    let x = event.clientX;
    let y = event.clientY;
    if (x === 0 && y === 0) {
      const rect = link.getBoundingClientRect();
      x = rect.left + rect.width / 2;
      y = rect.top + rect.height / 2;
    }

    // 画面のいちばん遠い角まで届く大きさ
    const r = Math.ceil(Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    ));

    // 次のページに、押した場所を伝える
    sessionStorage.setItem('page_wipe', JSON.stringify({ x: Math.round(x), y: Math.round(y), r: r }));

    // 円を作って、広げる
    const wipe = document.createElement('div');
    wipe.className = 'page_wipe';
    wipe.style.setProperty('--wipe-x', x + 'px');
    wipe.style.setProperty('--wipe-y', y + 'px');
    wipe.style.setProperty('--wipe-r', r + 'px');
    document.body.appendChild(wipe);
    void wipe.offsetWidth;          // ブラウザに一度計算させてから広げる（アニメーションさせるための小技）
    wipe.classList.add('is_open');

    // 広がりきったら次のページへ（念のため、0.7秒たったら必ず移動）
    let moved = false;
    function go() {
      if (moved) { return; }
      moved = true;
      location.href = link.href;
    }
    wipe.addEventListener('transitionend', go);
    setTimeout(go, 700);
  });

  // 「戻る」ボタンで戻ってきたとき、画面をおおった円が残っていたら消す
  window.addEventListener('pageshow', function (event) {
    if (event.persisted) {
      document.querySelectorAll('.page_wipe').forEach(function (wipe) {
        wipe.remove();
      });
    }
  });
}

setupPageTransition();
