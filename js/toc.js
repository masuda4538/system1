// =========================================================
// 目次（PCのときだけ表示）
//  ・スクロールした位置を調べて、いま読んでいる項目に印（肉球）をつける
//  ・項目を押したときの移動は、HTML のリンク（href="#roadmap" など）と
//    CSS の scroll-behavior: smooth がやってくれる
// =========================================================

function setupToc() {
  const toc = document.querySelector('.toc');
  if (toc === null) {
    return;   // 目次がないページでは何もしない
  }

  const links = Array.from(toc.querySelectorAll('.toc_link'));
  const subLinks = Array.from(toc.querySelectorAll('.toc_sub_link'));
  const paw = toc.querySelector('.toc_paw');
  const bar = toc.querySelector('.toc_progress_bar');

  // リンクの href（#roadmap など）から、移動先の場所を見つけておく
  const sections = links.map(function (link) {
    return document.querySelector(link.getAttribute('href'));
  });
  const cards = subLinks.map(function (link) {
    return document.querySelector(link.getAttribute('href'));
  });

  let lastIndex = -1;      // 前に印をつけていた項目の番号
  let waiting = false;     // 次の描画まで待っているかどうか

  function update() {
    waiting = false;

    // 目次が表示されていない（スマホ・タブレット）ときは何もしない
    if (toc.offsetParent === null) {
      return;
    }

    // 「読んでいる線」：ふだんは画面の上から35%の位置
    let line = window.innerHeight * 0.35;

    // ページの終わりが近づいたら、線を下へずらしていく
    // （短いページでも、最後のほうの項目までちゃんと印がつくように）
    const rest = document.documentElement.scrollHeight - window.innerHeight - window.scrollY;   // 残りのスクロール量
    const near = window.innerHeight * 0.5;
    if (rest < near) {
      line = line + (window.innerHeight - line) * (1 - rest / near);
    }
    const atBottom = rest <= 2;

    // 1. いま読んでいる項目：頭が「読んでいる線」より上に来ている、いちばん下の項目
    let current = -1;
    sections.forEach(function (section, i) {
      if (section.getBoundingClientRect().top <= line) {
        current = i;
      }
    });
    // ページのいちばん下まで来たら、最後の項目にする
    if (atBottom) {
      current = sections.length - 1;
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
    if (current >= 0) {
      const link = links[current];
      const y = link.offsetTop + link.offsetHeight / 2 - paw.getBoundingClientRect().height / 2;
      paw.style.setProperty('--paw-y', y + 'px');

      // 上の項目に戻ったときは、肉球を上向きにする
      if (lastIndex !== -1 && current !== lastIndex) {
        paw.classList.toggle('is_up', current < lastIndex);
      }
      toc.classList.add('has_active');
    } else {
      toc.classList.remove('has_active');
    }
    lastIndex = current;

    // 3. 小さい項目（学んだことのカード）：画面に見えているものを濃くする
    subLinks.forEach(function (link, i) {
      const rect = cards[i].getBoundingClientRect();
      const visible = rect.top < window.innerHeight * 0.8 && rect.bottom > window.innerHeight * 0.3;
      link.classList.toggle('is_visible', visible);
    });

    // 4. 読んだ割合のバー（最初の項目の頭 〜 最後の項目のおわり）
    const start = sections[0].getBoundingClientRect().top;
    const end = sections[sections.length - 1].getBoundingClientRect().bottom;
    let progress = (line - start) / (end - start);
    if (atBottom) {
      progress = 1;
    }
    progress = Math.min(Math.max(progress, 0), 1);   // 0〜1 の間におさめる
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

setupToc();
