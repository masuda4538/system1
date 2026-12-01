/* =========================================================
 * ねこフレンズ（黒猫が画面の端からひょこひょこ顔を出す部品）
 *  「学習ノート記録システム」の起動画面の猫を、ほかのページでも使えるようにしたもの。
 *  使い方は「使い方.txt」と「見本.html」を見てください。
 *
 *  <link rel="stylesheet" href="neko-friends.css">
 *  <script src="neko-friends.js"></script>
 *  <script>NekoFriends.start({ card: '#my-card' });</script>
 *
 *  start(オプション)
 *    card      : 猫がふちから顔を出す・上に座る要素（CSS セレクターか要素）。無ければ画面の端からだけ出る
 *    avoid     : 猫や毛玉が重ならないようにする要素（CSS セレクター。例 '.header, .menu'）
 *    （miffy のサイト用の変更：card の上に座る猫は card の中に置き、ページといっしょにスクロールさせる）
 *    yarnAvoid : 毛玉だけがよける要素（CSS セレクター。例 'h1, p'）。猫はここにも顔を出せる
 *                （miffy のサイト用に追加。文字の上を毛玉が転がらないようにするため）
 *    count     : 端から顔を出す猫の数（はじめは 8）
 *    boss      : card の上のまんなかに、いつも座っている大きめの猫（はじめは true。card があるときだけ）
 *    yarn      : 画面の中をはずんで転がる毛玉（はじめは true）
 *    rightClick: ページの何もない所を右クリックすると、マウスが猫じゃらしになる（はじめは true）
 *    sky       : 夜（setNight(true)）のとき、三日月と星の夜空を出す（はじめは true）
 *    zIndex    : 猫の層の重なり順（はじめは 1。card はこれより上に置かれる）
 *  ほかに使えるもの
 *    NekoFriends.setNight(true / false) … 夜（みんな寝る）／昼
 *    NekoFriends.setTeasing(true / false) … 猫じゃらし
 *    NekoFriends.celebrate() … みんな一斉にぴょこん
 *    NekoFriends.pause() / NekoFriends.resume() … 隠す／また出す
 *    data-neko-theme="dark" / "light" を付けたボタンは、押すと夜／昼に切りかわる
 *
 *  1匹の動き：のぞく・ぴょこん・かしげる・のび・しっぽ・あくび・うとうと・毛づくろい・猫パンチ・手をふる・耳だけ・ちらっ
 *  2匹の動き：親子・見つめあう・かくれんぼ
 *  マウス：目が追いかける／乗せると目を細める／なでるとゴロゴロ／近づくと前足をのばす／クリックするとびっくり
 *  パソコンが「視覚効果を減らす」設定のときは動かさない（下の端に並べて止める）
 *  必要なのは HTML・CSS・JavaScript だけ（ほかのファイルやインターネットはいらない）
 * ========================================================= */

const NekoFriends = (() => {
  // ---------- 絵（SVG・viewBox 0 0 100 100。下側が端。体は端の外まで続く） ----------
  //  .f-pet（なでられたとき・前足をのばすとき傾く）> .f-head（体ごと動く）> しっぽ・のばす前足（.f-arm。体のうしろ）・耳・体・顔（目・^ ^ の目・口）・毛づくろいの前足
  //  目：.f-eyes（まばたき）> .f-gaze（マウスを追う）> .f-pupils（きょろきょろ）
  const CAT =
    '<svg viewBox="0 0 100 100" class="friend-svg">' +
    '<g class="f-pet"><g class="f-head">' +
    '<g class="f-tail"><path class="tail hit" d="M21 92 C8 94 3 86 6 73"/></g>' +
    '<g class="f-arm"><path class="arm-in"/>' +
    '<g class="arm-paw"><ellipse class="paw" cx="0" cy="0" rx="10" ry="9"/><path class="toes" d="M3.5 -4.5 h3 M4.8 0 h3 M3.5 4.5 h3"/></g></g>' +
    '<g class="f-earwrap f-earwrap-l"><g class="f-ear f-ear-l"><path class="hit" d="M22 60 Q25 38 29 25 Q31 17 37 20 L53 34 Z"/></g></g>' +
    '<g class="f-earwrap f-earwrap-r"><g class="f-ear f-ear-r"><path class="hit" d="M88 60 Q85 38 81 25 Q79 17 73 20 L57 34 Z"/></g></g>' +
    '<path class="hit" d="M55 29 C78 29 91 47 93 68 C95 88 95 104 90 114 C84 124 70 128 55 128 C40 128 26 124 20 114 C15 104 15 88 17 68 C19 47 32 29 55 29 Z"/>' +
    '<g class="f-eyes"><g class="f-gaze"><g class="f-pupils">' +
    '<circle class="eye" cx="43" cy="55" r="6.2"/><circle class="eye" cx="67" cy="55" r="6.2"/>' +
    '</g></g></g>' +
    '<g class="f-happy"><path class="happy" d="M37 57 Q43 49 49 57 M61 57 Q67 49 73 57"/></g>' +
    '<g class="f-sleep"><path class="happy" d="M37 55 Q43 61 49 55 M61 55 Q67 61 73 55"/></g>' +
    '<g class="f-mouth"><ellipse class="mouth" cx="55" cy="70" rx="5" ry="6.5"/></g>' +
    '<g class="f-gpaw"><path class="gpaw" d="M30 100 L30 80 Q30 70 38 70 Q46 70 46 80 L46 100 Z"/><path class="toes" d="M34 74.5 v3.5 M38 73.5 v3.5 M42 74.5 v3.5"/></g>' +
    '</g></g></svg>';
  const art = () => CAT;

  // ---------- 動きの道具 ----------
  const SMOOTH = 'cubic-bezier(.45, 0, .25, 1)';     // ゆっくり動き出して、ゆっくり止まる
  const SPRING = 'cubic-bezier(.25, 1.35, .45, 1)';  // 少し行き過ぎて戻る（ばねのよう）
  const QUICK = 'cubic-bezier(.3, 0, .6, 1)';
  const HIDE = 'translateY(105%)';
  const SIZE_RANK = { boss: 4, big: 3, mid: 2, small: 1 };

  // [割合, transform（または {transform, opacity} など）, (次までの曲線)] の並びから動きを作る
  //  割合は 0〜1 に収め、前より小さくならないようにそろえる。見た目だけの動きなので、失敗しても起動は止めない
  function play(el, list, T) {
    if (!el) return null;
    let prev = 0;
    const kf = list.map(([offset, v, easing]) => {
      prev = Math.max(prev, Math.max(0, Math.min(1, offset)));
      return { offset: prev, easing: easing || SMOOTH, ...(typeof v === 'string' ? { transform: v } : v) };
    });
    try {
      return el.animate(kf, { duration: T, fill: 'both' });
    } catch (err) {
      console.warn('猫の動きを作れませんでした', err);
      return null;
    }
  }
  const clamp = (x) => Math.max(0, Math.min(1, x));
  // まばたき（at：始める割合）
  function blink(a, T, at, slow) {
    const r = (slow ? 900 : 240) / T;
    play(a.eyes, [[0, 'scaleY(1)'], [clamp(at), 'scaleY(1)'], [clamp(at + r * 0.45), 'scaleY(.08)'],
      [clamp(at + r * (slow ? 0.6 : 0.55)), 'scaleY(.08)'], [clamp(at + r), 'scaleY(1)'], [1, 'scaleY(1)']], T);
  }
  // 2回つづけてぱちぱち
  function blink2(a, T, at) {
    const r = 200 / T;
    play(a.eyes, [[0, 'scaleY(1)'], [at, 'scaleY(1)'], [at + r * 0.5, 'scaleY(.08)'], [at + r, 'scaleY(1)'],
      [at + r * 1.6, 'scaleY(1)'], [at + r * 2.1, 'scaleY(.08)'], [at + r * 2.6, 'scaleY(1)'], [1, 'scaleY(1)']], T);
  }
  // 耳をぴくぴく
  function twitch(a, T, at) {
    const s = 160 / T;
    play(a.earL, [[0, 'rotate(0)'], [at, 'rotate(0)'], [at + s, 'rotate(-16deg)', QUICK], [at + s * 2, 'rotate(0)', QUICK],
      [at + s * 3, 'rotate(-12deg)', QUICK], [at + s * 4, 'rotate(0)'], [1, 'rotate(0)']], T);
    play(a.earR, [[0, 'rotate(0)'], [at + s * 1.5, 'rotate(0)'], [at + s * 2.5, 'rotate(14deg)', QUICK], [at + s * 3.5, 'rotate(0)'], [1, 'rotate(0)']], T);
  }
  // しっぽをふりふり：times 回
  function wag(a, T, at, times, amp = 22) {
    const s = Math.min(260 / T, (1 - at) / (2 * times + 1)); // 時間内に収まるように
    const l = [[0, 'rotate(0)'], [at, 'rotate(0)']];
    for (let i = 0; i < times; i += 1) {
      const t = at + s * 2 * i;
      l.push([t + s, `rotate(${-amp}deg)`], [t + s * 2, `rotate(${amp * 0.5}deg)`]);
    }
    l.push([clamp(at + s * 2 * times + s), 'rotate(0)'], [1, 'rotate(0)']);
    play(a.tail, l, T);
  }
  // 目をきょろきょろ
  function look(a, T, at, span) {
    const k = 3.5;
    play(a.pupils, [[0, 'translate(0, 0)'], [at, 'translate(0, 0)'], [at + span * 0.2, `translate(${-k}px, 0)`],
      [at + span * 0.45, `translate(${-k}px, 0)`], [at + span * 0.65, `translate(${k}px, -1px)`],
      [at + span * 0.85, `translate(${k}px, -1px)`], [at + span, 'translate(0, 0)'], [1, 'translate(0, 0)']], T);
  }
  // ある方向（dx：+1 右・−1 左）をじっと見る
  function lookAt(a, T, from, to, dx) {
    const v = `translate(${dx * 3.5}px, 0)`;
    play(a.pupils, [[0, 'translate(0, 0)'], [from, 'translate(0, 0)'], [from + 0.05, v], [to, v],
      [clamp(to + 0.05), 'translate(0, 0)'], [1, 'translate(0, 0)']], T);
  }
  // 目を ^ ^ にする（from〜to のあいだ）
  function happy(a, T, from, to) {
    const e = 0.03;
    play(a.eyes, [[0, { opacity: 1 }], [from, { opacity: 1 }], [from + e, { opacity: 0 }], [to, { opacity: 0 }],
      [clamp(to + e), { opacity: 1 }], [1, { opacity: 1 }]], T);
    play(a.happy, [[0, { opacity: 0 }], [from, { opacity: 0 }], [from + e, { opacity: 1 }], [to, { opacity: 1 }],
      [clamp(to + e), { opacity: 0 }], [1, { opacity: 0 }]], T);
  }
  // 体を出して、しばらくいて、引っこむ
  function stay(a, T, y, inAt, outAt, delay = 0) {
    const list = [[0, HIDE]];
    if (delay) list.push([delay, HIDE]);
    list.push([inAt, `translateY(${y}%)`, SPRING], [outAt, `translateY(${y}%)`], [1, HIDE]);
    play(a.actor, list, T);
  }

  // 0 → 1 → 0 の山（a〜b で上がり、c〜d で下がる）。なめらかにする
  function ramp(t, a, b, c, d) {
    const e = (x) => x * x * (3 - 2 * x);
    if (t <= a || t >= d) return 0;
    if (t < b) return e((t - a) / (b - a));
    if (t > c) return e((d - t) / (d - c));
    return 1;
  }
  // 前足の動きを、時間にそって決める（猫パンチ・手をふる）。描くのは毎フレームの frame()
  function armScript(a, T, side, fn) {
    a.armScript = { t0: performance.now(), T, side, fn };
  }

  // ---------- 1匹の動き ----------
  const ACTIONS = {
    peek(a) {
      const T = 4600;
      play(a.actor, [[0, HIDE], [0.16, 'translateY(40%)'], [0.36, 'translateY(40%)'], [0.48, 'translateY(8%)', SPRING],
        [0.84, 'translateY(8%)'], [1, HIDE]], T);
      look(a, T, 0.17, 0.2);
      play(a.head, [[0, 'rotate(0)'], [0.52, 'rotate(0)'], [0.6, 'rotate(-10deg)'], [0.7, 'rotate(-10deg)'],
        [0.78, 'rotate(0)'], [1, 'rotate(0)']], T);
      blink(a, T, 0.72);
      return T;
    },
    pop(a) {
      const T = 3200;
      play(a.actor, [[0, HIDE, QUICK], [0.12, 'translateY(-6%) scale(.9, 1.12)'], [0.2, 'translateY(8%) scale(1.1, .9)'],
        [0.28, 'translateY(4%) scale(.97, 1.03)'], [0.34, 'translateY(4%) scale(1)'], [0.74, 'translateY(4%) scale(1)'],
        [0.8, 'translateY(-2%) scale(.95, 1.06)', QUICK], [1, HIDE]], T);
      blink(a, T, 0.4);
      twitch(a, T, 0.5);
      wag(a, T, 0.36, 2, 18);
      return T;
    },
    tilt(a) {
      const T = 4400;
      stay(a, T, 6, 0.18, 0.86);
      play(a.head, [[0, 'rotate(0)'], [0.24, 'rotate(0)'], [0.34, 'rotate(-15deg)'], [0.46, 'rotate(-15deg)'],
        [0.58, 'rotate(13deg)'], [0.68, 'rotate(13deg)'], [0.78, 'rotate(0)'], [1, 'rotate(0)']], T);
      look(a, T, 0.3, 0.42);
      blink(a, T, 0.8);
      return T;
    },
    stretch(a) {
      const T = 4800;
      play(a.actor, [[0, HIDE], [0.18, 'translateY(6%)', SPRING], [0.3, 'translateY(6%) scale(1)'],
        [0.42, 'translateY(-2%) scale(.95, 1.08)'], [0.52, 'translateY(6%) scale(1.03, .97)'], [0.58, 'translateY(6%) scale(1)'],
        [0.86, 'translateY(6%)'], [1, HIDE]], T);
      play(a.earL, [[0, 'rotate(0)'], [0.3, 'rotate(0)'], [0.42, 'rotate(-22deg)'], [0.54, 'rotate(0)'], [1, 'rotate(0)']], T);
      play(a.earR, [[0, 'rotate(0)'], [0.3, 'rotate(0)'], [0.42, 'rotate(22deg)'], [0.54, 'rotate(0)'], [1, 'rotate(0)']], T);
      blink(a, T, 0.6, true); // ゆっくりまばたき（猫の「すき」の合図）
      twitch(a, T, 0.78);
      return T;
    },
    tail(a) {
      const T = 4600;
      stay(a, T, 2, 0.16, 0.86);
      wag(a, T, 0.2, 5, 26);
      look(a, T, 0.24, 0.4);
      play(a.head, [[0, 'rotate(0)'], [0.66, 'rotate(0)'], [0.72, 'rotate(8deg)'], [0.8, 'rotate(0)'], [1, 'rotate(0)']], T);
      blink(a, T, 0.68);
      return T;
    },
    // あくび：目を閉じて口を大きく開け、そのあと目をしょぼしょぼ
    yawn(a) {
      const T = 4800;
      play(a.actor, [[0, HIDE], [0.16, 'translateY(6%)', SPRING], [0.3, 'translateY(6%) scale(1)'],
        [0.4, 'translateY(3%) scale(.97, 1.05)'], [0.56, 'translateY(3%) scale(.97, 1.05)'], [0.64, 'translateY(6%) scale(1)'],
        [0.86, 'translateY(6%)'], [1, HIDE]], T);
      play(a.eyes, [[0, 'scaleY(1)'], [0.28, 'scaleY(1)'], [0.34, 'scaleY(.08)'], [0.58, 'scaleY(.08)'], [0.62, 'scaleY(.5)'],
        [0.66, 'scaleY(.12)'], [0.7, 'scaleY(.7)'], [0.74, 'scaleY(.12)'], [0.8, 'scaleY(1)'], [1, 'scaleY(1)']], T);
      play(a.mouth, [[0, 'scale(0)'], [0.3, 'scale(0)'], [0.4, 'scale(1.05, 1.2)'], [0.52, 'scale(1, 1.1)'],
        [0.6, 'scale(0)'], [1, 'scale(0)']], T);
      play(a.earL, [[0, 'rotate(0)'], [0.32, 'rotate(0)'], [0.42, 'rotate(-12deg)'], [0.58, 'rotate(-12deg)'], [0.64, 'rotate(0)'], [1, 'rotate(0)']], T);
      play(a.earR, [[0, 'rotate(0)'], [0.32, 'rotate(0)'], [0.42, 'rotate(12deg)'], [0.58, 'rotate(12deg)'], [0.64, 'rotate(0)'], [1, 'rotate(0)']], T);
      return T;
    },
    // うとうと：だんだん目が閉じてこっくり → はっと起きて、きょろきょろ
    doze(a) {
      const T = 5800;
      play(a.actor, [[0, HIDE], [0.12, 'translateY(8%)', SPRING], [0.48, 'translateY(8%)'], [0.56, 'translateY(16%)'],
        [0.6, 'translateY(16%)'], [0.63, 'translateY(0) scale(.95, 1.06)', QUICK], [0.67, 'translateY(8%) scale(1)'],
        [0.88, 'translateY(8%)'], [1, HIDE]], T);
      play(a.eyes, [[0, 'scale(1)'], [0.18, 'scale(1)'], [0.3, 'scale(1, .5)'], [0.36, 'scale(1, .6)'], [0.46, 'scale(1, .2)'],
        [0.52, 'scale(1, .08)'], [0.6, 'scale(1, .08)'], [0.62, 'scale(1.25)', QUICK], [0.7, 'scale(1.1)'], [0.76, 'scale(1)'], [1, 'scale(1)']], T);
      play(a.head, [[0, 'rotate(0)'], [0.4, 'rotate(0)'], [0.56, 'rotate(9deg)'], [0.6, 'rotate(9deg)'], [0.63, 'rotate(0)', QUICK], [1, 'rotate(0)']], T);
      look(a, T, 0.68, 0.18);
      twitch(a, T, 0.63);
      return T;
    },
    // 毛づくろい：前足で顔をくしくし（目は ^ ^）
    groom(a) {
      const T = 5000;
      stay(a, T, 6, 0.16, 0.86);
      happy(a, T, 0.3, 0.76);
      const up = (x, y, r = 0) => ({ transform: `translate(${x}px, ${y}px) rotate(${r}deg)`, opacity: 1 }); // 目の下あたりをくしくし
      const down = (o) => ({ transform: 'translate(0, 30px) rotate(0deg)', opacity: o });
      play(a.gpaw, [[0, down(0)], [0.28, down(0)], [0.29, down(1)], [0.36, up(0, -4)], [0.42, up(5, -14, -14)], [0.48, up(0, -6, 4)],
        [0.54, up(5, -14, -14)], [0.6, up(0, -6, 4)], [0.66, up(5, -14, -14)], [0.72, up(0, -4)],
        [0.78, down(1)], [0.79, down(0)], [1, down(0)]], T);
      play(a.head, [[0, 'rotate(0)'], [0.34, 'rotate(0)'], [0.42, 'rotate(6deg)'], [0.7, 'rotate(6deg)'], [0.78, 'rotate(0)'], [1, 'rotate(0)']], T);
      return T;
    },
    // 猫パンチ：端のかげから前足を自然にのばして、ちょいちょい（体は目の下まで隠れたまま）
    punch(a) {
      const T = 3200;
      const side = Math.random() < 0.5 ? -1 : 1;
      play(a.actor, [[0, HIDE], [0.14, 'translateY(36%)', SPRING], [0.84, 'translateY(36%)'], [1, HIDE]], T);
      lookAt(a, T, 0.2, 0.8, side);
      const swats = [0.34, 0.47, 0.6];
      armScript(a, T, side, (t) => {
        const env = ramp(t, 0.16, 0.3, 0.72, 0.86);
        let swipe = 0;
        swats.forEach((s0) => { if (t > s0 && t < s0 + 0.08) swipe = Math.sin(((t - s0) / 0.08) * Math.PI); });
        return { px: 55 + side * (46 - 14 * swipe), py: 10 - 6 * swipe, env, swipe };
      });
      return T;
    },
    // 手をふる：顔の横で前足をふりふり（目は ^ ^）
    wave(a) {
      const T = 4000;
      const side = Math.random() < 0.5 ? -1 : 1;
      stay(a, T, 6, 0.16, 0.86);
      happy(a, T, 0.32, 0.8);
      play(a.head, [[0, 'rotate(0)'], [0.28, 'rotate(0)'], [0.36, `rotate(${-side * 6}deg)`], [0.78, `rotate(${-side * 6}deg)`], [0.86, 'rotate(0)'], [1, 'rotate(0)']], T);
      armScript(a, T, side, (t) => {
        const env = ramp(t, 0.2, 0.32, 0.76, 0.88);
        const ph = Math.max(0, t - 0.3) * T / 1000 * Math.PI * 2 * 1.6; // 1秒に1.6回ふる
        return { px: 55 + side * (44 + 9 * Math.sin(ph)), py: 16 + 3 * Math.cos(ph * 2), env, swipe: 0 };
      });
      return T;
    },
    // 耳だけ：耳の先だけ出して、ぴこぴこ
    ears(a) {
      const T = 3200;
      stay(a, T, 58, 0.18, 0.76);
      twitch(a, T, 0.3);
      play(a.earR, [[0, 'rotate(0)'], [0.55, 'rotate(0)'], [0.6, 'rotate(16deg)', QUICK], [0.65, 'rotate(0)'],
        [0.7, 'rotate(14deg)', QUICK], [0.75, 'rotate(0)'], [1, 'rotate(0)']], T);
      return T;
    },
    // ちらっ：目だけ出して、ぱちぱち
    glance(a) {
      const T = 3400;
      play(a.actor, [[0, HIDE], [0.2, 'translateY(38%)'], [0.74, 'translateY(38%)'], [0.9, HIDE], [1, HIDE]], T);
      blink2(a, T, 0.3);
      lookAt(a, T, 0.5, 0.68, Math.random() < 0.5 ? -1 : 1);
      return T;
    },
  };
  const NAMES = Object.keys(ACTIONS);

  // ---------- 特別な動き（お祝い・びっくり） ----------
  const SPECIAL = {
    // 完了のお祝い：ぴょんぴょん跳ねて ^ ^
    cheer(a) {
      const T = 3200;
      play(a.actor, [[0, HIDE], [0.14, 'translateY(-6%) scale(.92, 1.1)', SPRING], [0.22, 'translateY(4%) scale(1.06, .94)'],
        [0.3, 'translateY(-8%) scale(.95, 1.06)', QUICK], [0.38, 'translateY(4%) scale(1.05, .95)'],
        [0.46, 'translateY(-6%) scale(.96, 1.05)', QUICK], [0.54, 'translateY(4%) scale(1)'], [0.82, 'translateY(4%) scale(1)'], [1, `${HIDE} scale(1)`]], T);
      happy(a, T, 0.18, 0.78);
      wag(a, T, 0.2, 4, 24);
      return T;
    },
    // びっくり：目がまんまる → さっと引っこむ（今の位置から）
    surprise(a) {
      const T = 700;
      const cur = getComputedStyle(a.actor).transform;
      reset(a);
      play(a.actor, [[0, cur && cur !== 'none' ? cur : 'translateY(6%)', QUICK], [0.3, 'translateY(-4%) scale(1.08, .92)'], [1, `${HIDE} scale(1)`]], T);
      play(a.eyes, [[0, 'scale(1)'], [0.15, 'scale(1.45)'], [1, 'scale(1.45)']], T);
      play(a.earL, [[0, 'rotate(0)'], [0.2, 'rotate(-14deg)'], [1, 'rotate(-14deg)']], T);
      play(a.earR, [[0, 'rotate(0)'], [0.2, 'rotate(14deg)'], [1, 'rotate(14deg)']], T);
      return T;
    },
  };

  // ---------- 2匹の動き（F は L のとなり。dir が +1 なら L から見て右、−1 なら左） ----------
  const DUOS = {
    // 親子：大きい猫のあとから小さい猫がついてきて、ぴょこん
    family(L, F, dir) {
      const T = 5200;
      stay(L, T, 6, 0.14, 0.86);
      play(F.actor, [[0, HIDE], [0.26, HIDE], [0.38, 'translateY(8%) scale(1)', SPRING], [0.46, 'translateY(-4%) scale(.94, 1.08)', QUICK],
        [0.54, 'translateY(8%) scale(1.04, .96)'], [0.6, 'translateY(8%) scale(1)'], [0.9, 'translateY(8%) scale(1)'], [1, `${HIDE} scale(1)`]], T);
      lookAt(L, T, 0.3, 0.5, dir);
      lookAt(F, T, 0.6, 0.8, -dir);
      play(F.head, [[0, 'rotate(0)'], [0.6, 'rotate(0)'], [0.66, `rotate(${-dir * 9}deg)`], [0.8, `rotate(${-dir * 9}deg)`], [0.86, 'rotate(0)'], [1, 'rotate(0)']], T);
      blink(L, T, 0.7);
      blink(F, T, 0.7);
      wag(L, T, 0.48, 3, 20);
      return T;
    },
    // 見つめあう：顔を見合わせて、いっしょにまばたき
    gaze(L, F, dir) {
      const T = 4800;
      stay(L, T, 6, 0.16, 0.86);
      stay(F, T, 6, 0.2, 0.86, 0.04);
      play(L.head, [[0, 'rotate(0)'], [0.28, 'rotate(0)'], [0.36, `rotate(${dir * 9}deg)`], [0.78, `rotate(${dir * 9}deg)`], [0.84, 'rotate(0)'], [1, 'rotate(0)']], T);
      play(F.head, [[0, 'rotate(0)'], [0.28, 'rotate(0)'], [0.36, `rotate(${-dir * 9}deg)`], [0.78, `rotate(${-dir * 9}deg)`], [0.84, 'rotate(0)'], [1, 'rotate(0)']], T);
      lookAt(L, T, 0.24, 0.8, dir);
      lookAt(F, T, 0.24, 0.8, -dir);
      blink(L, T, 0.46);
      blink(F, T, 0.46);
      happy(L, T, 0.6, 0.76);
      happy(F, T, 0.6, 0.76);
      return T;
    },
    // かくれんぼ：1匹が引っこむと、となりから別の猫が出てくる
    seek(L, F, dir) {
      const T = 4600;
      play(L.actor, [[0, HIDE], [0.12, 'translateY(6%)', SPRING], [0.36, 'translateY(6%)'], [0.44, HIDE, QUICK], [1, HIDE]], T);
      look(L, T, 0.14, 0.2);
      play(F.actor, [[0, HIDE], [0.46, HIDE], [0.56, 'translateY(4%)', SPRING], [0.88, 'translateY(4%)'], [1, HIDE]], T);
      lookAt(F, T, 0.6, 0.8, -dir);
      play(F.head, [[0, 'rotate(0)'], [0.62, 'rotate(0)'], [0.68, `rotate(${-dir * 10}deg)`], [0.78, `rotate(${-dir * 10}deg)`], [0.84, 'rotate(0)'], [1, 'rotate(0)']], T);
      blink(F, T, 0.82);
      return T;
    },
  };
  const DUO_NAMES = Object.keys(DUOS);

  // ---------- 置き場所（画面の端・カードのふち） ----------
  // 下・上が多め。カードのふちからも、ときどき出る
  const EDGES = ['bottom', 'bottom', 'bottom', 'top', 'top', 'left', 'right', 'cardTop', 'cardTop', 'cardLeft', 'cardRight'];
  let root = null;
  let card = null;
  let localStage = null;   // miffy のサイト用：座っている猫を置く、card の中の層（ページといっしょにスクロールする）
  let opts = {};
  // card が無いときは、カードのふちを使わない
  const usable = (list) => (card ? list : list.filter((e) => !e.startsWith('card')));

  // 端の情報：axis＝位置を動かす向き、min〜max＝置ける範囲、fix＝もう一方の座標、rot＝回転、sgn＝猫から見た右が座標の＋か−か
  function edgeInfo(edge, w, h) {
    const W = root.clientWidth;
    const H = root.clientHeight;
    const c = card ? card.getBoundingClientRect() : null;
    if (!c && edge.startsWith('card')) return null;
    switch (edge) {
      case 'bottom': return { axis: 'x', min: W * 0.05, max: W * 0.95, fix: H - h / 2, rot: 0, sgn: 1 };
      case 'top': return { axis: 'x', min: W * 0.05, max: W * 0.95, fix: h / 2, rot: 180, sgn: -1 };
      case 'left': return { axis: 'y', min: H * 0.05, max: H * 0.95, fix: h / 2, rot: 90, sgn: 1 };
      case 'right': return { axis: 'y', min: H * 0.05, max: H * 0.95, fix: W - h / 2, rot: -90, sgn: -1 };
      case 'cardTop': return { axis: 'x', min: c.left + w / 2 + 16, max: c.right - w / 2 - 16, fix: c.top + 3 - h / 2, rot: 0, sgn: 1 };
      case 'cardLeft': return { axis: 'y', min: c.top + w / 2 + 16, max: c.bottom - w / 2 - 16, fix: c.left + 3 - h / 2, rot: -90, sgn: -1 };
      case 'cardRight': return { axis: 'y', min: c.top + w / 2 + 16, max: c.bottom - w / 2 - 16, fix: c.right - 3 + h / 2, rot: 90, sgn: 1 };
      default: return null;
    }
  }

  function place(a, edge, pos) {
    const w = a.el.offsetWidth;
    const h = a.el.offsetHeight;
    const g = edgeInfo(edge, w, h);
    const cx = g.axis === 'x' ? pos : g.fix;
    const cy = g.axis === 'x' ? g.fix : pos;
    a.el.style.left = `${cx - w / 2}px`;
    a.el.style.top = `${cy - h / 2}px`;
    a.el.style.transform = `rotate(${g.rot}deg)`;
    a.el.dataset.edge = edge;
    a.el.dataset.pos = String(pos);
    a.rot = g.rot;
  }

  // 右下のシステム情報・左上の時計にかぶる場所か
  //  （左下のシステム情報・右下の起動していた時間・左上の時計・右上の色の切りかえ）
  const panels = () => (opts.avoid ? [...document.querySelectorAll(opts.avoid)].map((el) => el.getBoundingClientRect()) : []);
  function blocked(a, g, pos) {
    const cx = g.axis === 'x' ? pos : g.fix;
    const cy = g.axis === 'x' ? g.fix : pos;
    const m = Math.max(a.el.offsetWidth, a.el.offsetHeight) / 2 + 6;
    return panels().some((r) => cx > r.left - m && cx < r.right + m && cy > r.top - m && cy < r.bottom + m);
  }
  // その場所に置けるか（範囲の中で、同じ端のほかの猫と重ならず、システム情報にもかぶらない）
  function fits(a, edge, pos, all, skip = []) {
    const g = edgeInfo(edge, a.el.offsetWidth, a.el.offsetHeight);
    if (!g || g.min > g.max || pos < g.min || pos > g.max) return false;
    if (blocked(a, g, pos)) return false;
    return !all.some((o) => o !== a && !skip.includes(o) && o.el.dataset.edge === edge
      && Math.abs(Number(o.el.dataset.pos) - pos) < (o.el.offsetWidth + a.el.offsetWidth) / 2 + 12);
  }

  // 重ならない場所を選んで置く
  function choose(a, all, skip = [], edges = EDGES) {
    edges = usable(edges);
    if (!edges.length) return false;
    for (let tries = 0; tries < 40; tries += 1) {
      let edge;
      do { edge = edges[Math.floor(Math.random() * edges.length)]; } while (edge === a.lastEdge && Math.random() < 0.6);
      const g = edgeInfo(edge, a.el.offsetWidth, a.el.offsetHeight);
      if (!g || g.min > g.max) continue;
      const pos = g.min + Math.random() * (g.max - g.min);
      if (fits(a, edge, pos, all, skip)) {
        a.lastEdge = edge;
        place(a, edge, pos);
        return true;
      }
    }
    return false;
  }

  // ---------- 1匹分の部品 ----------
  function build(el) {
    el.innerHTML = `<div class="actor">${CAT}</div>`;
  }
  function parts(el) {
    const q = (sel) => el.querySelector(sel);
    return {
      el, actor: q('.actor'), head: q('.f-head'), eyes: q('.f-eyes'), gaze: q('.f-gaze'),
      pupils: q('.f-pupils'), happy: q('.f-happy'), mouth: q('.f-mouth'), gpaw: q('.f-gpaw'),
      earL: q('.f-ear-l'), earR: q('.f-ear-r'), tail: q('.f-tail'), arm: q('.f-arm'), pet: q('.f-pet'),
      armIn: q('.arm-in'), armPaw: q('.arm-paw'), hand: null, swipeAt: 0, swipeFrom: 0,
      earWrapL: q('.f-earwrap-l'), earWrapR: q('.f-earwrap-r'), petLevel: 0, petLast: null, petMoveAt: 0, purrAt: 0,
      size: SIZE_RANK[(el.className.match(/size-(\w+)/) || [])[1]] || 2,
      last: '', timer: 0, rot: 0, holds: new Set(), reach: 0, fixed: false,
    };
  }
  // 猫の動き（element.animate で作ったもの）だけを集める。CSS のなめらかな切り替え（transition）は含めない
  const anims = (a) => a.el.getAnimations({ subtree: true })
    .filter((x) => !(typeof CSSTransition !== 'undefined' && x instanceof CSSTransition));
  function reset(a) {
    anims(a).forEach((x) => x.cancel());
    a.armScript = null;
  }
  const busy = (a) => anims(a).some((x) => x.playState === 'running' || x.playState === 'paused');
  // その場に引き止める（なでられている・前足をのばしている間は、動きを一時停止して引っこまない）
  function hold(a, why) {
    a.holds.add(why);
    anims(a).forEach((x) => { if (x.playState === 'running') x.pause(); });
  }
  function release(a, why) {
    a.holds.delete(why);
    if (!a.holds.size) anims(a).forEach((x) => { if (x.playState === 'paused') x.play(); });
  }

  // 決まった動きを1回だけさせる（動作の確認用）
  function perform(el, name) {
    if (!el.querySelector('.actor')) build(el);
    const a = all.find((x) => x.el === el) || parts(el);
    if (a.timer) clearTimeout(a.timer);
    reset(a);
    return (ACTIONS[name] || SPECIAL[name])(a);
  }

  // ---------- 動かす ----------
  const CAST = ['big', 'mid', 'small', 'big', 'mid', 'small', 'big', 'mid'];
  let all = [];
  let started = false;
  let reduce = false;
  const gone = () => !root || root.hidden || root.classList.contains('is-leaving');

  function schedule(a, delay) {
    clearTimeout(a.timer);
    a.timer = setTimeout(() => run(a), delay);
  }
  const gap = () => 150 + Math.random() * 700;

  function run(a) {
    if (gone()) return;
    if (night) return; // 夜はみんな寝ている
    if (a.pouncing || a.holds.size || busy(a)) { schedule(a, 500); return; } // なでられている間・前足をのばしている間・動いている間は待つ
    reset(a);
    a.el.dataset.edge = '';
    if (Math.random() < 0.28 && tryDuo(a)) return;
    if (!choose(a, all)) { schedule(a, 800); return; }
    let name;
    do { name = NAMES[Math.floor(Math.random() * NAMES.length)]; } while (name === a.last && Math.random() < 0.85);
    a.last = name;
    schedule(a, ACTIONS[name](a) + gap());
  }

  // となりに、もう1匹を呼んで2匹の動きをする
  function tryDuo(a) {
    const idle = all.filter((b) => b !== a && !b.fixed && !b.pouncing && !b.holds.size && !busy(b));
    if (!idle.length) return false;
    const kind = DUO_NAMES[Math.floor(Math.random() * DUO_NAMES.length)];
    let L = a;
    let F = idle[Math.floor(Math.random() * idle.length)];
    if (kind === 'family') {
      // 親子：大きい子が先、小さい子があと
      const smaller = idle.filter((b) => b.size < a.size);
      const bigger = idle.filter((b) => b.size > a.size);
      if (smaller.length) F = smaller[Math.floor(Math.random() * smaller.length)];
      else if (bigger.length) { L = bigger[Math.floor(Math.random() * bigger.length)]; F = a; } else return false;
    }
    [L, F].forEach((x) => { clearTimeout(x.timer); reset(x); x.el.dataset.edge = ''; });
    for (let tries = 0; tries < 20; tries += 1) {
      if (!choose(L, all, [F])) continue;
      const edge = L.el.dataset.edge;
      const g = edgeInfo(edge, L.el.offsetWidth, L.el.offsetHeight);
      const d = (L.el.offsetWidth + F.el.offsetWidth) / 2 + 4;
      let dir = Math.random() < 0.5 ? 1 : -1;
      let pos = Number(L.el.dataset.pos) + dir * g.sgn * d;
      if (!fits(F, edge, pos, all, [L])) {
        dir = -dir;
        pos = Number(L.el.dataset.pos) + dir * g.sgn * d;
        if (!fits(F, edge, pos, all, [L])) { L.el.dataset.edge = ''; continue; }
      }
      place(F, edge, pos);
      const T = DUOS[kind](L, F, dir);
      schedule(L, T + gap());
      schedule(F, T + gap() + 200);
      return true;
    }
    // 2匹が並べる場所がなかったとき：呼ばれた子は元の予定へ
    [L, F].forEach((x) => { if (x !== a) schedule(x, 300); });
    return false;
  }

  // ---------- マウスへの反応 ----------
  //  目で追う・前足をのばす（近づいたとき）は、requestAnimationFrame でまとめて毎フレーム計算する
  let mouse = null;
  const REACH_R = 175;     // この距離（px）より近づくと前足をのばす
  // 猫から見た向きに直す（画面の向き → 猫の向き）
  function toLocal(a, dx, dy) {
    const t = (-a.rot * Math.PI) / 180;
    return [dx * Math.cos(t) - dy * Math.sin(t), dx * Math.sin(t) + dy * Math.cos(t)];
  }
  // 猫の中の点（viewBox の座標）が画面のどこにあるか
  function toScreen(a, vx, vy, ty) {
    const r = a.el.getBoundingClientRect();
    const w = a.el.offsetWidth;
    const h = a.el.offsetHeight;
    const lx = (vx / 100) * w - w / 2;
    const ly = (vy / 100) * h + ty - h / 2;
    const t = (a.rot * Math.PI) / 180;
    return [r.left + r.width / 2 + lx * Math.cos(t) - ly * Math.sin(t), r.top + r.height / 2 + lx * Math.sin(t) + ly * Math.cos(t)];
  }
  // 画面の点（x, y）を、猫の絵の座標（viewBox）に直す
  function toView(a, x, y, ty) {
    const w = a.el.offsetWidth;
    const h = a.el.offsetHeight;
    const r = a.el.getBoundingClientRect();
    const [mx, my] = toLocal(a, x - (r.left + r.width / 2), y - (r.top + r.height / 2));
    return [(mx / w) * 100 + 50, ((my - ty) / h) * 100 + 50];
  }

  // ---------- なでる（猫の上でマウスを動かすと、だんだん気持ちよくなる） ----------
  //  なでた量 petLevel（0〜1）が増えるほど：目を ^ ^ に・なでる手の方へ頭をすりよせる・耳を寝かせる・
  //  ふるふるとのどを鳴らし（0.55以上）、「ゴロゴロ」の文字がふわっと出る（0.6以上）
  const PURR_WORDS = ['ゴロゴロ…', 'ゴロゴロ', 'すりすり'];
  // ダークモード（夜）でなでたときの寝言
  const SLEEP_TALK = ['むにゃむにゃ…', 'もう食べられないにゃ…', 'おさかな…', 'ねこじゃらし…まって…', 'すやぁ…', 'にゃむ…', 'あったかい…', 'ごはん…まだ…？', 'もう5分…'];
  function stroke(a, e) {
    const ty = new DOMMatrix(getComputedStyle(a.actor).transform).f;
    const [vx, vy] = toView(a, e.clientX, e.clientY, ty);
    if (a.petLast) {
      const dist = Math.hypot(vx - a.petLast[0], vy - a.petLast[1]);
      a.petLevel = Math.min(1, a.petLevel + dist / 240);
    }
    a.petLast = [vx, vy];
    a.petMoveAt = performance.now();
    // なでる手の方へ頭をすりよせる
    const lean = Math.max(-11, Math.min(11, (vx - 55) * 0.22));
    a.pet.style.transform = `rotate(${lean.toFixed(1)}deg)`;
    showPet(a, e.timeStamp);
  }
  function showPet(a, now) {
    const lv = a.petLevel;
    a.earWrapL.style.transform = `rotate(${(-16 * lv).toFixed(1)}deg)`;
    a.earWrapR.style.transform = `rotate(${(16 * lv).toFixed(1)}deg)`;
    a.el.classList.toggle('is-purring', lv > 0.55);
    if (night ? lv > 0.35 && now - a.purrAt > 1400 : lv > 0.6 && now - a.purrAt > 1100) {
      a.purrAt = now;
      purrText(a, night ? SLEEP_TALK : PURR_WORDS);
    }
  }
  function purrText(a, words = PURR_WORDS, cls = '') {
    const ty = new DOMMatrix(getComputedStyle(a.actor).transform).f;
    const [x, y] = toScreen(a, 55, 22, ty);
    const t = document.createElement('div');
    t.className = `purr-text ${cls}`;
    t.textContent = words[Math.floor(Math.random() * words.length)];
    t.style.left = `${x}px`;
    t.style.top = `${y}px`;
    root.appendChild(t);
    const drift = (Math.random() - 0.5) * 30;
    const an = t.animate([
      { transform: 'translate(-50%, -50%) scale(.8)', opacity: 0 },
      { transform: 'translate(-50%, -80%) scale(1)', opacity: 1, offset: 0.25 },
      { transform: `translate(calc(-50% + ${drift}px), -260%) scale(1)`, opacity: 0 }], { duration: 1500, easing: 'ease-out' });
    an.onfinish = () => t.remove();
  }
  // なでるのをやめたら、だんだん元にもどる
  function calmDown(a, now) {
    if (a.petLevel <= 0) return;
    const petting = a.holds.has('pet');
    if (petting && now - a.petMoveAt < 350) return; // なでている最中
    a.petLevel = Math.max(0, a.petLevel - (petting ? 0.004 : 0.03));
    if (a.petLevel === 0) {
      a.earWrapL.style.transform = '';
      a.earWrapR.style.transform = '';
      a.el.classList.remove('is-purring');
      a.petLast = null;
      return;
    }
    showPet(a, now);
  }

  // ---------- 前足（肩・ひじ・手先の2つの関節で、マウスの方へ自然にのばす） ----------
  const UPPER = 38;   // 肩からひじまで（viewBox の長さ）
  const FORE = 40;    // ひじから手先まで
  // 前足を描く（px, py：ねらう点〔猫の絵の座標〕、env：出し具合 0〜1、swipe：すばやく伸ばす量 0〜1）
  function armCore(a, px, py, env, swipe) {
    const side = a.side;
    const S = [55 + side * 26, 80];                     // 肩（体のうしろ。うでは体のかげから出てくる）
    // 手先のねらい：届かないときは届くところまで。体の下（端の外）へは向けない
    let dx = px - S[0];
    let dy = Math.min(py - S[1], 6);
    let d = Math.hypot(dx, dy) || 1;
    const maxLen = (UPPER + FORE) * (0.96 + 0.12 * swipe);
    const want = Math.min(d, maxLen) * (0.25 + 0.75 * env) * (1 - 0.18 * (1 - swipe) * (d > maxLen ? 1 : 0));
    const T = [S[0] + (dx / d) * want, S[1] + (dy / d) * want];
    // 手先は少し遅れてついてくる（すばやく振るときは速く）
    if (!a.hand) a.hand = [S[0], S[1] + 6];
    const k = swipe > 0 ? 0.55 : 0.22;
    a.hand = [a.hand[0] + (T[0] - a.hand[0]) * k, a.hand[1] + (T[1] - a.hand[1]) * k];
    const P = a.hand;
    // ひじの位置（2つの長さから計算。ひじは外側・下側へ曲げる）
    dx = P[0] - S[0];
    dy = P[1] - S[1];
    d = Math.max(Math.hypot(dx, dy), 1);
    const reachLen = Math.min(d, UPPER + FORE - 0.5);
    const cosA = (UPPER * UPPER + reachLen * reachLen - FORE * FORE) / (2 * UPPER * reachLen);
    const alpha = Math.min(0.9, Math.acos(Math.max(-1, Math.min(1, cosA)))); // ひじは曲げすぎない
    const base = Math.atan2(dy, dx);
    const bend = base + side * alpha * (dy < 0 ? 1 : -1);
    const E = [S[0] + Math.cos(bend) * UPPER, S[1] + Math.sin(bend) * UPPER];
    const path = `M${S[0].toFixed(1)} ${S[1].toFixed(1)} Q${E[0].toFixed(1)} ${E[1].toFixed(1)} ${P[0].toFixed(1)} ${P[1].toFixed(1)}`;
    a.armIn.setAttribute('d', path);
    // 手先（肉球のある手）：うでの向きにそろえ、振ったときは少しにぎる
    const fa = (Math.atan2(P[1] - E[1], P[0] - E[0]) * 180) / Math.PI;
    a.armPaw.setAttribute('transform', `translate(${P[0].toFixed(1)} ${P[1].toFixed(1)}) rotate(${fa.toFixed(1)}) scale(${(1 - 0.15 * swipe).toFixed(3)} ${(1 + 0.12 * swipe).toFixed(3)})`);
    a.arm.style.opacity = '1';
    return { S, P };
  }
  // マウスや毛玉へ前足をのばす
  function drawArm(a, now, ty, tgt) {
    const [px, py] = toView(a, tgt.x, tgt.y, ty);
    // ちょいちょい：ときどき、すばやく手を伸ばして引く（間はふぞろいに）
    if (a.reach > 0.7 && now > a.swipeAt + 900) {
      a.swipeAt = now + 250 + Math.random() * 650;
    }
    const st = (now - a.swipeAt) / 240;
    const swipe = st > 0 && st < 1 ? Math.sin(st * Math.PI) : 0;
    const { S, P } = armCore(a, px, py, a.reach, swipe);
    // 毛玉をねらっていて、手先が当たったら、はじく
    if (tgt.ball && swipe > 0.3 && now - tgt.kickAt > 350) {
      const [hx2, hy2] = toScreen(a, P[0], P[1], ty);
      if (Math.hypot(tgt.x - hx2, tgt.y - hy2) < tgt.r + 16) {
        const [sx2, sy2] = toScreen(a, S[0], S[1], ty);
        kickBall(tgt, tgt.x - sx2, tgt.y - sy2, 430, now);
      }
    }
    // 体もマウスの方へ少し傾ける
    if (!a.holds.has('pet')) {
      const lean = Math.max(-9, Math.min(9, (Math.atan2(px - 55, 100 - py) * 180) / Math.PI * 0.15));
      a.pet.style.transform = `rotate(${(lean * a.reach).toFixed(2)}deg)`;
    }
  }
  // 決まった動き（猫パンチ・手をふる）の前足を描く。終わったら false
  function drawScript(a, now) {
    const sc = a.armScript;
    if (!sc) return false;
    const t = (now - sc.t0) / sc.T;
    if (t >= 1) { a.armScript = null; return false; }
    const v = sc.fn(Math.max(0, t));
    if (v.env < 0.01) { a.arm.style.opacity = '0'; a.hand = null; return true; }
    a.side = sc.side;
    armCore(a, v.px, v.py, v.env, v.swipe);
    return true;
  }

  // 猫がねらうもの：近くにマウスがあればマウス（いちばん優先）、なければ近くの毛玉
  function pickTarget(a, ex, ey) {
    const R = REACH_R * (a.fixed ? 1.2 : 1);
    const p = pointer();
    if (p && Math.hypot(p.x - ex, p.y - ey) < R * (tease.on ? 1.5 : 1)) return p; // 猫じゃらしは少し遠くからでも
    if (tease.on) return null; // 猫じゃらしのときは、毛玉より猫じゃらしに夢中
    let best = null;
    let bd = R;
    balls.forEach((b) => {
      const d = Math.hypot(b.x - ex, b.y - ey);
      if (d < bd) { bd = d; best = b; }
    });
    return best;
  }
  function nearestBall(ex, ey) {
    let best = null;
    let bd = Infinity;
    balls.forEach((b) => { const d = Math.hypot(b.x - ex, b.y - ey); if (d < bd) { bd = d; best = b; } });
    return best;
  }

  let lastNow = 0;
  function frame(now) {
    if (gone()) return;
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, lastNow ? (now - lastNow) / 1000 : 0.016);
    lastNow = now;
    if (!night) moveBalls(dt);
    moveTeaser(dt, now);
    all.forEach((a) => calmDown(a, now));
    all.forEach((a) => {
      if (a.pouncing || night) return; // 飛びこみ中・夜（寝ている）
      const h = a.el.offsetHeight;
      const ty = new DOMMatrix(getComputedStyle(a.actor).transform).f; // 今どれだけ顔を出しているか
      const out = ty < h * 0.3;
      const [ex, ey] = toScreen(a, 55, 55, ty);
      const tgt = pickTarget(a, ex, ey);
      // 目で追う：ねらっているもの → マウス → いちばん近い毛玉
      const look = tgt || pointer() || nearestBall(ex, ey);
      if (look) {
        const [gx, gy] = toLocal(a, look.x - ex, look.y - ey);
        const glen = Math.hypot(gx, gy) || 1;
        const gk = Math.min(3.2, glen / 30);
        a.gaze.style.transform = `translate(${(gx / glen) * gk}px, ${(gy / glen) * gk}px)`;
      }
      // 前足をのばす（なでられている間はのばさない）
      const near = out && !a.holds.has('pet') && !!tgt;
      if (tgt) a.tgt = tgt;
      a.reach += ((near ? 1 : 0) - a.reach) * 0.16;
      if (a.reach < 0.01 || !a.tgt) {
        a.reach = 0;
        if (drawScript(a, now)) return; // 猫パンチ・手をふる の前足
        a.hand = null;
        a.arm.style.opacity = '0';
        if (!a.holds.has('pet')) a.pet.style.transform = '';
        if (a.holds.has('reach')) release(a, 'reach');
        return;
      }
      if (a.reach > 0.3 && !a.holds.has('reach')) hold(a, 'reach');
      if (a.reach < 0.15 && a.holds.has('reach')) release(a, 'reach');
      // 前足はねらう側の肩から出す（顔にかぶらないように。向きが少し変わったくらいでは替えない）
      const [hx] = toLocal(a, a.tgt.x - ex, a.tgt.y - ey);
      if (!a.side || (a.side < 0 && hx > 8) || (a.side > 0 && hx < -8)) a.side = hx >= 0 ? 1 : -1;
      drawArm(a, now, ty, a.tgt);
    });
  }

  // ---------- 毛玉（画面の中をはずんで転がる。猫は毛玉にも反応して、前足ではじく） ----------
  const YARN =
    '<svg viewBox="0 0 30 30" class="yarn-svg">' +
    '<path class="yarn-tail" d="M24 22 q7 3 4 9"/>' +
    '<circle cx="15" cy="15" r="13"/>' +
    '<path class="yarn-line" d="M5 11 Q15 3 25 9 M3.5 17 Q15 9 26.5 16 M6 23 Q16 16 25 22 M11 3.5 Q7 15 12 26.5"/>' +
    '</svg>';
  const balls = [];
  // 毛玉がよけるもの（カード・システム情報・時計）
  function obstacles() {
    return [...(card ? [card.getBoundingClientRect()] : []), ...panels(), ...yarnPanels()];
  }
  // 毛玉だけがよける要素（yarnAvoid）。画面に見えているものだけを調べる（軽くするため）
  function yarnPanels() {
    if (!opts.yarnAvoid) return [];
    const H = window.innerHeight;
    return [...document.querySelectorAll(opts.yarnAvoid)]
      .map((el) => el.getBoundingClientRect())
      .filter((r) => r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < H);
  }
  function kickBall(b, dx, dy, speed, now) {
    const spread = (Math.random() - 0.5) * 0.5;
    const ang = Math.atan2(dy, dx) + spread;
    b.vx = Math.cos(ang) * speed;
    b.vy = Math.sin(ang) * speed;
    b.vz = Math.max(b.vz, 340);  // ぽーんと高く跳ねる
    b.kickAt = now;
    b.svg.animate([{ transform: 'scale(1.2, .82)' }, { transform: 'scale(1)' }], { duration: 240, easing: 'ease-out' }); // ぽよん
  }
  // 4つの毛玉。はずみながら転がる（高さ z をもち、着地のたびにまた跳ねる）
  const GRAVITY = 520;   // ふわっと、ゆっくり長く跳ねる
  function startBalls() {
    const W = root.clientWidth;
    const H = root.clientHeight;
    [[0.12, 0.78], [0.86, 0.3], [0.24, 0.18], [0.74, 0.86]].forEach(([fx, fy]) => {
      const el = document.createElement('div');
      el.className = 'yarn';
      el.setAttribute('aria-hidden', 'true');
      el.innerHTML = `<div class="yarn-shadow"></div><div class="yarn-body">${YARN}</div>`;
      root.appendChild(el);
      const ang = Math.random() * Math.PI * 2;
      const b = {
        ball: true, el, body: el.querySelector('.yarn-body'), shadow: el.querySelector('.yarn-shadow'), svg: el.querySelector('svg'),
        gx: W * fx, gy: H * fy, vx: Math.cos(ang) * 130, vy: Math.sin(ang) * 130, z: Math.random() * 40, vz: 120 + Math.random() * 160,
        x: W * fx, y: H * fy, r: 15, rot: 0, kickAt: 0,
      };
      balls.push(b);
      // 毛玉をクリックすると、ぽーんと転がる
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        kickBall(b, Math.random() - 0.5, Math.random() - 0.5, 520, performance.now());
      });
    });
  }
  function moveBalls(dt) {
    if (!balls.length) return;
    const W = root.clientWidth;
    const H = root.clientHeight;
    const obs = obstacles();
    balls.forEach((b) => {
      b.gx += b.vx * dt;
      b.gy += b.vy * dt;
      // 少しずつゆっくりになる。遅くなりすぎたら、ころころ転がりだす
      const f = Math.max(0, 1 - 0.2 * dt);
      b.vx *= f;
      b.vy *= f;
      const sp = Math.hypot(b.vx, b.vy);
      if (sp < 70) {
        const ang = Math.random() * Math.PI * 2;
        b.vx += Math.cos(ang) * 8;
        b.vy += Math.sin(ang) * 8;
      }
      // 高さ：重力で落ちて、着地したらまた跳ねる（ぽよんとつぶれる）
      b.vz -= GRAVITY * dt;
      b.z += b.vz * dt;
      if (b.z <= 0) {
        b.z = 0;
        b.vz = 250 + Math.random() * 90; // 0.9〜1.3秒くらい宙にいる
        b.svg.animate([{ transform: 'scale(1.16, .82)' }, { transform: 'scale(1)' }], { duration: 320, easing: 'ease-out' });
      }
      // 画面のふちではずむ（勢いはへらさない）
      if (b.gx < b.r) { b.gx = b.r; b.vx = Math.abs(b.vx); }
      if (b.gx > W - b.r) { b.gx = W - b.r; b.vx = -Math.abs(b.vx); }
      if (b.gy < b.r) { b.gy = b.r; b.vy = Math.abs(b.vy); }
      if (b.gy > H - b.r) { b.gy = H - b.r; b.vy = -Math.abs(b.vy); }
      // カード・システム情報に当たったら、はずんで外へ
      obs.forEach((o) => {
        const l = o.left - b.r;
        const rr = o.right + b.r;
        const t = o.top - b.r;
        const bt = o.bottom + b.r;
        // 跳ねている高さ（z）もふくめた、見えている位置で当たりを調べる
        //  （miffy のサイト用に変更。跳ねた毛玉が文字にかぶらないように）
        const y = b.gy - b.z;
        if (b.gx <= l || b.gx >= rr || y <= t || y >= bt) return;
        const pen = [b.gx - l, rr - b.gx, y - t, bt - y];
        const m = pen.indexOf(Math.min(...pen));
        if (m === 0) { b.gx = l; b.vx = -Math.abs(b.vx); }
        if (m === 1) { b.gx = rr; b.vx = Math.abs(b.vx); }
        if (m === 2) { b.gy += t - y; b.vy = -Math.abs(b.vy); }
        if (m === 3) { b.gy += bt - y; b.vy = Math.abs(b.vy); }
      });
      b.rot += (b.vx * dt * 180) / (Math.PI * b.r); // 転がった分だけ回る
      // 見えている位置（猫がねらうのはここ）
      b.x = b.gx;
      b.y = b.gy - b.z;
      b.el.style.transform = `translate(${(b.gx - b.r).toFixed(1)}px, ${(b.gy - b.r).toFixed(1)}px)`;
      b.body.style.transform = `translateY(${(-b.z).toFixed(1)}px) rotate(${b.rot.toFixed(1)}deg)`;
      const sh = Math.max(0.35, 1 - b.z / 140);
      b.shadow.style.transform = `scale(${sh.toFixed(2)})`;
      b.shadow.style.opacity = (0.35 + 0.65 * sh).toFixed(2);
    });
  }

  // ---------- 猫じゃらし（右クリックで切りかえ） ----------
  //  マウスの先に猫じゃらしが付き、穂先はばねのように少し遅れてゆれる。猫はみんな穂先を目で追い、
  //  近くの猫は前足をのばす。ときどき1匹が穂先めがけて飛びこみ、そのまま画面の外へ消えていく
  const tease = { on: false, svg: null, stick: null, head: null, x: 0, y: 0, vx: 0, vy: 0, nextPounce: 0, pouncing: false };
  const pointer = () => (tease.on ? (mouse ? tease : null) : mouse);
  function buildTeaser() {
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'teaser');
    svg.innerHTML = '<path class="ts-stick"/>' +
      '<g class="ts-head"><path class="ts-fluff" d="M-22 0 Q-12 -9 4 -7 Q16 -5 20 0 Q16 5 4 7 Q-12 9 -22 0 Z"/>' +
      '<path class="ts-hair" d="M-18 -3 l-4 -5 M-12 -6 l-2 -6 M-5 -7 l0 -6 M2 -7 l2 -6 M9 -6 l3 -5 M15 -4 l4 -4 M-18 3 l-4 5 M-12 6 l-2 6 M-5 7 l0 6 M2 7 l2 6 M9 6 l3 5 M15 4 l4 4 M20 0 l6 0"/></g>';
    root.appendChild(svg);
    tease.svg = svg;
    tease.stick = svg.querySelector('.ts-stick');
    tease.head = svg.querySelector('.ts-head');
  }
  function setTeasing(on) {
    tease.on = on;
    root.classList.toggle('is-teasing', on);
    document.documentElement.classList.toggle('neko-teasing', on);
    if (on) {
      if (!tease.svg) buildTeaser();
      if (mouse) { tease.x = mouse.x; tease.y = mouse.y; }
      tease.vx = 0;
      tease.vy = 0;
      tease.nextPounce = performance.now() + 1800;
      // なでられ中の猫は、なでるのをやめる
      all.forEach((a) => { if (a.holds.has('pet')) { a.el.classList.remove('is-petted'); a.pet.style.transform = ''; release(a, 'pet'); } });
    }
    if (tease.svg) tease.svg.style.display = on ? '' : 'none';
  }
  function moveTeaser(dt, now) {
    if (!tease.on || !mouse) { if (tease.svg) tease.svg.style.opacity = '0'; return; }
    tease.svg.style.opacity = '1';
    // 穂先：ばねで引っぱられて、少し遅れてゆれる
    const k = 90;
    const damp = 9;
    tease.vx += ((mouse.x - tease.x) * k - tease.vx * damp) * dt;
    tease.vy += ((mouse.y - tease.y) * k - tease.vy * damp) * dt;
    tease.x += tease.vx * dt;
    tease.y += tease.vy * dt;
    // 持ち手はマウスの右下。棒は穂先の遅れの分だけしなる
    const hx = mouse.x + 70;
    const hy = mouse.y + 90;
    const cx = (hx + tease.x) / 2 + (tease.x - mouse.x) * 0.9 + 10;
    const cy = (hy + tease.y) / 2 + (tease.y - mouse.y) * 0.9 - 10;
    tease.stick.setAttribute('d', `M${hx.toFixed(1)} ${hy.toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${tease.x.toFixed(1)} ${tease.y.toFixed(1)}`);
    const ang = (Math.atan2(tease.y - cy, tease.x - cx) * 180) / Math.PI;
    const wob = Math.sin(now / 120) * 6;
    tease.head.setAttribute('transform', `translate(${tease.x.toFixed(1)} ${tease.y.toFixed(1)}) rotate(${(ang + wob).toFixed(1)})`);
    // ときどき1匹が飛びこむ
    if (!tease.pouncing && now > tease.nextPounce) {
      tease.nextPounce = now + 3500 + Math.random() * 3000;
      pounce(now);
    }
  }
  // 点 (sx, sy) から向き (dx, dy) へ進んだとき、長方形 r に入るまでの距離（入らなければ Infinity）
  function rayRect(sx, sy, dx, dy, r) {
    let t0 = -Infinity;
    let t1 = Infinity;
    const axes = [[sx, dx, r.left, r.right], [sy, dy, r.top, r.bottom]];
    for (const [p, d, lo, hi] of axes) {
      if (Math.abs(d) < 1e-6) { if (p < lo || p > hi) return Infinity; continue; }
      let a1 = (lo - p) / d;
      let a2 = (hi - p) / d;
      if (a1 > a2) [a1, a2] = [a2, a1];
      t0 = Math.max(t0, a1);
      t1 = Math.min(t1, a2);
    }
    return t0 > 0 && t0 <= t1 ? t0 : Infinity;
  }
  // 1匹が猫じゃらしに飛びこんで、そのまま画面の外へ消えていく（カードなどの下にもぐったら、そこで消える）
  function pounce(now) {
    const cand = all.filter((a) => !a.fixed && !a.holds.has('pet') && a.el.dataset.edge);
    if (!cand.length) return;
    // 穂先に近い猫ほど選ばれやすい
    cand.sort((p, q) => {
      const rp = p.el.getBoundingClientRect();
      const rq = q.el.getBoundingClientRect();
      return Math.hypot(rp.left + rp.width / 2 - tease.x, rp.top + rp.height / 2 - tease.y)
        - Math.hypot(rq.left + rq.width / 2 - tease.x, rq.top + rq.height / 2 - tease.y);
    });
    const a = cand[Math.floor(Math.random() * Math.min(3, cand.length))];
    clearTimeout(a.timer);
    reset(a);
    a.holds.clear();
    a.reach = 0;
    a.arm.style.opacity = '0';
    a.pouncing = true;
    tease.pouncing = true;
    const W = root.clientWidth;
    const H = root.clientHeight;
    const r = a.el.getBoundingClientRect();
    const sx = r.left + r.width / 2;
    const sy = r.top + r.height / 2;
    // 穂先を通って、その先の画面の外まで。途中でカードなどの下にもぐったら、そこで消える
    let dx = tease.x - sx;
    let dy = tease.y - sy;
    const len = Math.hypot(dx, dy) || 1;
    dx /= len;
    dy /= len;
    let t = Infinity;
    if (dx > 0) t = Math.min(t, (W + 160 - sx) / dx);
    if (dx < 0) t = Math.min(t, (-160 - sx) / dx);
    if (dy > 0) t = Math.min(t, (H + 160 - sy) / dy);
    if (dy < 0) t = Math.min(t, (-160 - sy) / dy);
    let under = false;
    obstacles().forEach((o) => {
      const hit = rayRect(sx, sy, dx, dy, o);
      if (hit + 40 < t) { t = hit + 40; under = true; } // 少しもぐってから消える
    });
    const rot = (Math.atan2(dx, -dy) * 180) / Math.PI; // 頭を進む向きへ
    const base = a.el.style.transform || 'rotate(0deg)';
    const fx = dx * t;
    const fy = dy * t;
    // 体は全部見せる（重なり順はカードやシステム情報のうしろのまま）
    a.el.style.clipPath = 'none';
    a.actor.style.transform = 'translateY(0)';
    const T = 520 + Math.min(900, t * 0.9);
    const kf = [
      { transform: `${base}`, opacity: 1, offset: 0, easing: 'cubic-bezier(.4, 0, .6, 1)' },
      { transform: `translate(0px, 0px) rotate(${rot}deg) scale(.92, 1.08)`, opacity: 1, offset: 0.12, easing: 'cubic-bezier(.2, .7, .4, 1)' }, // ためて
    ];
    if (len < t) {
      // 穂先へ飛びこむ
      kf.push({ transform: `translate(${dx * len}px, ${dy * len}px) rotate(${rot}deg) scale(.85, 1.25)`, opacity: 1,
        offset: 0.12 + 0.5 * (len / t), easing: 'cubic-bezier(.5, 0, .9, .6)' });
    }
    // そのまま外へ（カードなどの下にもぐったときは、小さくなって消える）
    kf.push({ transform: `translate(${fx}px, ${fy}px) rotate(${rot + 30}deg) scale(${under ? '.45, .6' : '.7, 1.1'})`, opacity: under ? 0 : 1, offset: 1 });
    const fly = a.el.animate(kf, { duration: T });
    // 穂先を通るとき、前足をのばしてつかもうとする
    a.side = Math.random() < 0.5 ? -1 : 1;
    armScript(a, T, a.side, (u) => ({ px: 55 + a.side * 10, py: -10, env: ramp(u, 0.25, 0.42, 0.6, 0.8), swipe: u > 0.4 && u < 0.5 ? 1 : 0 }));
    const drawFly = () => {
      if (!a.pouncing) return;
      drawScript(a, performance.now());
      requestAnimationFrame(drawFly);
    };
    requestAnimationFrame(drawFly);
    fly.onfinish = () => {
      a.pouncing = false;
      tease.pouncing = false;
      a.armScript = null;
      a.arm.style.opacity = '0';
      a.hand = null;
      a.el.style.clipPath = '';
      a.actor.style.transform = '';
      a.el.dataset.edge = '';
      reset(a);
      fly.cancel();
      schedule(a, 1800 + Math.random() * 1800); // しばらくして、また端から顔を出す
    };
  }

  function bindMouse() {
    window.addEventListener('pointermove', (e) => { mouse = { x: e.clientX, y: e.clientY }; }, { passive: true });
    // 右クリック：猫じゃらしにする／もどす（ページの何もない所だけ。入力欄・リンク・ボタンの上では、ふつうのメニューを出す）
    window.addEventListener('contextmenu', (e) => {
      if (opts.rightClick === false || gone()) return;
      const t = e.target;
      if (t && t.closest && t.closest('input, textarea, select, a, button, [contenteditable=""], [contenteditable="true"], .neko-no-teaser')) return;
      const sel = window.getSelection && String(window.getSelection());
      if (sel) return; // 文字を選んでいるときは、ふつうのメニュー
      e.preventDefault();
      if (night) return; // 夜は猫じゃらしにしない（みんな寝ている）
      mouse = { x: e.clientX, y: e.clientY };
      setTeasing(!tease.on);
    });
    document.addEventListener('mouseout', (e) => { if (e.relatedTarget) return; mouse = null; all.forEach((a) => { a.reach = 0; a.arm.style.opacity = '0'; a.pet.style.transform = ''; if (a.holds.has('reach')) release(a, 'reach'); }); });
    if (opts.yarn !== false) startBalls();
    requestAnimationFrame(frame);

    all.forEach((a) => {
      // なでる：マウスを乗せると目を細めて傾く（その間は引っこまない）
      a.el.addEventListener('pointerover', () => {
        if (a.holds.has('pet') || tease.on || a.pouncing) return; // 猫じゃらしのときは、なでない
        a.pet.style.transform = '';
        a.el.classList.add('is-petted');
        hold(a, 'pet');
      });
      a.el.addEventListener('pointermove', (e) => { if (a.holds.has('pet')) stroke(a, e); });
      a.el.addEventListener('pointerout', (e) => {
        if (e.relatedTarget && a.el.contains(e.relatedTarget)) return;
        a.el.classList.remove('is-petted');
        a.pet.style.transform = '';
        a.petLast = null;
        release(a, 'pet');
      });
      // クリック：びっくりする。まんなかの猫は跳ねるだけ、ほかの猫は引っこむ
      a.el.addEventListener('click', (e) => {
        e.stopPropagation();
        if (night) return; // 夜はなでることしかできない
        a.holds.clear();
        a.reach = 0;
        a.arm.style.opacity = '0';
        a.pet.style.transform = '';
        a.el.classList.remove('is-petted');
        if (a.fixed) { BOSS.surprise(a); return; }
        const T = SPECIAL.surprise(a);
        schedule(a, T + 1500 + Math.random() * 1500);
      });
    });
  }

  // ---------- まんなかの猫（カードの上にいつも座っている。引っこまない） ----------
  const BASE = 'translateY(4%)';
  const BOSS = {
    idle: [
      (a) => { blink(a, 1200, 0.2); return 1200; },
      (a) => { look(a, 2600, 0, 1); return 2600; },
      (a) => { twitch(a, 1600, 0.1); return 1600; },
      (a) => { wag(a, 2600, 0, 4, 22); return 2600; },
      (a) => { happy(a, 2400, 0.15, 0.75); return 2400; },
      (a) => { blink(a, 2000, 0.15, true); return 2000; },
      (a) => {
        play(a.head, [[0, 'rotate(0)'], [0.25, 'rotate(-9deg)'], [0.55, 'rotate(-9deg)'], [0.8, 'rotate(0)'], [1, 'rotate(0)']], 2600);
        return 2600;
      },
      (a) => { // あくび
        const T = 2800;
        play(a.eyes, [[0, 'scaleY(1)'], [0.1, 'scaleY(.08)'], [0.6, 'scaleY(.08)'], [0.7, 'scaleY(.5)'], [0.76, 'scaleY(.12)'], [0.86, 'scaleY(1)'], [1, 'scaleY(1)']], T);
        play(a.mouth, [[0, 'scale(0)'], [0.14, 'scale(0)'], [0.3, 'scale(1.05, 1.2)'], [0.5, 'scale(1, 1.1)'], [0.62, 'scale(0)'], [1, 'scale(0)']], T);
        return T;
      },
    ],
    surprise(a) {
      reset(a);
      play(a.actor, [[0, BASE], [0.3, 'translateY(-14%) scale(.94, 1.08)', QUICK], [0.6, 'translateY(6%) scale(1.06, .94)'], [1, `${BASE} scale(1)`]], 700);
      play(a.eyes, [[0, 'scale(1)'], [0.15, 'scale(1.45)'], [0.75, 'scale(1.45)'], [1, 'scale(1)']], 1100);
      play(a.earL, [[0, 'rotate(0)'], [0.2, 'rotate(-14deg)'], [0.75, 'rotate(-14deg)'], [1, 'rotate(0)']], 1100);
      play(a.earR, [[0, 'rotate(0)'], [0.2, 'rotate(14deg)'], [0.75, 'rotate(14deg)'], [1, 'rotate(0)']], 1100);
    },
    cheer(a) {
      const T = 2000;
      reset(a);
      play(a.actor, [[0, BASE], [0.18, 'translateY(-12%) scale(.94, 1.08)', QUICK], [0.36, 'translateY(6%) scale(1.06, .94)'],
        [0.54, 'translateY(-10%) scale(.95, 1.06)', QUICK], [0.72, 'translateY(6%) scale(1.05, .95)'], [1, `${BASE} scale(1)`]], T);
      happy(a, T + 800, 0.1, 0.8);
      wag(a, T, 0.1, 4, 24);
    },
  };
  function bossLoop(a) {
    const tick = () => {
      if (gone()) return;
      if (!night && !a.holds.size && !busy(a)) BOSS.idle[Math.floor(Math.random() * BOSS.idle.length)](a);
      setTimeout(tick, 1800 + Math.random() * 2200);
    };
    setTimeout(tick, 900);
  }
  function placeBoss(a) {
    if (!card) return;
    // miffy のサイト用：card の中の層にいるときは、card を基準に置く（スクロールしても JavaScript で動かさなくてよい）
    if (localStage && a.el.parentNode === localStage) {
      const w = a.el.offsetWidth;
      const h = a.el.offsetHeight;
      a.el.style.left = `${card.clientWidth / 2 - w / 2}px`;
      a.el.style.top = `${3 - h}px`;
      a.el.style.transform = 'rotate(0deg)';
      a.el.dataset.edge = 'cardTop';
      a.el.dataset.pos = String(card.getBoundingClientRect().left + card.clientWidth / 2);
      a.rot = 0;
      return;
    }
    const c = card.getBoundingClientRect();
    place(a, 'cardTop', c.left + c.width / 2);
  }

  // ---------- 完了のお祝い ----------
  // 何度でも呼べる（例：保存できたとき・問題に正解したとき）
  function celebrate() {
    if (!started || gone()) return;
    if (reduce || night) return;
    const movers = all.filter((a) => !a.fixed);
    all.filter((a) => a.fixed).forEach((a) => BOSS.cheer(a));
    movers.forEach((a) => {
      clearTimeout(a.timer);
      a.holds.clear();
      a.el.classList.remove('is-petted');
      a.el.dataset.edge = '';
      reset(a);
    });
    movers.forEach((a, i) => {
      setTimeout(() => {
        if (gone()) return;
        if (!choose(a, all)) { schedule(a, 600); return; }
        schedule(a, SPECIAL.cheer(a) + gap());
      }, i * 90);
    });
  }
  function toEl(x) { return typeof x === 'string' ? document.querySelector(x) : (x || null); }
  function start(options = {}) {
    if (started) return;
    opts = options || {};
    if (!document.body) { document.addEventListener('DOMContentLoaded', () => start(options)); return; }
    // 猫の層（画面いっぱい。マウスの操作は、猫と毛玉の上でだけ受けとり、ほかはページへ通す）
    root = document.createElement('div');
    root.className = 'neko-stage';
    root.setAttribute('aria-hidden', 'true');
    const z = Number.isFinite(opts.zIndex) ? opts.zIndex : 1;
    root.style.zIndex = String(z);
    document.body.appendChild(root);
    card = toEl(opts.card);
    if (card) {
      // カードを猫の層より上に（猫はカードのうしろから顔を出す）
      const cs = getComputedStyle(card);
      if (cs.position === 'static') card.style.position = 'relative';
      if (cs.zIndex === 'auto' || Number(cs.zIndex) <= z) card.style.zIndex = String(z + 1);
    }
    const count = Math.max(0, Math.min(16, Number.isFinite(opts.count) ? Math.round(opts.count) : CAST.length));
    // 猫たちを作る（大・中・小をくり返す）
    for (let i = 0; i < count; i += 1) {
      const size = CAST[i % CAST.length];
      const f = document.createElement('div');
      f.className = `edge-friend size-${size}`;
      f.dataset.friend = 'cat';
      build(f);
      root.appendChild(f);
    }
    // まんなかの猫（ほかより少し大きい。カードの上にいつも座っている）
    let bossEl = null;
    if (card && opts.boss !== false) {
      bossEl = document.createElement('div');
      bossEl.className = 'edge-friend size-boss is-boss';
      bossEl.dataset.friend = 'cat';
      build(bossEl);
      // miffy のサイト用：画面に固定された層ではなく、card の中の層に置く
      //  （スマホでスクロールしたとき、猫が遅れてついてきて、かくかく・残像になるのを防ぐ）
      localStage = document.createElement('div');
      localStage.className = 'neko-stage neko-stage-local';
      localStage.setAttribute('aria-hidden', 'true');
      localStage.style.zIndex = String(z);
      card.appendChild(localStage);
      localStage.appendChild(bossEl);
    }
    all = [...root.querySelectorAll('.edge-friend'), ...(bossEl ? [bossEl] : [])].map(parts);
    const boss = bossEl ? all.find((a) => a.el === bossEl) : null;
    if (boss) {
      boss.fixed = true;
      boss.actor.style.transform = BASE;
      placeBoss(boss);
      // カードの大きさや画面の大きさが変わったら、まんなかの猫も付いていく
      window.addEventListener('resize', () => placeBoss(boss));
      if (typeof ResizeObserver === 'function') new ResizeObserver(() => placeBoss(boss)).observe(card);
      // （miffy のサイト用：card の中にいるので、スクロールのたびに置き直す必要はない）
    }
    started = true;
    bindTheme();
    // miffy のサイト用：画面の大きさが変わったら（スマホのアドレスバーが出たり消えたりしたときも）、
    //  端から顔を出している猫を、新しい端にくっつけ直す
    window.addEventListener('resize', () => {
      all.forEach((a) => {
        if (!a.fixed && !a.pouncing && a.el.dataset.edge) place(a, a.el.dataset.edge, Number(a.el.dataset.pos));
      });
    });

    reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)
      || typeof Element.prototype.animate !== 'function';
    if (reduce) {
      // 動かさず、下の端に並べて顔を出した姿で止める
      const W = root.clientWidth;
      const movers = all.filter((a) => !a.fixed);
      movers.forEach((a, i) => { place(a, 'bottom', W * (0.05 + (0.9 * (i + 0.5)) / movers.length)); a.actor.style.transform = 'translateY(6%)'; });
      return;
    }
    bindMouse();
    if (boss) bossLoop(boss);
    all.filter((a) => !a.fixed).forEach((a, i) => schedule(a, 80 + i * 260)); // 最初から次々に出てくる
  }
  // 隠す／また出す
  function pause() {
    if (!root) return;
    root.hidden = true;
    if (localStage) localStage.hidden = true;
    if (tease.on) setTeasing(false);
  }
  function resume() {
    if (!root) return;
    root.hidden = false;
    if (localStage) localStage.hidden = false;
    wake();
  }

  // ---------- ホワイトモード／ダークモード（右上で切りかえ。はじめはホワイト） ----------
  //  ダーク（夜）：三日月・またたく星・ときどき流れ星。猫はみんな寝ていて（目を閉じて、ゆっくり息をする）、
  //  ときどき「Zz」。できるのはなでることだけで、なでると寝言を言う。毛玉と猫じゃらしはお休み
  let night = false;
  const NIGHT_EDGES = ['bottom', 'bottom', 'bottom', 'cardTop', 'cardTop', 'left', 'right'];
  let sky = null;
  function buildSky() {
    sky = document.createElement('div');
    sky.className = 'night-sky neko-night-sky'; // ページのうしろに出す（body の背景が無い所で見える）
    sky.setAttribute('aria-hidden', 'true');
    let html = '<div class="moon"></div>';
    for (let i = 0; i < 70; i += 1) {
      const big = Math.random() < 0.15;
      html += `<i class="star${big ? ' big' : ''}" style="left:${(Math.random() * 100).toFixed(2)}%;top:${(Math.random() * 100).toFixed(2)}%;`
        + `animation-delay:${(-Math.random() * 4).toFixed(2)}s;animation-duration:${(2.5 + Math.random() * 3).toFixed(2)}s"></i>`;
    }
    sky.innerHTML = html;
    document.body.insertBefore(sky, document.body.firstChild);
  }
  // 流れ星：左上から右下へ、すっと流れて消える
  function shootingStar() {
    if (!night || gone()) return;
    const W = root.clientWidth;
    const H = root.clientHeight;
    const st = document.createElement('i');
    st.className = 'shooting';
    const x = W * (0.1 + Math.random() * 0.7);
    const y = H * (0.02 + Math.random() * 0.3);
    const ang = 20 + Math.random() * 25;
    const dist = 260 + Math.random() * 260;
    st.style.left = `${x}px`;
    st.style.top = `${y}px`;
    sky.appendChild(st);
    const rad = (ang * Math.PI) / 180;
    st.animate([
      { transform: `rotate(${ang}deg) translateX(0) scaleX(.2)`, opacity: 0 },
      { transform: `rotate(${ang}deg) translateX(${dist * 0.3}px) scaleX(1)`, opacity: 1, offset: 0.25 },
      { transform: `rotate(${ang}deg) translateX(${dist}px) scaleX(.6)`, opacity: 0 }],
    { duration: 1100 + Math.random() * 500, easing: 'cubic-bezier(.3, 0, .7, 1)' }).onfinish = () => st.remove();
    void rad;
  }
  // 寝ている猫から、ときどき「Zz」
  function snore() {
    if (!night || gone()) return;
    const sleepers = all.filter((a) => !a.holds.has('pet'));
    if (sleepers.length) purrText(sleepers[Math.floor(Math.random() * sleepers.length)], ['z', 'Zz', 'zzZ', 'Z…'], 'is-z');
  }
  // 寝かせる：端に顔を出して目を閉じ、ゆっくり息をする（場所はそのまま動かない）
  function sleepPose(a) {
    reset(a);
    if (!a.fixed) a.actor.style.transform = `translateY(${10 + Math.random() * 8}%)`;
    const T = 3000 + Math.random() * 1400;
    a.head.animate([
      { transform: 'scale(1, 1)' }, { transform: 'scale(1.02, 1.035)', offset: 0.45 }, { transform: 'scale(1, 1)' }],
    { duration: T, iterations: Infinity, easing: 'ease-in-out', delay: -Math.random() * T });
  }
  function goNight() {
    all.forEach((a) => {
      clearTimeout(a.timer);
      a.holds.clear();
      a.pouncing = false;
      a.el.classList.remove('is-petted', 'is-purring');
      a.el.style.clipPath = '';
      a.pet.style.transform = '';
      a.arm.style.opacity = '0';
      a.gaze.style.transform = '';
      a.reach = 0;
      a.hand = null;
      a.el.getAnimations().forEach((x) => x.cancel());
      reset(a);
      if (!a.fixed) { a.actor.style.transform = ''; a.el.dataset.edge = ''; }
    });
    const boss = all.find((a) => a.fixed);
    if (boss) placeBoss(boss);
    all.filter((a) => !a.fixed).forEach((a) => {
      if (choose(a, all, [], NIGHT_EDGES)) sleepPose(a);
    });
    if (boss) sleepPose(boss);
  }
  let nightTimers = [];
  function setNight(on) {
    if (on === night) return;
    night = on;
    root.classList.toggle('is-night', on);
    if (localStage) localStage.classList.toggle('is-night', on);
    document.documentElement.classList.toggle('neko-night', on);
    document.querySelectorAll('[data-neko-theme]').forEach((b) => {
      const sel = (b.dataset.nekoTheme === 'dark') === on;
      b.classList.toggle('is-on', sel);
      b.setAttribute('aria-pressed', sel ? 'true' : 'false');
    });
    nightTimers.forEach(clearInterval);
    nightTimers = [];
    if (on) {
      if (!sky && opts.sky !== false) buildSky();
      if (tease.on) setTeasing(false);
      if (!reduce) {
        goNight();
        nightTimers.push(setInterval(() => { if (Math.random() < 0.6) shootingStar(); }, 2600));
        nightTimers.push(setInterval(snore, 1700));
      }
    } else if (!reduce) {
      // 朝：みんな起きて、また顔を出しはじめる
      all.forEach((a, i) => {
        a.el.getAnimations().forEach((x) => x.cancel());
        reset(a);
        a.gaze.style.transform = '';
        if (a.fixed) a.actor.style.transform = BASE;
        else { a.actor.style.transform = ''; a.el.dataset.edge = ''; schedule(a, 120 + i * 220); }
      });
    }
  }
  function bindTheme() {
    document.querySelectorAll('[data-neko-theme]').forEach((b) => {
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        setNight(b.dataset.nekoTheme === 'dark');
      });
    });
  }

  // 隠していたのをまた出したとき：猫たちをもう一度動かす
  function wake() {
    if (!started || reduce || gone()) return;
    if (tease.on) setTeasing(false);
    if (night) { goNight(); lastNow = 0; requestAnimationFrame(frame); return; }
    all.forEach((a, i) => {
      clearTimeout(a.timer);
      a.holds.clear();
      a.pouncing = false;
      a.el.classList.remove('is-petted', 'is-purring');
      a.el.style.clipPath = '';
      a.pet.style.transform = '';
      a.arm.style.opacity = '0';
      a.reach = 0;
      a.hand = null;
      reset(a);
      if (a.fixed) a.actor.style.transform = BASE;
      else { a.actor.style.transform = ''; a.el.dataset.edge = ''; schedule(a, 80 + i * 260); }
    });
    const boss = all.find((a) => a.fixed);
    if (boss) { placeBoss(boss); bossLoop(boss); }
    lastNow = 0;
    requestAnimationFrame(frame);
  }

  return { start, art, perform, celebrate, wake, pause, resume, setNight: (on) => setNight(!!on), setTeasing: (on) => { if (!night) setTeasing(!!on); }, actions: [...NAMES, 'cheer'] };
})();

