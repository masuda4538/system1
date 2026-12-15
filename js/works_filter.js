// =========================================================
// 作成物のページ：しゅるい（すべて・ツール・ゲーム）で絞りこむ
//  カードについている data-kind と、ボタンの data-filter をくらべて、
//  ちがうカードに is_hidden をつけて、かくす
// =========================================================

(function () {
  const buttons = document.querySelectorAll('.work_filter_btn');
  const cards = document.querySelectorAll('.work_list .work_card');
  if (buttons.length === 0) { return; }

  buttons.forEach(function (button) {
    button.addEventListener('click', function () {
      const filter = button.dataset.filter;

      buttons.forEach(function (b) {
        b.setAttribute('aria-pressed', String(b === button));
      });

      cards.forEach(function (card) {
        const show = filter === 'all' || card.dataset.kind === filter;
        card.classList.toggle('is_hidden', !show);
        // スクロールで出てくるアニメーションを待たずに、すぐ見えるようにする
        if (show) { card.classList.add('is_visible'); }
      });
    });
  });
})();
