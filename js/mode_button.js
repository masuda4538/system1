// 背景の白黒切り替えの準備をする処理
// ヘッダーが読み込まれたあとに include.js から呼ばれる
function setupModeButton() {
  // ボタンを取ってくる
  const button = document.getElementById('mode_button');

  // 今が黒モードかどうか
  let isDark = false;

  // 黒モードにする処理
  // （色やアイコンの切り替えは、CSS の body.dark がやってくれる）
  function setDark() {
    document.body.classList.add('dark');
    button.setAttribute('aria-label', '背景を白にする');   // 読み上げ用の説明を変える
    isDark = true;
    localStorage.setItem('mode', 'dark');    // 「黒」とメモしておく
  }

  // 白モードにする処理
  function setLight() {
    document.body.classList.remove('dark');
    button.setAttribute('aria-label', '背景を黒にする');
    isDark = false;
    localStorage.setItem('mode', 'light');   // 「白」とメモしておく
  }

  let isChanging = false;   // 切り替えのアニメーション中かどうか（連打を防ぐ）

  // ボタンを押したときに動く処理
  function changeMode() {
    if (isChanging) {
      return;   // アニメーション中は何もしない
    }

    const toDark = (isDark === false);   // これから黒モードにするかどうか

    // 「視覚効果を減らす」設定の人には、アニメーションなしですぐ切り替える
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      if (toDark) { setDark(); } else { setLight(); }
      return;
    }

    isChanging = true;
    playModeWipe(button, toDark, function () {
      // 画面が円でおおわれているあいだに、うしろのページを切り替える
      if (toDark) { setDark(); } else { setLight(); }
    }, function () {
      isChanging = false;   // アニメーションが終わった
    });
  }

  // ボタンがクリックされたら changeMode を動かす
  button.addEventListener('click', changeMode);

  // ページを開いたときに、前回のメモを見る
  if (localStorage.getItem('mode') === 'dark') {
    setDark();
  }
}


// =========================================================
// モード切り替えのアニメーション
//  1. ボタンの場所から、次のモードの色の円が広がって画面をおおう
//  2. 画面の中央に「ダークモード」「ライトモード」の文字が出る
//  3. おおわれているあいだに、うしろのページのモードを切り替える（change）
//  4. おおいをふわっと消すと、新しいモードのページが見える（done）
// =========================================================
function playModeWipe(button, toDark, change, done) {
  // 円の中心（ボタンのまん中）と、画面のいちばん遠い角までの長さ
  const rect = button.getBoundingClientRect();
  const x = rect.left + rect.width / 2;
  const y = rect.top + rect.height / 2;
  const r = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));

  // 中央に出すアイコンと文字
  let icon = '';
  let title = '';
  let sub = '';
  if (toDark) {
    icon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>';
    title = 'ダークモード';
    sub = 'DARK MODE';
  } else {
    icon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"></circle><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"></path></svg>';
    title = 'ライトモード';
    sub = 'LIGHT MODE';
  }

  // おおい（円）を作る
  const wipe = document.createElement('div');
  wipe.className = 'mode_wipe ' + (toDark ? 'mode_wipe_dark' : 'mode_wipe_light');
  wipe.setAttribute('aria-hidden', 'true');
  wipe.style.setProperty('--wipe-x', x + 'px');
  wipe.style.setProperty('--wipe-y', y + 'px');
  wipe.style.setProperty('--wipe-r', r + 'px');
  wipe.innerHTML =
    '<div class="mode_wipe_label">' +
      '<span class="mode_wipe_icon">' + icon + '</span>' +
      '<span class="mode_wipe_title">' + title + '</span>' +
      '<span class="mode_wipe_sub">' + sub + '</span>' +
    '</div>';
  document.body.appendChild(wipe);

  wipe.getBoundingClientRect();     // いったん今の状態（円が小さい）を画面に反映させる
  wipe.classList.add('is_open');    // 円を広げる（動きは CSS の transition）

  // 円が広がって文字を見せたら、うしろを切り替えて、おおいを消す
  setTimeout(function () {
    change();
    wipe.classList.add('is_closing');
    setTimeout(function () {
      wipe.remove();
      done();
    }, 450);
  }, 1000);
}
