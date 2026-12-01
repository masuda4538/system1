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

// ---------- 黒猫の目玉がマウスを追いかける ----------
function setupCatEyes() {
  function followPointer(event) {
    // ページの中の猫の目玉を全部取ってくる（ヘッダーの猫は後から読み込まれるので、毎回探す）
    const pupilsList = document.querySelectorAll('.cat_pupils');

    pupilsList.forEach(function (pupils) {
      const rect = pupils.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;

      // 目からマウスまでの向きを計算
      const dx = event.clientX - centerX;
      const dy = event.clientY - centerY;
      const distance = Math.sqrt(dx * dx + dy * dy) || 1;

      // 目玉が動ける量は最大 0.5 まで（白いふちが細いので、ほんの少しだけ動かす）
      const move = Math.min(0.5, distance / 200);
      const x = (dx / distance) * move;
      const y = (dy / distance) * move;

      pupils.style.transform = 'translate(' + x + 'px, ' + y + 'px)';
    });
  }

  window.addEventListener('pointermove', followPointer);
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
}

setupReveal();
setupCatEyes();
setupScroll();
