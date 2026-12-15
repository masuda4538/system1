// =========================================================
// 遊び方（操作のヒント）
//  ・ページを開いたときに、遊び方のカードを出す
//  ・「わかった！」・まわりの暗い所・Esc キーで閉じる
//  ・右上の「？」ボタンで、いつでもまた見られる
// =========================================================

(function () {
  const help = document.getElementById('app_help');
  const openButton = document.getElementById('app_help_open');
  if (!help || !openButton) { return; }
  const closeButton = help.querySelector('.app_help_close');

  function open() {
    help.hidden = false;
    openButton.setAttribute('aria-expanded', 'true');
    closeButton.focus();
  }

  function close() {
    help.hidden = true;
    openButton.setAttribute('aria-expanded', 'false');
    openButton.focus({ preventScroll: true });
  }

  openButton.addEventListener('click', function () {
    if (help.hidden) { open(); } else { close(); }
  });
  closeButton.addEventListener('click', close);

  // カードの外（暗い所）を押したら閉じる
  help.addEventListener('click', function (event) {
    if (event.target === help) { close(); }
  });

  // Esc キーで閉じる。開いている間は、ゲームのキー操作が動かないようにする
  document.addEventListener('keydown', function (event) {
    if (help.hidden) { return; }
    if (event.key === 'Escape') { close(); }
    if (event.key !== 'Tab' && event.key !== 'Enter' && event.key !== ' ') {
      event.stopImmediatePropagation();
    }
  }, true);

  // ページを開いたときに、1回出す
  open();
})();
