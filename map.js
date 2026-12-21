/* 蜿蜒關卡地圖（全系列統一）— 由下往上爬的 S 型路線；THEME: lane，關卡數: 8 */
(function () {
  "use strict";
  const THEME = "lane", N = 8;
  const W = 390, GAP = 118, TOPY = 524, H = 150 + (N - 1) * GAP + TOPY;
  const NODES = [];
  for (let i = 0; i < N; i++) NODES.push([i % 2 === 0 ? 104 : 286, H - 150 - i * GAP]);
  const FORK = [195, TOPY - 84];
  const LM = { endless: [108, TOPY - 224], daily: [282, TOPY - 224] };

  function roadPath() {
    let d = "M195 " + (H - 68) + " C195 " + (H - 104) + " 104 " + (H - 108) + " 104 " + (H - 150);
    for (let i = 0; i < N - 1; i++) {
      const a = NODES[i], b = NODES[i + 1], my = (a[1] + b[1]) / 2;
      d += " C" + a[0] + " " + my + " " + b[0] + " " + my + " " + b[0] + " " + b[1];
    }
    const a = NODES[N - 1], my = (a[1] + FORK[1]) / 2;
    d += " C" + a[0] + " " + my + " " + FORK[0] + " " + my + " " + FORK[0] + " " + FORK[1];
    return d;
  }
  function branch(to) {
    const my = (FORK[1] + to[1]) / 2 + 8;
    return "M" + FORK[0] + " " + FORK[1] + " C" + FORK[0] + " " + my + " " + to[0] + " " + (to[1] + 60) + " " + to[0] + " " + (to[1] + 30);
  }

  function sh(x, y, rx, ry) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" fill="#5a4636" opacity=".13"/>'; }
  function tree(x, y, s, fruit) {
    s = s || 1;
    let o = '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')">';
    o += sh(4, 3, 26, 8);
    o += '<rect x="-5" y="-26" width="10" height="28" rx="4" fill="#9a6a45"/><rect x="-5" y="-26" width="4" height="28" rx="2" fill="#b07d52"/>';
    o += '<circle cx="-15" cy="-36" r="18" fill="#6fb85a"/><circle cx="15" cy="-36" r="18" fill="#6fb85a"/><circle cx="0" cy="-50" r="21" fill="#7cc466"/>';
    o += '<circle cx="-15" cy="-39" r="15" fill="#83cf6c"/><circle cx="14" cy="-39" r="15" fill="#83cf6c"/><circle cx="0" cy="-53" r="18" fill="#8ed676"/>';
    o += '<ellipse cx="-7" cy="-60" rx="8" ry="5" fill="#a8e38e" opacity=".8"/>';
    if (fruit) { const c = fruit === "orange" ? "#f4a04a" : "#f07a6a"; [[-14, -40], [12, -36], [2, -52], [-4, -30], [16, -48]].forEach(function (p) { o += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="3.6" fill="' + c + '"/><circle cx="' + (p[0] - 1) + '" cy="' + (p[1] - 1.2) + '" r="1.2" fill="#fff" opacity=".6"/>'; }); }
    return o + "</g>";
  }
  function bush(x, y, s, flowers) {
    s = s || 1;
    let o = '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')">' + sh(2, 2, 20, 6);
    o += '<ellipse cx="0" cy="-9" rx="20" ry="12" fill="#74bf5e"/><ellipse cx="-8" cy="-13" rx="11" ry="8" fill="#86cf6c"/><ellipse cx="8" cy="-12" rx="10" ry="7" fill="#86cf6c"/>';
    if (flowers) { const cs = ["#f7a8c0", "#fff4d6", "#f9d36b", "#f7a8c0", "#ffffff"]; [[-12, -12], [-3, -17], [7, -14], [13, -8], [-7, -6]].forEach(function (p, i) { o += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="3" fill="' + cs[i] + '"/>'; }); }
    return o + "</g>";
  }
  function flowers(x, y, s) {
    s = s || 1;
    let o = '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')">';
    const cs = ["#f59ab4", "#fff7e0", "#f6c85a", "#f2a07a", "#ffffff"];
    [[0, 0], [11, -4], [20, 2], [6, 7], [16, 9], [-8, 5]].forEach(function (p, i) {
      o += '<path d="M' + p[0] + ' ' + p[1] + ' v7" stroke="#5fa84f" stroke-width="1.6"/><circle cx="' + p[0] + '" cy="' + p[1] + '" r="4.2" fill="' + cs[i % 5] + '"/><circle cx="' + p[0] + '" cy="' + p[1] + '" r="1.6" fill="#f0a93a"/>';
    });
    return o + "</g>";
  }
  function house(x, y, s, roof) {
    s = s || 1; roof = roof || "#e8826a";
    let o = '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')">' + sh(4, 3, 42, 9);
    o += '<rect x="-34" y="-46" width="68" height="46" rx="6" fill="#fff1d6"/><rect x="16" y="-46" width="18" height="46" rx="6" fill="#f1dfbf"/>';
    o += '<path d="M-42 -42 L0 -76 L42 -42 Q44 -38 38 -38 L-38 -38 Q-44 -38 -42 -42Z" fill="' + roof + '"/>';
    o += '<path d="M-42 -42 L0 -76 L0 -38 L-38 -38 Q-44 -38 -42 -42Z" fill="#fff" opacity=".13"/>';
    o += '<path d="M-36 -40 L36 -40" stroke="#c9654f" stroke-width="3" stroke-linecap="round" opacity=".55"/>';
    o += '<rect x="-8" y="-26" width="16" height="26" rx="7" fill="#a8704a"/><circle cx="4" cy="-13" r="1.6" fill="#ffe6a8"/>';
    o += '<rect x="-27" y="-32" width="14" height="13" rx="4" fill="#9fd3ea" stroke="#fffaf0" stroke-width="2"/><rect x="13" y="-32" width="14" height="13" rx="4" fill="#9fd3ea" stroke="#fffaf0" stroke-width="2"/>';
    o += '<rect x="-3" y="-70" width="7" height="12" rx="2" fill="#d9c3a3"/>';
    return o + "</g>";
  }
  function lamp(x, y, s) {
    s = s || 1;
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')">' + sh(2, 1, 9, 3) +
      '<rect x="-2.5" y="-52" width="5" height="52" rx="2.5" fill="#6d7a6a"/><rect x="-7" y="-3" width="14" height="4" rx="2" fill="#5d6a5a"/>' +
      '<circle cx="0" cy="-56" r="11" fill="#ffe7a0" opacity=".35"/><circle cx="0" cy="-56" r="6.5" fill="#fff3c4" stroke="#6d7a6a" stroke-width="2"/><path d="M-7 -63 h14 l-3 -4 h-8z" fill="#6d7a6a"/></g>';
  }
  function bench(x, y, s, flip) {
    s = s || 1;
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + (flip ? -s : s) + ' ' + s + ')">' + sh(2, 2, 24, 5) +
      '<rect x="-22" y="-12" width="44" height="6" rx="3" fill="#c98f5c"/><rect x="-22" y="-24" width="44" height="5" rx="2.5" fill="#d9a06a"/><rect x="-22" y="-18" width="44" height="4" rx="2" fill="#d9a06a"/>' +
      '<rect x="-18" y="-22" width="3.5" height="22" rx="1.5" fill="#6f7a66"/><rect x="14.5" y="-22" width="3.5" height="22" rx="1.5" fill="#6f7a66"/></g>';
  }
  function signalDeco(x, y, s) {
    s = s || 1;
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')">' + sh(2, 1, 9, 3) +
      '<rect x="-2.5" y="-46" width="5" height="46" rx="2.5" fill="#7b7468"/><rect x="-9" y="-76" width="18" height="34" rx="7" fill="#5f6b5a"/>' +
      '<circle cx="0" cy="-68" r="4.2" fill="#f28b7d"/><circle cx="0" cy="-59" r="4.2" fill="#f6d36f"/><circle cx="0" cy="-50" r="4.2" fill="#8fdca2"/>' +
      '<circle cx="0" cy="-50" r="7" fill="#8fdca2" opacity=".35"/></g>';
  }
  function crosswalk(x, y, rot) {
    let o = '<g transform="translate(' + x + ' ' + y + ') rotate(' + (rot || 0) + ')">';
    for (let i = -3; i <= 3; i++) o += '<rect x="' + (i * 7 - 2.2) + '" y="-16" width="4.4" height="32" rx="1.5" fill="#fffaf0" opacity=".9"/>';
    return o + "</g>";
  }
  function carDeco(x, y, s, color, rot) {
    s = s || 1; color = color || "#f2a07a";
    let o = '<g transform="translate(' + x + ' ' + y + ') rotate(' + (rot || 0) + ') scale(' + s + ')">' + sh(2, 3, 22, 6);
    o += '<circle cx="-12" cy="0" r="5" fill="#4f4740"/><circle cx="12" cy="0" r="5" fill="#4f4740"/>';
    o += '<rect x="-22" y="-13" width="44" height="13" rx="6" fill="' + color + '"/>';
    o += '<path d="M-13 -12 Q-11 -24 0 -24 Q12 -24 14 -12Z" fill="' + color + '"/><path d="M-10 -13 Q-8 -21 0 -21 L0 -13Z" fill="#cfeaf5"/><path d="M3 -21 Q10 -21 11 -13 L3 -13Z" fill="#cfeaf5"/>';
    o += '<circle cx="20" cy="-7" r="2.2" fill="#fff3c4"/><rect x="-22" y="-4" width="44" height="3" fill="#fff" opacity=".25"/>';
    return o + "</g>";
  }
  function mailbox(x, y, s) {
    s = s || 1;
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')">' + sh(1, 1, 8, 3) + '<rect x="-2" y="-18" width="4" height="18" fill="#8a6a4a"/><rect x="-9" y="-30" width="18" height="13" rx="6" fill="#e97f6a"/><rect x="-5" y="-25" width="10" height="2" rx="1" fill="#fff4e0"/></g>';
  }
  function fence(x, y, n, s) {
    s = s || 1;
    let o = '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')">';
    o += '<rect x="0" y="-15" width="' + (n * 12) + '" height="3" rx="1.5" fill="#f4e6cc"/><rect x="0" y="-8" width="' + (n * 12) + '" height="3" rx="1.5" fill="#f4e6cc"/>';
    for (let i = 0; i <= n; i++) o += '<rect x="' + (i * 12 - 1.5) + '" y="-20" width="4" height="20" rx="2" fill="#fff6e4"/>';
    return o + "</g>";
  }
  function cloud(x, y, s) {
    s = s || 1;
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')" opacity=".85"><ellipse cx="0" cy="0" rx="26" ry="11" fill="#fffdf6"/><circle cx="-8" cy="-6" r="11" fill="#fffdf6"/><circle cx="8" cy="-8" r="13" fill="#fffdf6"/></g>';
  }

  // ---------- 撈金魚裝飾 ----------

  // ---------- 新主題裝飾 ----------
  function G(x, y, s, inner) { return '<g transform="translate(' + x + ' ' + y + ') scale(' + (s || 1) + ')">' + inner + "</g>"; }
  function cone(x, y, s) {
    return G(x, y, s, sh(1, 1, 9, 3) + '<path d="M-9 0 L-5 -22 Q0 -26 5 -22 L9 0Z" fill="#f8a65e"/><rect x="-6.5" y="-15" width="13" height="4" fill="#fffaf0"/><rect x="-11" y="-2" width="22" height="4" rx="2" fill="#e88c4a"/>');
  }
  function stallBox(x, y, s, car) {
    let o = '<rect x="-24" y="-40" width="48" height="80" rx="4" fill="none" stroke="#fffaf0" stroke-width="3.5" stroke-dasharray="none" opacity=".95"/>';
    if (car) {
      o += '<rect x="-17" y="-30" width="34" height="62" rx="12" fill="' + car + '"/><rect x="-12" y="-18" width="24" height="16" rx="6" fill="#cfeaf5"/><rect x="-12" y="10" width="24" height="12" rx="5" fill="#cfeaf5" opacity=".8"/>';
      o += '<rect x="-13" y="-31" width="7" height="4" rx="2" fill="#fff3c4"/><rect x="6" y="-31" width="7" height="4" rx="2" fill="#fff3c4"/><rect x="-17" y="14" width="34" height="2" fill="#fff" opacity=".25"/>';
    } else {
      o += '<text x="0" y="8" font-size="22" font-weight="900" text-anchor="middle" fill="#fffaf0" opacity=".85">P</text>';
    }
    return G(x, y, s, o);
  }
  function parkSign(x, y, s) {
    return G(x, y, s, sh(2, 1, 10, 3) + '<rect x="-2.5" y="-58" width="5" height="58" rx="2.5" fill="#7b8794"/><rect x="-15" y="-84" width="30" height="30" rx="8" fill="#7fb5ee" stroke="#fffaf0" stroke-width="2.5"/><text x="0" y="-62" font-size="22" font-weight="900" text-anchor="middle" fill="#fffaf0">P</text>');
  }
  function meter(x, y, s) {
    return G(x, y, s, sh(1, 1, 8, 3) + '<rect x="-2" y="-34" width="4" height="34" rx="2" fill="#8a97a3"/><rect x="-8" y="-52" width="16" height="22" rx="7" fill="#7fc7b1"/><circle cx="0" cy="-43" r="4.5" fill="#fffaf0"/><rect x="-4" y="-35" width="8" height="2.5" rx="1" fill="#fffaf0" opacity=".8"/>');
  }
  function barrier(x, y, s) {
    return G(x, y, s, sh(2, 1, 26, 4) + '<rect x="-24" y="-24" width="9" height="24" rx="3" fill="#8a97a3"/><rect x="-15" y="-21" width="44" height="6" rx="3" fill="#fffaf0"/><rect x="-6" y="-21" width="8" height="6" fill="#f08a7a"/><rect x="10" y="-21" width="8" height="6" fill="#f08a7a"/><circle cx="-19.5" cy="-27" r="3" fill="#f6d36f"/>');
  }
  function planter(x, y, s) {
    return G(x, y, s, sh(2, 2, 24, 6) + '<rect x="-22" y="-12" width="44" height="14" rx="6" fill="#d9b48c"/><ellipse cx="-8" cy="-18" rx="13" ry="10" fill="#74bf5e"/><ellipse cx="8" cy="-20" rx="12" ry="10" fill="#86cf6c"/><circle cx="-4" cy="-24" r="3.2" fill="#f7a8c0"/><circle cx="11" cy="-23" r="3" fill="#fff4d6"/>');
  }
  function palm(x, y, s) {
    return G(x, y, s, sh(4, 3, 26, 7) + '<path d="M0 0 Q-6 -30 2 -58" stroke="#b98a5c" stroke-width="7" fill="none" stroke-linecap="round"/>' +
      '<path d="M2 -58 Q-22 -78 -42 -58 Q-20 -62 2 -58Z" fill="#6fbf63"/><path d="M2 -58 Q26 -80 46 -58 Q24 -62 2 -58Z" fill="#7acb6c"/><path d="M2 -58 Q-8 -88 -26 -84 Q-8 -76 2 -58Z" fill="#83d474"/><path d="M2 -58 Q16 -88 36 -82 Q14 -76 2 -58Z" fill="#6fbf63"/><circle cx="-2" cy="-56" r="4.5" fill="#a8744c"/><circle cx="6" cy="-54" r="4" fill="#a8744c"/>');
  }
  function umbrella(x, y, s, c) {
    c = c || "#f28a8a";
    return G(x, y, s, sh(2, 2, 22, 5) + '<rect x="-1.5" y="-44" width="3" height="44" rx="1.5" fill="#fffaf0"/><path d="M-26 -42 Q0 -70 26 -42Z" fill="' + c + '"/><path d="M-9 -42 Q-3 -64 0 -66 Q3 -64 9 -42Z" fill="#fffaf0" opacity=".85"/>');
  }
  function sailboat(x, y, s, c) {
    c = c || "#fffaf0";
    return G(x, y, s, '<ellipse cx="0" cy="3" rx="30" ry="5" fill="#fff" opacity=".35"/><path d="M-20 -2 H20 L14 8 H-14Z" fill="#e8826a"/><rect x="-1" y="-42" width="3" height="42" fill="#9a6a45"/><path d="M3 -40 Q22 -22 4 -6Z" fill="' + c + '"/><path d="M-4 -34 Q-18 -18 -4 -6Z" fill="#fff3c4"/>');
  }
  function lighthouse(x, y, s) {
    return G(x, y, s, sh(3, 2, 22, 6) + '<path d="M-14 0 L-9 -64 H9 L14 0Z" fill="#fff6e4"/><path d="M-12 -18 L-11 -30 H11 L12 -18Z" fill="#f28a7a"/><path d="M-10 -46 L-9.5 -56 H9.5 L10 -46Z" fill="#f28a7a"/><rect x="-11" y="-76" width="22" height="12" rx="3" fill="#ffe7a0"/><path d="M-14 -76 L0 -92 L14 -76Z" fill="#e8826a"/>');
  }
  function hwSign(x, y, s, txt) {
    return G(x, y, s, sh(2, 1, 28, 4) + '<rect x="-20" y="-40" width="4" height="40" rx="2" fill="#8a97a3"/><rect x="16" y="-40" width="4" height="40" rx="2" fill="#8a97a3"/><rect x="-32" y="-66" width="64" height="30" rx="8" fill="#5fb89a" stroke="#fffaf0" stroke-width="2.5"/><text x="0" y="-45" font-size="14" font-weight="900" text-anchor="middle" fill="#fffaf0">' + txt + '</text>');
  }
  function truckDeco(x, y, s, c, rot) {
    c = c || "#f2c45a";
    return G(x, y, s, '<g transform="rotate(' + (rot || 0) + ')">' + sh(2, 3, 32, 6) + '<circle cx="-18" cy="0" r="5" fill="#4f4740"/><circle cx="2" cy="0" r="5" fill="#4f4740"/><circle cx="22" cy="0" r="5" fill="#4f4740"/><rect x="-32" y="-26" width="40" height="24" rx="5" fill="#fffaf0"/><rect x="8" y="-20" width="22" height="18" rx="6" fill="' + c + '"/><rect x="16" y="-17" width="10" height="8" rx="3" fill="#cfeaf5"/><rect x="-26" y="-20" width="28" height="3" rx="1.5" fill="' + c + '" opacity=".7"/></g>');
  }
  function coin(x, y, s) {
    return G(x, y, s, '<ellipse cx="2" cy="12" rx="9" ry="3" fill="#5a4636" opacity=".12"/><circle cx="0" cy="0" r="10" fill="#f6c84a" stroke="#fff3c4" stroke-width="2.5"/><circle cx="0" cy="0" r="5.5" fill="none" stroke="#e5a52e" stroke-width="2"/>');
  }
  function building(x, y, s, floors, pal) {
    // floors: 層數；pal: [牆, 牆陰影, 頂]
    let o = sh(4, 3, 34, 8), h = floors * 24;
    for (let i = 0; i < floors; i++) {
      const fy = -(i + 1) * 24, c = pal[(i % 2)];
      o += '<rect x="-30" y="' + fy + '" width="60" height="24" rx="3" fill="' + c + '"/><rect x="14" y="' + fy + '" width="16" height="24" rx="3" fill="' + pal[2] + '" opacity=".35"/>';
      o += '<rect x="-22" y="' + (fy + 6) + '" width="12" height="11" rx="3.5" fill="#cfeaf5" stroke="#fffaf0" stroke-width="1.8"/><rect x="-4" y="' + (fy + 6) + '" width="12" height="11" rx="3.5" fill="#cfeaf5" stroke="#fffaf0" stroke-width="1.8"/>';
    }
    o += '<rect x="-33" y="' + (-h - 6) + '" width="66" height="9" rx="4" fill="' + pal[2] + '"/>';
    return G(x, y, s, o);
  }
  function crane(x, y, s) {
    let o = sh(3, 2, 20, 5) + '<rect x="-4" y="-120" width="8" height="120" fill="#f4c35a"/>';
    for (let i = 0; i < 6; i++) o += '<path d="M-4 ' + (-i * 20) + ' L4 ' + (-(i + 1) * 20) + ' M4 ' + (-i * 20) + ' L-4 ' + (-(i + 1) * 20) + '" stroke="#e5a52e" stroke-width="1.6"/>';
    o += '<rect x="-46" y="-132" width="100" height="8" rx="3" fill="#f4c35a"/><rect x="-60" y="-128" width="16" height="14" rx="3" fill="#a9b4bf"/><rect x="-6" y="-146" width="12" height="16" rx="3" fill="#e8826a"/>';
    o += '<path d="M34 -124 V-80" stroke="#6b5138" stroke-width="2"/><rect x="26" y="-80" width="16" height="10" rx="2" fill="#a8744c"/>';
    return G(x, y, s, o);
  }
  function balloon(x, y, s, c) {
    return G(x, y, s, '<path d="M0 0 Q-4 20 2 36" stroke="#fffaf0" stroke-width="1.5" fill="none"/><ellipse cx="0" cy="-12" rx="12" ry="15" fill="' + c + '"/><ellipse cx="-4" cy="-18" rx="3.5" ry="5" fill="#fff" opacity=".45"/><path d="M-3 3 L3 3 L0 -1Z" fill="' + c + '"/>');
  }
  function blocks(x, y, s) {
    return G(x, y, s, sh(2, 2, 26, 6) + '<rect x="-24" y="-18" width="22" height="18" rx="4" fill="#f4b6a6"/><rect x="0" y="-18" width="24" height="18" rx="4" fill="#b8dcf0"/><rect x="-12" y="-36" width="24" height="18" rx="4" fill="#f9d98a"/>');
  }
  function hardhat(x, y, s) {
    return G(x, y, s, sh(1, 1, 14, 4) + '<path d="M-14 0 Q-14 -18 0 -18 Q14 -18 14 0Z" fill="#f6c84a"/><rect x="-18" y="-3" width="36" height="5" rx="2.5" fill="#e5a52e"/><rect x="-3" y="-20" width="6" height="8" rx="2" fill="#f6c84a"/>');
  }

  function rock(x, y, s) {
    return G(x, y, s, sh(2, 2, 16, 5) + '<path d="M-16 0 Q-18 -16 -4 -20 Q12 -22 17 -8 Q19 0 14 0Z" fill="#c9c2b4"/><path d="M-10 -10 Q-4 -18 6 -17" stroke="#e6e0d2" stroke-width="3" fill="none" stroke-linecap="round"/>');
  }

  function defs() {
    return '<defs>' +
      '<linearGradient id="skyG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfe3f2"/><stop offset="1" stop-color="#d8eef4"/></linearGradient>' +
      '<linearGradient id="grassG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b3df86"/><stop offset="1" stop-color="#9fd36b"/></linearGradient>' +
      '<linearGradient id="lotG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d4f0e3"/><stop offset="1" stop-color="#b7e3cf"/></linearGradient>' +
      '<linearGradient id="seaG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a9dcf0"/><stop offset="1" stop-color="#8fcfea"/></linearGradient>' +
      '<linearGradient id="peachG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fde6d6"/><stop offset="1" stop-color="#f8cfbe"/></linearGradient>' +
      '</defs>';
  }
  function blob(o, P, c1, c2) {
    P.forEach(function (p, i) { o.s += '<ellipse cx="' + p[0] + '" cy="' + p[1] + '" rx="' + p[2] + '" ry="' + (p[2] * 0.55) + '" fill="' + (i % 2 ? c1 : c2) + '" opacity=".75"/>'; });
  }
  function sideBlobs() {
    const P = [];
    for (let y = 260; y < H - 60; y += 190) { P.push([(y * 7) % 90 + 24, y, 48 + (y % 13)]); P.push([360 - (y * 5) % 70, y + 95, 44 + (y % 9)]); }
    return P;
  }
  function skyTop(hill1, hill2) {
    let o = '<path d="M0 0 H390 V96 Q330 120 270 100 T140 104 T0 92Z" fill="url(#skyG)"/>';
    o += '<ellipse cx="70" cy="104" rx="80" ry="30" fill="' + hill1 + '"/><ellipse cx="220" cy="112" rx="100" ry="34" fill="' + hill2 + '"/><ellipse cx="350" cy="104" rx="70" ry="28" fill="' + hill1 + '"/>';
    return o + cloud(70, 40, 1) + cloud(320, 30, 0.8);
  }
  function bgFor() {
    const b = { s: "" };
    if (THEME === "garage") {
      b.s = '<rect width="' + W + '" height="' + H + '" fill="url(#lotG)"/>';
      // 柏油停車場分區：大圓角色塊
      for (let y = 150; y < H; y += 230) {
        b.s += '<rect x="-20" y="' + y + '" width="130" height="150" rx="26" fill="#c3e9d8" opacity=".7"/><rect x="290" y="' + (y + 110) + '" width="130" height="150" rx="26" fill="#c3e9d8" opacity=".7"/>';
      }
      blob(b, sideBlobs(), "#cdeee0", "#bfe6d4");
      // 背景立體停車場
      b.s += '<path d="M0 0 H390 V92 H0Z" fill="url(#skyG)"/>';
      b.s += '<rect x="28" y="30" width="150" height="70" rx="8" fill="#d9e4ee"/><rect x="28" y="30" width="150" height="10" rx="4" fill="#b9c8d6"/>';
      [0, 1].forEach(function (r) { for (let c = 0; c < 4; c++) b.s += '<rect x="' + (38 + c * 35) + '" y="' + (46 + r * 24) + '" width="26" height="16" rx="5" fill="#9fb7cc"/>'; });
      b.s += '<rect x="68" y="12" width="40" height="22" rx="6" fill="#7fb5ee"/><text x="88" y="29" font-size="16" font-weight="900" text-anchor="middle" fill="#fffaf0">P</text>';
      b.s += '<rect x="214" y="48" width="70" height="52" rx="8" fill="#e4ecf3"/><rect x="298" y="38" width="64" height="62" rx="8" fill="#d5e2ec"/>';
      b.s += '<rect x="0" y="92" width="390" height="14" fill="#a9d8c5"/>' + cloud(250, 24, 0.9) + cloud(344, 18, 0.7);
    } else if (THEME === "lane") {
      b.s = '<rect width="' + W + '" height="' + H + '" fill="url(#seaG)"/>';
      for (let y = 140; y < H - 40; y += 74) {
        const x0 = (y * 3) % 150;
        b.s += '<path d="M' + x0 + ' ' + y + ' q12 -9 24 0 t24 0 t24 0" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".5"/>';
        b.s += '<path d="M' + (390 - x0 - 40) + ' ' + (y + 36) + ' q12 -9 24 0 t24 0" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".42"/>';
      }
      // 沙洲
      const S = [[20, 300, 70], [372, 440, 64], [30, 620, 66], [366, 760, 70], [24, 940, 70], [370, 1080, 66], [30, 1240, 70]];
      for (let y = 1400; y < H; y += 220) S.push([(y * 3) % 60 + 20, y, 66], [370, y + 110, 64]);
      S.forEach(function (p) { b.s += '<ellipse cx="' + p[0] + '" cy="' + p[1] + '" rx="' + p[2] + '" ry="' + (p[2] * 0.62) + '" fill="#f7e8c3"/><ellipse cx="' + p[0] + '" cy="' + (p[1] - 4) + '" rx="' + (p[2] * 0.82) + '" ry="' + (p[2] * 0.46) + '" fill="#fcf1d4"/>'; });
      b.s += '<path d="M0 0 H390 V84 H0Z" fill="url(#skyG)"/><path d="M0 84 H390 V96 H0Z" fill="#b8e3f5"/>' + cloud(60, 36, 1) + cloud(300, 28, 0.85);
    } else {
      b.s = '<rect width="' + W + '" height="' + H + '" fill="url(#peachG)"/>';
      blob(b, sideBlobs(), "#fdeadc", "#f9d8c6");
      b.s += '<path d="M0 0 H390 V96 H0Z" fill="url(#skyG)"/>';
      [[8, 40, 40, "#f4c6c6"], [58, 22, 34, "#c9e2f2"], [98, 46, 44, "#f9deb0"], [150, 28, 36, "#d9cdee"], [196, 50, 40, "#f4c6c6"], [244, 18, 38, "#c9e2f2"], [292, 38, 42, "#f9deb0"], [340, 24, 40, "#d9cdee"]].forEach(function (q) {
        b.s += '<rect x="' + q[0] + '" y="' + (96 - (100 - q[1])) + '" width="' + q[2] + '" height="' + (100 - q[1]) + '" rx="5" fill="' + q[3] + '"/>';
      });
      b.s += '<rect x="0" y="92" width="390" height="12" fill="#f3cdb9"/>' + cloud(110, 30, 0.9) + cloud(318, 22, 0.75);
    }
    return b.s;
  }

  // ---------- 各主題裝飾（背後 → 前面依 y 排序），自動避開道路與終點地標 ----------
  let RP = null;
  function roadPoints() {
    if (RP) return RP;
    const pts = [];
    function seg(p0, c1, c2, p3) {
      for (let k = 0; k <= 12; k++) {
        const t = k / 12, u = 1 - t;
        pts.push([u * u * u * p0[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * p3[0], u * u * u * p0[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * p3[1]]);
      }
    }
    seg([195, H - 68], [195, H - 104], [104, H - 108], [104, H - 150]);
    for (let i = 0; i < N - 1; i++) { const p = NODES[i], q = NODES[i + 1], my = (p[1] + q[1]) / 2; seg(p, [p[0], my], [q[0], my], q); }
    const e = NODES[N - 1], my = (e[1] + FORK[1]) / 2; seg(e, [e[0], my], [FORK[0], my], FORK);
    [LM.endless, LM.daily].forEach(function (to) { const m2 = (FORK[1] + to[1]) / 2 + 8; seg(FORK, [FORK[0], m2], [to[0], to[1] + 60], [to[0], to[1] + 30]); });
    RP = pts; return pts;
  }
  function clearAt(x, y, r) {
    const pts = roadPoints();
    for (let i = 0; i < pts.length; i++) { const dx = pts[i][0] - x, dy = pts[i][1] - y; if (dx * dx + dy * dy < (40 + r) * (40 + r)) return false; }
    // 終點地標看板與頂端標題區
    const ly = LM.endless[1];
    if (y > ly - 105 && y < ly + 92 && x > 20 - r * 0.2 && x < 370 + r * 0.2) return false;
    if (y < 120) return false;
    for (let i = 0; i < N; i++) { const dx = NODES[i][0] - x, dy = NODES[i][1] - y; if (dx * dx + dy * dy < (50 + r) * (50 + r)) return false; }
    if (y > H - 20) return false;
    return true;
  }
  function decorItems() {
    const it = [];
    function put(x, y, r, fn, outward) {
      const dir = x < 195 ? -1 : 1;
      const tries = [[0, 0], [8 * dir, 0], [0, -26], [0, 26], [16 * dir, 0], [8 * dir, -26], [8 * dir, 26], [0, -52], [0, 52]];
      for (let k = 0; k < tries.length; k++) {
        const px = x + tries[k][0], py = y + tries[k][1];
        if (px < 10 || px > W - 10) continue;
        if (clearAt(px, py, r)) { it.push([py, fn(px, py)]); return true; }
      }
      return false;
    }
    const T = THEME, cc = ["#f4a6a0", "#9fcbea", "#f6d36f", "#b9a6e0", "#8fd3b6", "#f4b98a"];
    const pal = [["#f4c6c6", "#f0b2b2", "#e89a9a"], ["#c9e2f2", "#b4d3e8", "#8fbfdc"], ["#f9deb0", "#f4d197", "#e8b86a"], ["#d9cdee", "#c8b9e4", "#a994d4"]];
    for (let i = 0; i < N; i++) {
      const left = NODES[i][0] < 195, ny = NODES[i][1], o = left ? 1 : -1;
      const bx = left ? 348 : 42, by = ny + 12 - (i * 7) % 20;
      const ix = left ? 262 : 128, iy = ny + 30 - (i * 5) % 12;
      const ox = left ? 372 : 18;
      if (T === "garage") {
        const k = i % 3;
        if (k === 0) { put(bx, by, 44, function (x, y) { return stallBox(x, y, 0.85, cc[i % 6]); }); put(bx + o * 40, by, 30, function (x, y) { return stallBox(x, y, 0.85, i % 2 ? null : cc[(i + 2) % 6]); }); }
        else if (k === 1) { put(bx, by + 8, 26, function (x, y) { return parkSign(x, y, 1); }); put(bx + o * 38, by + 14, 26, function (x, y) { return planter(x, y, 0.85); }); }
        else { put(bx, by, 44, function (x, y) { return stallBox(x, y, 0.85, null); }); put(bx + o * 40, by, 30, function (x, y) { return stallBox(x, y, 0.85, cc[(i + 1) % 6]); }); put(bx + o * 4, by - 52, 26, function (x, y) { return tree(x, y, 0.6, "apple"); }); }
        put(ix, iy, 18, [function (x, y) { return cone(x, y, 1) + cone(x + 18, y + 4, 0.8); }, function (x, y) { return meter(x, y, 1); }, function (x, y) { return bush(x, y, 0.85, true); }, function (x, y) { return barrier(x - 10, y, 0.9); }][i % 4]);
      } else if (T === "lane") {
        const k = i % 4;
        if (k === 0) put(bx, by, 36, function (x, y) { return palm(x, y, 1); });
        else if (k === 1) { put(bx, by, 32, function (x, y) { return umbrella(x, y, 1, "#f28a8a"); }); put(bx + o * 30, by + 6, 30, function (x, y) { return palm(x, y, 0.8); }); }
        else if (k === 2) put(bx, by + 6, 40, function (x, y) { return hwSign(x, y, 0.95, ["海岸線", "加油站", "休息站"][(i >> 1) % 3]); });
        else { put(bx, by, 36, function (x, y) { return palm(x, y, 0.9); }); put(bx + o * 6, by + 62, 30, function (x, y) { return sailboat(x, y, 0.8); }); }
        put(ix, iy, 20, [function (x, y) { return cone(x, y, 1); }, function (x, y) { return truckDeco(x, y, 0.8, "#f2c45a", 0); }, function (x, y) { return carDeco(x, y, 0.85, ["#f2a07a", "#9fcbea", "#f6d36f"][i % 3], 0); }, function (x, y) { return rock(x, y, 0.9); }][i % 4]);
      } else {
        const k = i % 3;
        if (k === 0) put(bx, by, 40, function (x, y) { return building(x, y, 0.95, 2 + (i % 3), pal[i % 4]); });
        else if (k === 1) { put(bx, by, 52, function (x, y) { return crane(x, y, 0.9); }); put(bx + o * -34, by + 6, 28, function (x, y) { return blocks(x, y, 0.9); }); }
        else { put(bx, by, 40, function (x, y) { return building(x, y, 0.9, 3 + (i % 2), pal[(i + 1) % 4]); }); put(ox, by + 34, 20, function (x, y) { return tree(x, y, 0.62); }); }
        put(ix, iy, 18, [function (x, y) { return hardhat(x, y, 1); }, function (x, y) { return tree(x, y, 0.7, "apple"); }, function (x, y) { return blocks(x, y, 0.8); }, function (x, y) { return flowers(x, y, 0.85); }][i % 4]);
      }
    }
    // 頂部（地標周圍，標題下方）
    const ty = TOPY, e = ty - 330;
    if (T === "garage") { it.push([e, parkSign(195, e, 1.1)]); it.push([ty - 380 + 60, planter(40, ty - 300, 1)]); it.push([ty - 300, planter(352, ty - 300, 1)]); it.push([ty - 150, barrier(46, ty - 150, 1)]); it.push([ty - 140, tree(358, ty - 140, 0.85, "apple")]); }
    else if (T === "lane") { it.push([e, lighthouse(195, e, 1.1)]); it.push([ty - 300, palm(20, ty - 300, 0.85)]); it.push([ty - 300, palm(372, ty - 300, 0.85)]); it.push([ty - 150, sailboat(66, ty - 150, 1)]); it.push([ty - 140, umbrella(356, ty - 140, 0.95, "#f6c84a")]); }
    else { it.push([e, building(195, e, 1.15, 5, pal[0])]); it.push([ty - 300, building(40, ty - 300, 0.8, 2, pal[1])]); it.push([ty - 392, balloon(352, ty - 392, 1, "#f28a8a")]); it.push([ty - 150, balloon(52, ty - 150, 0.9, "#8fcbea")]); it.push([ty - 140, tree(358, ty - 140, 0.85, "orange")]); }
    // 起點
    const by0 = H - 70;
    if (T === "garage") { it.push([by0, stallBox(58, by0, 0.9, "#9fcbea") + stallBox(332, by0, 0.9, null)]); it.push([by0 - 36, cone(150, by0 + 4, 1)]); }
    else if (T === "lane") { it.push([by0, palm(52, by0, 0.95) + umbrella(334, by0, 0.9, "#8fcbea")]); it.push([by0 - 36, cone(262, by0 + 4, 1)]); }
    else { it.push([by0, building(58, by0, 0.8, 2, pal[1]) + balloon(334, by0 - 6, 0.9, "#f6c84a")]); it.push([by0 - 36, hardhat(262, by0 + 4, 1)]); }
    it.sort(function (p, q) { return p[0] - q[0]; });
    return it.map(function (p) { return p[1]; }).join("");
  }
  function onRoadItems() {
    let o = "";
    for (let i = 0; i < N - 1; i++) {
      const my = (NODES[i][1] + NODES[i + 1][1]) / 2;
      if (THEME === "lane") o += coin(195, my - 14, 0.85) + coin(195, my + 14, 0.85);
      if (THEME === "garage" && i % 2 === 0) o += '<g transform="translate(195 ' + my + ')"><path d="M-9 8 L0 -10 L9 8 H4 V16 H-4 V8Z" fill="#fffaf0" opacity=".85"/></g>';
    }
    return o;
  }

  function buildSVG() {
    let o = '<svg class="mapsvg" viewBox="0 0 ' + W + " " + H + '" preserveAspectRatio="xMidYMin slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">';
    o += defs() + bgFor();
    const all = [roadPath(), branch(LM.endless), branch(LM.daily)];
    function strokes(w, color, extra) { return all.map(function (d) { return '<path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round" ' + (extra || "") + "/>"; }).join(""); }
    const R = {
      garage: ["#6f8696", "#e6ecf0", "#b6c4d0", "#fffaf0"],
      lane: ["#6a86a6", "#eef3f7", "#adbdd2", "#fff3c4"],
      tower: ["#b98a6c", "#fff3e6", "#f0d3bd", "#fffaf0"]
    }[THEME];
    o += '<g transform="translate(0 7)">' + strokes(66, R[0], 'opacity=".38"') + "</g>";
    o += strokes(66, R[1]) + strokes(52, R[2]);
    if (THEME === "lane") o += strokes(58, "#fffaf0", 'stroke-dasharray="1 0" opacity="0"') + strokes(3.5, R[3], 'stroke-dasharray="14 12" opacity=".95"');
    else o += strokes(3.5, R[3], 'stroke-dasharray="12 12" opacity=".95"');
    o += decorItems() + onRoadItems();
    o += '<g transform="translate(195 ' + (H - 50) + ')"><ellipse cx="2" cy="4" rx="44" ry="7" fill="#5a4636" opacity=".15"/><rect x="-42" y="-16" width="84" height="24" rx="12" fill="#fff6e4" stroke="#e3cda8" stroke-width="2"/><text x="0" y="1" font-size="13" font-weight="800" text-anchor="middle" fill="#8a6a4a">起　點</text></g>';
    return o + "</svg>";
  }

  // ======================= 地圖 UI（由各遊戲傳入資料） =======================
  const $ = function (id) { return document.getElementById(id); };
  const LOCK_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="3" fill="#8d8577"/><path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="#8d8577" stroke-width="2.6" stroke-linecap="round"/><circle cx="12" cy="15.3" r="1.6" fill="#fff8ea"/></svg>';
  function flagSVG() {
    return '<svg class="flag" viewBox="0 0 44 40" aria-hidden="true"><rect x="4" y="2" width="4" height="38" rx="2" fill="#8a5a3c"/><path d="M8 4 Q18 0 26 5 T42 5 V22 Q34 26 26 21 T8 21Z" style="fill:var(--cur-mid)" stroke="#fffdf6" stroke-width="2" stroke-linejoin="round"/><circle cx="24" cy="12.5" r="3.2" fill="#fff3c4"/></svg>';
  }
  function pct(v, total) { return (v / total * 100).toFixed(3) + "%"; }
  function starHTML(n) { let s = ""; for (let i = 1; i <= 3; i++) s += "<i" + (i <= n ? "" : ' class="off"') + ">★</i>"; return s; }
  const UI = { cfg: null, built: false, popLevel: null, toastT: null };
  UI.init = function (cfg) {
    UI.cfg = cfg;
    UI.wrap = $("mapWrap"); UI.nodes = $("mapNodes"); UI.menu = $("menu");
    UI.pop = $("lvPop"); UI.mute = $("mapMute");
    $("popStart").addEventListener("click", function () { cfg.unlock(); const id = UI.popLevel; UI.closePop(); if (id) cfg.startLevel(id); });
    $("popClose").addEventListener("click", UI.closePop);
    UI.pop.addEventListener("pointerdown", function (e) { if (e.target === UI.pop) UI.closePop(); });
    UI.mute.addEventListener("click", function () { cfg.toggleMute(); UI.syncMute(); });
    $("mapTotal").textContent = "/" + (N * 3);
    UI.wrap.style.aspectRatio = W + " / " + H;
  };
  UI.syncMute = function () { UI.mute.textContent = UI.cfg.isMuted() ? "聲音 關" : "聲音 開"; };
  UI.toast = function (msg) {
    const t = $("mapToast"); t.textContent = msg; t.hidden = false; t.style.opacity = "1";
    clearTimeout(UI.toastT); UI.toastT = setTimeout(function () { t.hidden = true; }, 1500);
  };
  UI.closePop = function () { UI.pop.classList.remove("on"); UI.popLevel = null; };
  UI.openPop = function (id) {
    const c = UI.cfg, info = c.info(id), stars = c.stars(id);
    UI.popLevel = id;
    $("popNum").textContent = String(id);
    $("popKicker").textContent = "第 " + id + " 關" + (stars ? "　已過關" : "");
    $("popTitle").textContent = info.name;
    $("popStars").innerHTML = starHTML(stars);
    $("popGoal").textContent = info.goal;
    $("popTip").textContent = info.tip;
    $("popStart").textContent = stars ? "再挑戰一次" : "開始挑戰";
    UI.pop.classList.add("on");
  };
  UI.current = function () {
    const c = UI.cfg;
    for (let id = 1; id <= N; id++) if (c.unlocked(id) && !c.stars(id)) return id;
    return 0;
  };
  UI.render = function () {
    const c = UI.cfg;
    if (!UI.built) { UI.wrap.insertAdjacentHTML("afterbegin", buildSVG()); UI.built = true; }
    const cur = UI.current(), open = c.modesOpen();
    UI.nodes.innerHTML = "";
    let total = 0;
    UI.syncMute();
    for (let id = 1; id <= N; id++) {
      const p = NODES[id - 1], stars = c.stars(id); total += stars;
      const state = !c.unlocked(id) ? "locked" : stars ? "done" : "fresh";
      const b = document.createElement("button");
      b.type = "button"; b.className = "mnode " + state + (id === cur ? " cur" : "");
      b.style.left = pct(p[0], W); b.style.top = pct(p[1], H);
      b.dataset.level = String(id); b.dataset.state = state;
      b.setAttribute("aria-label", "第 " + id + " 關 " + c.info(id).name + (state === "locked" ? "（未解鎖）" : ""));
      let inner = '<span class="base"></span><span class="face"><span class="num">' + id + "</span></span>";
      if (state === "locked") inner += '<span class="lock">' + LOCK_SVG + "</span>";
      if (stars) inner += '<span class="mst">' + starHTML(stars) + "</span>";
      if (id === cur) inner = '<span class="pulse"></span>' + flagSVG() + '<span class="bob">' + inner + "</span>";
      b.innerHTML = inner;
      b.addEventListener("click", function () {
        c.unlock();
        if (state === "locked") { shakeEl(b); c.tone(220, 0.12, "sine", 0.04); UI.toast("先通過第 " + (id - 1) + " 關才能解鎖"); return; }
        c.tone(660, 0.08, "triangle", 0.04);
        UI.openPop(id);
      });
      UI.nodes.appendChild(b);
    }
    $("mapStars").textContent = String(total);
    [["endless", "∞", "無限模式", c.endlessSub()], ["daily", "☀", "每日挑戰", c.dailySub()]].forEach(function (m) {
      const p = LM[m[0]], b = document.createElement("button");
      b.type = "button"; b.className = "lm " + (open ? "open" : "locked"); b.dataset.mode = m[0];
      b.style.left = pct(p[0], W); b.style.top = pct(p[1], H);
      b.innerHTML = '<span class="glow"></span><span class="post"></span><span class="rib">' + (open ? "終點站" : "終點") + '</span><span class="board"><span class="ico">' + m[1] + '</span><span class="nm">' + m[2] + '</span><span class="sb">' + (open ? m[3] : "🔒 破完 " + N + " 關解鎖") + "</span></span>";
      b.setAttribute("aria-label", m[2] + (open ? "" : "（未解鎖）"));
      b.addEventListener("click", function () {
        c.unlock();
        if (!c.modesOpen()) { shakeEl(b); c.tone(220, 0.12, "sine", 0.04); UI.toast("破完 " + N + " 關就解鎖" + m[2]); return; }
        UI.closePop(); c.startMode(m[0]);
      });
      UI.nodes.appendChild(b);
    });
  };
  function shakeEl(e) { e.classList.remove("shake"); void e.offsetWidth; e.classList.add("shake"); }
  UI.scrollToCurrent = function () {
    const id = UI.current(), menu = UI.menu;
    const scale = UI.wrap.clientWidth / W || 1;
    const y = id ? NODES[id - 1][1] : 300;
    const target = y * scale - menu.clientHeight * (id ? 0.66 : 0.45);
    menu.scrollTop = Math.max(0, Math.min(target, menu.scrollHeight - menu.clientHeight));
  };
  UI.show = function () { UI.closePop(); document.body.classList.add("atmenu"); UI.render(); UI.scrollToCurrent(); };
  UI.hide = function () { UI.closePop(); document.body.classList.remove("atmenu"); };

  window.LevelMap = { THEME: THEME, W: W, H: H, N: N, NODES: NODES, LM: LM, buildSVG: buildSVG };
  window.MapUI = UI;
})();
