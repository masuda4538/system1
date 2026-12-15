// =========================================================
// サイト全体の目次（PCのときだけ表示）
//  ・スクロールした位置を調べて、いま読んでいる項目に印（肉球）をつける
//  ・このページの項目を押したら、その場所までなめらかにスクロールする
//  ・別のページの項目を押したら、そのページへ移動する（ふつうのリンク）
//  ※ 目次の中身は parts/toc.html。読み込んだあとに include.js が setupToc() を呼ぶ
// =========================================================

// 「/system1/」と「/system1/index.html」を同じページとして扱うため、最後の index.html を取る
function pagePath(url) {
  return url.pathname.replace(/index\.html$/, '');
}

function setupToc() {
  const toc = document.querySelector('.toc');
  if (toc === null) {
    return;
  }

  const paw = toc.querySelector('.toc_paw');
  const bar = toc.querySelector('.toc_progress_bar');
  const here = pagePath(location);

  // このページの項目だけを集める（移動先の場所もいっしょに）
  const links = [];
  const targets = [];
  toc.querySelectorAll('.toc_link').forEach(function (link) {
    if (pagePath(link) !== here) {
      return;   // 別のページの項目
    }
    const target = document.getElementById(link.hash.slice(1));
    if (target !== null) {
      links.push(link);
      targets.push(target);
    }
  });

  // 見ていないページのまとまりを、少しうすくする
  toc.querySelectorAll('.toc_page').forEach(function (page) {
    const pageLink = page.querySelector('.toc_page_link');
    if (pagePath(pageLink) !== here) {
      page.classList.add('is_other');
    }
  });

  // 押した項目の番号（-1 は「なし」）
  // ページの終わり近くの項目は、そこまでスクロールしきれないことがあるので、
  // 自分でスクロールするまでは、押した項目に印をつけておく
  let pinned = -1;

  // 別のページから #skills などつきで来たときも、その項目に印をつける
  links.forEach(function (link, i) {
    if (link.hash === location.hash) {
      pinned = i;
    }
  });

  // このページの項目を押したとき：ページを読み直さずに、その場所までスクロール
  links.forEach(function (link, i) {
    link.addEventListener('click', function (event) {
      event.preventDefault();
      pinned = i;
      // 作成物の項目のように、タブでかくれている所なら、そのタブにしてから動く（js/works_filter.js）
      const goTo = (window.showTocTarget && window.showTocTarget(targets[i])) || targets[i];
      goTo.scrollIntoView({ block: 'start' });   // なめらかさは CSS の scroll-behavior: smooth
      history.replaceState(null, '', link.hash);        // アドレスの最後を #roadmap などにする
      requestUpdate();
    });
  });

  // マウスホイール・指・キーボードで自分でスクロールしはじめたら、押した項目の印をやめる
  function unpin() {
    if (pinned !== -1) {
      pinned = -1;
      requestUpdate();
    }
  }
  window.addEventListener('wheel', unpin, { passive: true });
  window.addEventListener('touchstart', unpin, { passive: true });
  window.addEventListener('keydown', unpin);

  let lastIndex = -1;      // 前に印をつけていた項目の番号
  let waiting = false;     // 次の描画まで待っているかどうか

  function update() {
    waiting = false;

    // 目次が表示されていない（スマホ・タブレット）ときは何もしない
    if (toc.offsetParent === null || links.length === 0) {
      return;
    }

    // 「読んでいる線」：ふだんは画面の上から35%の位置
    let line = window.innerHeight * 0.35;

    // ページの終わりが近づいたら、線を下へずらしていく
    // （短いページでも、最後のほうの項目までちゃんと印がつくように）
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const rest = maxScroll - window.scrollY;   // 残りのスクロール量
    const near = window.innerHeight * 0.5;
    if (rest < near) {
      line = line + (window.innerHeight - line) * (1 - rest / near);
    }

    // 1. いま読んでいる項目：頭が「読んでいる線」より上に来ている、いちばん下の項目
    let current = 0;
    targets.forEach(function (target, i) {
      if (target.hidden) {
        return;   // タブでかくれている項目は、くらべない
      }
      if (target.getBoundingClientRect().top <= line) {
        current = i;
      }
    });

    if (pinned !== -1) {
      current = pinned;
    }

    links.forEach(function (link, i) {
      if (i === current) {
        link.classList.add('is_active');
        link.setAttribute('aria-current', 'true');
      } else {
        link.classList.remove('is_active');
        link.removeAttribute('aria-current');
      }
    });

    // 2. 肉球の印を、いまの項目の横まで動かす
    const activeLink = links[current];
    const y = activeLink.offsetTop + activeLink.offsetHeight / 2 - paw.getBoundingClientRect().height / 2;
    paw.style.setProperty('--paw-y', y + 'px');

    // 上の項目に戻ったときは、肉球を上向きにする
    if (lastIndex !== -1 && current !== lastIndex) {
      paw.classList.toggle('is_up', current < lastIndex);
    }

    // 目次が長くて画面に入りきらないとき：いまの項目が見えるように、目次の中だけをスクロールする
    if (current !== lastIndex && toc.scrollHeight > toc.clientHeight) {
      const linkBox = activeLink.getBoundingClientRect();
      const tocBox = toc.getBoundingClientRect();
      if (linkBox.top < tocBox.top + 80 || linkBox.bottom > tocBox.bottom - 80) {
        toc.scrollTo({ top: toc.scrollTop + (linkBox.top - tocBox.top) - toc.clientHeight / 2, behavior: 'smooth' });
      }
    }
    lastIndex = current;
    toc.classList.add('has_active');

    // 3. 読んだ割合のバー（ページ全体のうち、どこまでスクロールしたか）
    let progress = 1;
    if (maxScroll > 0) {
      progress = Math.min(Math.max(window.scrollY / maxScroll, 0), 1);   // 0〜1 の間におさめる
    }
    bar.style.transform = 'scaleX(' + progress + ')';
  }

  // スクロールのたびに何回も計算しないよう、画面を描きかえる直前に1回だけ計算する
  function requestUpdate() {
    if (waiting) {
      return;
    }
    waiting = true;
    requestAnimationFrame(update);
  }

  window.addEventListener('scroll', requestUpdate, { passive: true });
  window.addEventListener('resize', requestUpdate);
  window.addEventListener('load', requestUpdate);   // 文字や画像を読み込み終わると位置が変わるので、もう一度
  update();
}
