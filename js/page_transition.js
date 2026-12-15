// =========================================================
// ページ移動のアニメーション
//  サイトの中のページへのリンクを押すと、押した場所から円が広がって画面をおおい、
//  まんなかに「どこへ移動するか」（ページの名前）を表示してから、次のページへ移動する。
//  次のページでは、同じ場所へ向かって円が小さくなり、中身が見えてくる（各ページの <head> の小さな script と body.css）
// =========================================================

// ページのファイル名と、表示する名前（日本語・英語）
const PAGE_NAMES = {
  'index.html': ['ホーム', 'HOME'],
  'about.html': ['自己紹介', 'ABOUT'],
  'engineer.html': ['エンジニアとして', 'AS AN ENGINEER'],
  'works.html': ['作成物', 'WORKS']
};

// リンクから「どこへ移動するか」を調べる
//  例：about.html → 「自己紹介」／engineer.html#skills（目次）→ 「エンジニアとして」＋「使える言語・技術」
function getDestination(link) {
  let file = link.pathname.split('/').pop();
  if (file === '') {
    file = 'index.html';
  }

  let title = link.textContent.trim();
  let sub = '';
  if (link.dataset.pageName !== undefined) {
    // リンクに data-page-name="電卓" のように書いてあれば、その名前を使う（作成物のアプリなど）
    title = link.dataset.pageName;
    sub = link.dataset.pageSub || '';
  } else if (PAGE_NAMES[file] !== undefined) {
    title = PAGE_NAMES[file][0];
    sub = PAGE_NAMES[file][1];
  }

  // #roadmap のように、ページの中の場所まで決まっているリンクは、その場所の名前も出す
  let section = '';
  if (link.hash !== '' && link.hash !== '#top' && link.dataset.pageName === undefined) {
    const copy = link.cloneNode(true);
    copy.querySelectorAll('.toc_no, svg').forEach(function (el) {
      el.remove();                 // 目次の番号（01 など）や矢印のアイコンは除く
    });
    section = copy.textContent.trim();
  }

  return { title: title, sub: sub, section: section };
}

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

    // どこへ移動するか
    const dest = getDestination(link);

    // 次のページに、押した場所と、移動先の名前を伝える
    sessionStorage.setItem('page_wipe', JSON.stringify({
      x: Math.round(x), y: Math.round(y), r: r, title: dest.title
    }));

    // 円を作る。まんなかに移動先の名前を出す
    const wipe = document.createElement('div');
    wipe.className = 'page_wipe';
    wipe.setAttribute('aria-hidden', 'true');
    wipe.style.setProperty('--wipe-x', x + 'px');
    wipe.style.setProperty('--wipe-y', y + 'px');
    wipe.style.setProperty('--wipe-r', r + 'px');

    const label = document.createElement('div');
    label.className = 'page_wipe_label';
    label.innerHTML =
      '<span class="page_wipe_sub"></span>' +
      '<span class="page_wipe_title"></span>' +
      '<span class="page_wipe_section"></span>';
    label.querySelector('.page_wipe_sub').textContent = dest.sub;      // textContent なら、文字がそのまま出る（安全）
    label.querySelector('.page_wipe_title').textContent = dest.title;
    if (dest.section !== '') {
      label.querySelector('.page_wipe_section').textContent = '→ ' + dest.section;
    }
    wipe.appendChild(label);

    document.body.appendChild(wipe);
    void wipe.offsetWidth;          // ブラウザに一度計算させてから広げる（アニメーションさせるための小技）
    wipe.classList.add('is_open');

    // 円が広がって、名前が読めるくらいの時間（0.9秒）がたったら、次のページへ
    setTimeout(function () {
      location.href = link.href;
    }, 900);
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
