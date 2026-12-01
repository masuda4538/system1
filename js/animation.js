// =========================================================
// アニメーションと、ねこの動き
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

// ---------- ねこ ----------
function setupCat() {
  const catButton = document.getElementById('cat_button');
  const bubble = document.getElementById('cat_bubble');

  // ねこがいないページ（自己紹介ページなど）では何もしない
  if (catButton === null) {
    return;
  }

  const eyes = catButton.querySelectorAll('.cat_eye_move');

  // ねこのセリフ（ランダムで1つ選ぶ）
  const messages = [
    'にゃーん！',
    '今日もコード書いた？',
    'git status してみるにゃ',
    'コミットはこまめにね',
    'const と let、使い分けできてる？',
    'Flexbox で横に並べるにゃ',
    'エラーはまずコンソールを見るにゃ',
    'がんばってえらい！'
  ];

  let bubbleTimer = null;

  // なでられたときの処理
  function petCat() {
    // ランダムにセリフを選ぶ（0 〜 messages.length-1 の数字を作る）
    const index = Math.floor(Math.random() * messages.length);
    bubble.textContent = messages[index];
    bubble.classList.add('is_show');

    // ジャンプのアニメーションを最初からやり直す
    catButton.classList.remove('is_jump');
    void catButton.offsetWidth;   // ブラウザに一度計算させて、アニメーションをリセットする小技
    catButton.classList.add('is_jump');

    // 2.5秒後にふきだしを消す（連打されたら、前のタイマーは取り消す）
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(function () {
      bubble.classList.remove('is_show');
    }, 2500);
  }

  catButton.addEventListener('click', petCat);

  // ジャンプが終わったら is_jump を外す
  catButton.addEventListener('animationend', function (event) {
    if (event.animationName === 'cat_jump') {
      catButton.classList.remove('is_jump');
    }
  });

  // マウスの方向を、ねこの目が追いかける
  function followPointer(event) {
    const rect = catButton.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height * 0.35;   // 目のあたりの高さ

    // ねこの中心からマウスまでの向きを計算
    const dx = event.clientX - centerX;
    const dy = event.clientY - centerY;
    const distance = Math.sqrt(dx * dx + dy * dy) || 1;

    // 目が動ける量は最大 4 まで
    const move = Math.min(4, distance / 40);
    const x = (dx / distance) * move;
    const y = (dy / distance) * move;

    eyes.forEach(function (eye) {
      eye.style.transform = 'translate(' + x + 'px, ' + y + 'px)';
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
setupCat();
setupScroll();
