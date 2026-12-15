// =========================================================
// ふたりで交代に遊んで、記録をくらべるための部品
//  （スライドパズル・2048・ヘビゲーム で使う）
//
//  使い方：
//    const battle = createTurnBattle({
//      players: 'xxx_players',   // 1P・2P の記録を出す箱の id
//      unit: '点',               // 記録の単位
//      lowerIsBetter: false,     // true なら、少ない方が勝ち（手数・時間など）
//      hide: [要素, ...],        // ふたりのときに、かくすもの
//      isBusy: function () { ... },   // 遊んでいる最中なら true（切りかえさせない）
//      onChange: function (vs) { ... } // 「ひとりで／ふたりで」が変わったとき
//    });
//    battle.begin();          // 1人分を始めるとき
//    battle.end(記録);        // 1人分が終わったとき → 結果の文が返ってくる
// =========================================================

function createTurnBattle(options) {
  const battle = {
    vs: 'solo',            // 'solo'（ひとりで）か 'two'（ふたりで）
    player: 0,             // 今遊んでいる人（0 = 1P、1 = 2P）
    results: [null, null]  // それぞれの記録
  };
  const box = document.getElementById(options.players);
  const tags = box ? box.querySelectorAll('.app_turn') : [];
  const unit = options.unit || '';

  function show(value) {
    return options.format ? options.format(value) : value + unit;
  }

  function draw() {
    tags.forEach(function (tag, i) {
      tag.querySelector('strong').textContent = battle.results[i] === null ? '-' : show(battle.results[i]);
      tag.classList.toggle('is_now', i === battle.player);
    });
  }

  battle.isTwo = function () {
    return battle.vs === 'two';
  };

  // 「1P：」のような、今の人の名前（ひとりのときは空っぽ）
  battle.who = function () {
    return battle.isTwo() ? (battle.player + 1) + 'P：' : '';
  };

  // スタートボタンの文字
  battle.startLabel = function (soloText) {
    if (!battle.isTwo()) { return soloText || 'スタート'; }
    if (battle.player === 0 && battle.results[1] !== null) { return 'もう一回（1Pから）'; }
    return (battle.player + 1) + 'Pスタート';
  };

  battle.begin = function () {
    if (battle.isTwo() && battle.player === 0) {
      battle.results = [null, null];   // 1Pから始めるときは、前の記録を消す
    }
    draw();
  };

  // 1人分が終わったとき。結果の文を返す
  battle.end = function (value) {
    if (!battle.isTwo()) { return ''; }
    battle.results[battle.player] = value;
    let text;
    if (battle.player === 0) {
      battle.player = 1;
      text = '1Pは ' + show(value) + '！ 次は2Pの番です';
    } else {
      const [a, b] = battle.results;
      if (a === b) {
        text = 'ひきわけ！（どちらも ' + show(a) + '）';
      } else {
        const oneWins = options.lowerIsBetter ? a < b : a > b;
        text = (oneWins ? '1P' : '2P') + 'の勝ち！（' + show(a) + ' 対 ' + show(b) + '）';
      }
      battle.player = 0;
    }
    draw();
    return text;
  };

  // 「ひとりで／ふたりで」の切りかえボタン
  const buttons = document.querySelectorAll('.app_vs_btn');
  buttons.forEach(function (button) {
    button.addEventListener('click', function () {
      if (options.isBusy && options.isBusy()) { return; }   // 遊んでいる最中は切りかえない
      battle.vs = button.dataset.vs;
      buttons.forEach(function (b) { b.setAttribute('aria-pressed', String(b === button)); });
      const two = battle.isTwo();
      if (box) { box.hidden = !two; }
      (options.hide || []).forEach(function (el) { el.hidden = two; });
      battle.player = 0;
      battle.results = [null, null];
      draw();
      if (options.onChange) { options.onChange(battle.vs); }
    });
  });

  return battle;
}
