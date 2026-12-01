// =========================================================
// 黒猫（ねこフレンズ）をこのサイトで動かす設定
//  猫の絵と動きは、学習ノート記録システムの neko-friends.js / neko-friends.css をそのまま使っています。
//  ・画面の端から、黒猫がひょこひょこ顔を出す（のぞく・あくび・毛づくろい・猫パンチ・親子 など）
//  ・ホームでは、線の右側（.cat_perch）に大きめの猫がいつも座っている
//  ・マウスを目で追う／なでるとゴロゴロ／クリックするとびっくり
//  ・黒モードのときは、みんな目を閉じて寝る（なでると寝言）
// =========================================================

function setupNeko() {
  // 画面の幅が768px以下（スマホ）かどうか
  const isPhone = window.matchMedia('(max-width: 768px)').matches;

  // 大きい猫が座る場所（ホームにだけある。ほかのページでは null になり、端の猫だけ出る）
  const perch = document.querySelector('.cat_perch');

  NekoFriends.start({
    card: perch,                     // ここの上のまんなかに大きい猫が座る
    avoid: 'header, .to_top',        // ヘッダーと「上に戻る」ボタンには猫を出さない
    count: isPhone ? 3 : 6,          // 端から顔を出す猫の数（スマホは少なめ）
    yarn: !isPhone,                  // はずむ毛玉（スマホでは文字が読みにくくなるので出さない）
    // 毛玉がよける所：見出し・文章・リスト・ボタン・リンク・カードなど、文字のある所
    yarnAvoid: 'main h1, main h2, main h3, main p, main li, main .btn, main .eyebrow, main .section_number, main .card, footer > *'
    // sky（夜空）は false にしない：false にすると黒モードで流れ星の所がエラーになるため。
    // 夜空はページの背景のうしろに出るので、このサイトでは見えない
  });

  // ページを開いたときに黒モードなら、猫たちも最初から夜（寝ている）にする
  if (document.body.classList.contains('dark')) {
    NekoFriends.setNight(true);
  }
}

// 白黒の切り替えに合わせて、猫たちの昼／夜を切り替える（mode_button.js から呼ばれる）
function setNekoNight(isNight) {
  // ねこフレンズが読み込まれていないページでは何もしない
  if (typeof NekoFriends === 'undefined') {
    return;
  }
  NekoFriends.setNight(isNight);
}

setupNeko();
