// =========================================================
// 作成物のページ：項目のタブ
//  ・タブを押すと、その項目の作品だけを表示する（ほかの項目は hidden でかくす）
//  ・左の目次や、アドレスの #cat_calc などから来たときも、その項目のタブにする
//  ・キーボードの ← → でも、タブを切りかえられる
// =========================================================

(function () {
  const tabs = Array.from(document.querySelectorAll('.work_tab'));
  const panels = Array.from(document.querySelectorAll('.work_group'));
  if (tabs.length === 0) { return; }

  const works = document.getElementById('works');
  const tabBox = document.querySelector('.work_tabs');

  // 項目へ移動したときに、上のタブも見えるようにする
  // （項目の頭の上に「タブの所まで」のよゆう（scroll-margin-top）をつける）
  function setMargin() {
    const panel = panels.find(function (p) { return !p.hidden; });
    if (!panel) { return; }
    const base = parseFloat(getComputedStyle(works).scrollMarginTop) || 0;
    const gap = panel.getBoundingClientRect().top - tabBox.getBoundingClientRect().top;
    panels.forEach(function (p) { p.style.scrollMarginTop = (base + gap + 8) + 'px'; });
  }

  // cat の項目にする
  function select(cat) {
    tabs.forEach(function (tab) {
      const on = tab.dataset.cat === cat;
      tab.setAttribute('aria-selected', String(on));
      tab.tabIndex = on ? 0 : -1;
    });
    panels.forEach(function (panel) {
      panel.hidden = panel.dataset.cat !== cat;
    });
    setMargin();
    // 目次の印（今いる場所）を、かきなおしてもらう
    window.dispatchEvent(new Event('resize'));
  }

  tabs.forEach(function (tab, i) {
    tab.addEventListener('click', function () {
      select(tab.dataset.cat);
      history.replaceState(null, '', '#cat_' + tab.dataset.cat);
    });

    // ← → で、となりのタブへ
    tab.addEventListener('keydown', function (event) {
      let next = -1;
      if (event.key === 'ArrowRight') { next = (i + 1) % tabs.length; }
      if (event.key === 'ArrowLeft') { next = (i - 1 + tabs.length) % tabs.length; }
      if (next === -1) { return; }
      event.preventDefault();
      tabs[next].focus();
      tabs[next].click();
    });
  });

  // 目次から、かくれている項目へ移動するときに呼ばれる（js/toc.js）
  // その項目のタブにして、スクロールする先（タブの場所）を返す
  window.showTocTarget = function (target) {
    if (!target.classList.contains('work_group')) { return null; }
    select(target.dataset.cat);
    return target;   // scroll-margin-top のおかげで、タブも見える位置で止まる
  };

  // #cat_〇〇 つきでページを開いたとき・アドレスが変わったとき
  function fromHash() {
    const panel = panels.find(function (p) { return '#' + p.id === location.hash; });
    if (panel) {
      select(panel.dataset.cat);
      return true;
    }
    return false;
  }

  window.addEventListener('hashchange', fromHash);
  window.addEventListener('resize', setMargin);

  // #cat_〇〇 つきで開いたときは、その項目。そうでなければ、最初の項目
  // （そのあと、ブラウザが #cat_〇〇 の場所まで動いてくれる）
  if (!fromHash()) {
    select(tabs[0].dataset.cat);
  }
})();
