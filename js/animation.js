// =========================================================
// アニメーション
// ※ ここで使う要素はページに最初からあるので、すぐに動かしてOK
// =========================================================

// ---------- スクロールしたら、ふわっと出てくる ----------
function setupReveal() {
  const targets = document.querySelectorAll('.reveal');

  // 古いブラウザで IntersectionObserver が使えないときは、全部すぐに表示する
  if (!('IntersectionObserver' in window)) {
    targets.forEach(function (target) {
      target.classList.add('is_visible');
    });
    return;
  }

  // 「画面に入ったかどうか」を見張ってくれる仕組み
  const observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add('is_visible');   // 画面に入ったら表示
        observer.unobserve(entry.target);           // 一度出たら、もう見張らない
      }
    });
  }, {
    threshold: 0.15   // 15% 見えたら反応する
  });

  targets.forEach(function (target) {
    observer.observe(target);
  });
}

// ---------- 背景に、うっすら猫の足あとが歩いていく ----------
function setupBackgroundPaws() {
  // 動きを減らす設定の人には出さない
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return;
  }

  // 足あとを置く層（画面いっぱい・文字のうしろ）
  const layer = document.createElement('div');
  layer.className = 'bg_paws';
  layer.setAttribute('aria-hidden', 'true');
  document.body.appendChild(layer);

  const PAW = '<svg viewBox="0 0 24 24"><ellipse cx="12" cy="15.5" rx="5" ry="4.3"/><ellipse cx="5.6" cy="9.6" rx="2.1" ry="2.6"/><ellipse cx="9.6" cy="5.6" rx="2.1" ry="2.6"/><ellipse cx="14.4" cy="5.6" rx="2.1" ry="2.6"/><ellipse cx="18.4" cy="9.6" rx="2.1" ry="2.6"/></svg>';
  const STEPS = 12;        // 1本の足あとの数
  const STEP_GAP = 0.45;   // 1歩ごとの間（秒）
  const LIFE = 5;          // 1つの足あとが見えている時間（秒）

  // 1本の足あとの列を作る
  function makeTrail() {
    const W = window.innerWidth;
    const H = window.innerHeight;

    // 歩きはじめる場所と向きをランダムに決める
    const startX = Math.random() * W;
    const startY = Math.random() * H;
    const angle = Math.random() * Math.PI * 2;
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);

    const trail = document.createElement('div');
    for (let i = 0; i < STEPS; i++) {
      // 左足・右足で、進む向きに対して少し左右にずらす
      const side = (i % 2 === 0) ? 1 : -1;
      const x = startX + dx * i * 34 - dy * side * 9;
      const y = startY + dy * i * 34 + dx * side * 9;

      const paw = document.createElement('span');
      paw.className = 'bg_paw';
      paw.innerHTML = PAW;
      paw.style.left = x + 'px';
      paw.style.top = y + 'px';
      paw.style.transform = 'rotate(' + (angle * 180 / Math.PI + 90) + 'deg)';   // 指を進む向きへ
      paw.style.animationDelay = (i * STEP_GAP) + 's';
      trail.appendChild(paw);
    }
    layer.appendChild(trail);

    // 全部消えたら、この列を消して、別の場所に新しい列を作る
    const total = (STEPS * STEP_GAP + LIFE) * 1000;
    setTimeout(function () {
      trail.remove();
      makeTrail();
    }, total);
  }

  // 同時に歩いている列の数（スマホは少なめ）。少しずつずらして始める
  const count = window.matchMedia('(max-width: 768px)').matches ? 2 : 3;
  for (let n = 0; n < count; n++) {
    setTimeout(makeTrail, n * 2500);
  }
}

// ---------- スクロールに合わせて動くもの ----------
function setupScroll() {
  const header = document.getElementById('site_header');
  const toTopButton = document.getElementById('to_top');

  function onScroll() {
    // 少しでもスクロールしたらヘッダーに影を付ける
    if (window.scrollY > 10) {
      header.classList.add('is_scrolled');
    } else {
      header.classList.remove('is_scrolled');
    }

    // 400px 以上スクロールしたら「上に戻る」ボタンを出す
    if (window.scrollY > 400) {
      toTopButton.classList.add('is_show');
    } else {
      toTopButton.classList.remove('is_show');
    }
  }

  window.addEventListener('scroll', onScroll);
  onScroll();   // ページを開いた時点の位置でも一度チェック

  // 「上に戻る」ボタンを押したら、なめらかに一番上へ
  toTopButton.addEventListener('click', function () {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  // 右のプロフィールの「ページTOPに戻る」ボタン
  // （プロフィールはあとから読みこまれるので、document でまとめてクリックを受け取る）
  document.addEventListener('click', function (event) {
    if (event.target.closest('[data-to-top]')) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  });
}

setupReveal();
setupBackgroundPaws();
setupScroll();
