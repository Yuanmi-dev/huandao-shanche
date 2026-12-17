/* 換道閃車 — 單手點左右換車道，閃車流、撿金幣、開到終點。vanilla canvas。 */
(function () {
  "use strict";

  const CFG = {
    TICK: 1 / 60,
    LANE_T: 0.15,          // 換一道所需秒數
    CAR_L: 3.0, CAR_W: 0.5,
    CAR_OBS_L: 3.0, TRUCK_L: 4.8, OBS_W: 0.54,
    HIT_DX: 0.47,          // 橫向判定（比畫面車寬 0.52 略寬容）
    HIT_FORGIVE: 0.18,     // 縱向判定寬容
    BLINK_WARN_S: 0.95,    // 方向燈提前秒數
    BLINK_SHIFT_S: 0.55,   // 開始切道時距離（秒）
    BLINK_SPEED: 2.2,      // 切道橫向速度（道/秒）
    VIEW_S: 1.75,          // 畫面看得到前方幾秒
    ADS_ENABLED: false, ADS_CLIENT: "",
    STORE_KEY: "huandaoShanche.v1"
  };

  // 關卡參數：道數、速度、列數、空檔秒數範圍、每列封道數、金幣機率、卡車機率、方向燈機率、種子
  const LEVELS = [
    { id: 1, name: "新手車道", lanes: 3, v: 11, rows: 14, free: [0.42, 0.7], block: [1, 1], coin: 0.6, truck: 0, blink: 0, seed: 11,
      hint: "教學：點左半邊往左、右半邊往右。前面有車就換道，不換就會撞。" },
    { id: 2, name: "雙車並行", lanes: 3, v: 12, rows: 18, free: [0.36, 0.62], block: [1, 2], coin: 0.55, truck: 0, blink: 0, seed: 23,
      hint: "常常兩道同時有車。先看好空出來的那一道。" },
    { id: 3, name: "大卡車", lanes: 3, v: 12.5, rows: 20, free: [0.34, 0.6], block: [1, 2], coin: 0.5, truck: 0.35, blink: 0, seed: 37,
      hint: "卡車比較長，過了車尾再切回來。" },
    { id: 4, name: "四線道", lanes: 4, v: 13, rows: 22, free: [0.32, 0.56], block: [1, 3], coin: 0.5, truck: 0.25, blink: 0, seed: 41,
      hint: "多一條道，也多一個選擇。金幣不必全拿，先活下來。" },
    { id: 5, name: "打方向燈", lanes: 3, v: 13, rows: 22, free: [0.34, 0.58], block: [1, 2], coin: 0.5, truck: 0.2, blink: 0.35, seed: 53,
      hint: "黃燈閃的車會切到旁邊那一道。它一定先打燈，看到就避開。" },
    { id: 6, name: "晚高峰", lanes: 4, v: 14, rows: 26, free: [0.3, 0.52], block: [2, 3], coin: 0.45, truck: 0.3, blink: 0.25, seed: 67,
      hint: "車變多、速度變快。點的節奏比點的次數重要。" },
    { id: 7, name: "快速道路", lanes: 4, v: 15.5, rows: 28, free: [0.28, 0.5], block: [1, 3], coin: 0.45, truck: 0.3, blink: 0.35, seed: 79,
      hint: "高速段。一次換兩道要連點兩下，提早出手。" },
    { id: 8, name: "終點衝刺", lanes: 4, v: 16.5, rows: 32, free: [0.27, 0.48], block: [2, 3], coin: 0.45, truck: 0.35, blink: 0.4, seed: 97,
      hint: "所有東西一起來：卡車、方向燈、密集車流。撐到終點旗。" }
  ];

  // ---------- 種子亂數 ----------
  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ---------- 關卡生成（保證每列都有可達空道） ----------
  function buildCourse(L) {
    const R = rng(L.seed * 7919 + 13);
    const N = L.lanes;
    const start = Math.floor(N / 2);
    const rows = [];
    let d = L.v * 1.6;
    let reach = new Set([start]);
    let prevEnd = 0;
    for (let i = 0; i < L.rows; i++) {
      let built = null;
      for (let tries = 0; tries < 400 && !built; tries++) {
        const freeS = L.free[0] + R() * (L.free[1] - L.free[0]);
        const k = Math.min(N - 1, L.block[0] + Math.floor(R() * (L.block[1] - L.block[0] + 1)));
        const lanes = [];
        for (let l = 0; l < N; l++) lanes.push(l);
        for (let a = lanes.length - 1; a > 0; a--) { const b = Math.floor(R() * (a + 1)); const t = lanes[a]; lanes[a] = lanes[b]; lanes[b] = t; }
        const blocked = new Set(lanes.slice(0, k));
        // 強制：第 0 列擋起始道、第 2 列擋最右、第 4 列擋最左（讓不操作或一直按同邊必失敗）
        if (i === 0 && !blocked.has(start)) continue;
        if (i === 2 && !blocked.has(N - 1)) continue;
        if (i === 4 && !blocked.has(0)) continue;
        const obs = [];
        let len = CFG.CAR_OBS_L;
        blocked.forEach(function (l) {
          const truck = i > 1 && R() < L.truck;
          obs.push({ lane: l, to: l, kind: truck ? "truck" : "car", len: truck ? CFG.TRUCK_L : CFG.CAR_OBS_L, color: Math.floor(R() * 5) });
          if (truck) len = CFG.TRUCK_L;
        });
        // 方向燈車：從一道切到相鄰空道（規劃時兩道都視為封住）
        const occupied = new Set(blocked);
        if (i > 2 && R() < L.blink) {
          const cand = obs.filter(function (o) { return o.kind === "car"; });
          if (cand.length) {
            const o = cand[Math.floor(R() * cand.length)];
            const opts = [o.lane - 1, o.lane + 1].filter(function (l) { return l >= 0 && l < N && !blocked.has(l); });
            if (opts.length) { o.to = opts[Math.floor(R() * opts.length)]; o.blink = true; occupied.add(o.to); }
          }
        }
        if (occupied.size >= N) continue;
        // 可達性
        const freeT = (i === 0) ? 9 : freeS;
        const gapD = (i === 0) ? d : prevEnd + CFG.CAR_L + freeS * L.v;
        const maxMove = Math.max(0, Math.floor((freeT - 0.05) / CFG.LANE_T));
        const nreach = new Set();
        for (let l = 0; l < N; l++) {
          if (occupied.has(l)) continue;
          let ok = false;
          reach.forEach(function (r) { if (Math.abs(r - l) <= maxMove) ok = true; });
          if (ok) nreach.add(l);
        }
        if (!nreach.size) continue;
        let coin = -1;
        if (R() < L.coin) {
          const arr = Array.from(nreach);
          coin = arr[Math.floor(R() * arr.length)];
        }
        built = { d: gapD, len: len, obs: obs, occupied: Array.from(occupied), coin: coin, maxMove: maxMove, reach: nreach };
      }
      if (!built) throw new Error("course gen failed L" + L.id + " row " + i);
      rows.push(built);
      reach = built.reach;
      prevEnd = built.d + built.len;
      d = prevEnd;
    }
    const finish = prevEnd + CFG.CAR_L + L.v * 0.8;
    // DP：最多金幣路線
    const NR = rows.length;
    const best = [];
    for (let i = NR - 1; i >= 0; i--) {
      best[i] = [];
      for (let l = 0; l < N; l++) {
        if (rows[i].occupied.indexOf(l) >= 0) { best[i][l] = -1e9; continue; }
        let nxt = 0;
        if (i < NR - 1) {
          nxt = -1e9;
          for (let m = 0; m < N; m++) if (Math.abs(m - l) <= rows[i + 1].maxMove) nxt = Math.max(nxt, best[i + 1][m]);
        }
        best[i][l] = nxt + (rows[i].coin === l ? 1 : 0);
      }
    }
    const plan = [];
    let cur = start;
    for (let i = 0; i < NR; i++) {
      let pick = -1, val = -1e9;
      for (let l = 0; l < N; l++) {
        if (Math.abs(l - cur) > rows[i].maxMove) continue;
        // 同分時偏好不動
        const v = best[i][l] - Math.abs(l - cur) * 0.001;
        if (v > val) { val = v; pick = l; }
      }
      plan.push(pick);
      cur = pick;
    }
    const maxCoins = Math.max(0, Math.round(best[0][plan[0]]));
    const totalCoins = rows.filter(function (r) { return r.coin >= 0; }).length;
    return { rows: rows, finish: finish, start: start, plan: plan, maxCoins: maxCoins, totalCoins: totalCoins,
      star3: Math.max(1, maxCoins - Math.floor(maxCoins * 0.2)), star2: Math.max(1, Math.ceil(maxCoins * 0.5)) };
  }

  const COURSES = {};
  LEVELS.forEach(function (L) { COURSES[L.id] = buildCourse(L); });

  // ---------- 無限／每日：依距離動態延伸的車流 ----------
  // 難度 x 由 0 連續升到 1：速度 11→18、空檔變短、每列封道變多、卡車與方向燈變多。
  function profileFor(x0, span) {
    return function (d) {
      const x = Math.min(1, x0 + (1 - x0) * (d / span));
      return {
        x: x, v: 11 + 7 * x,
        free: [0.5 - 0.22 * x, 0.8 - 0.32 * x],
        block: [x > 0.5 ? 2 : 1, 1 + Math.floor(x * 2.2)],
        coin: 0.5, truck: 0.35 * x, blink: x < 0.15 ? 0 : 0.4 * (x - 0.15) / 0.85
      };
    };
  }
  function hashStr(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h >>> 0;
  }
  function makeRun(o) {
    const N = o.lanes;
    const C = { rows: [], plan: [], finish: Infinity, start: Math.floor(N / 2), lanes: N, lo: 0, profile: o.profile,
      R: rng(o.seed), d: 0, prevEnd: 0, p: Math.floor(N / 2), seed: o.seed };
    C.d = C.profile(0).v * 1.6;
    return C;
  }
  // 每一列都保證「規範路線 p」可通過；熟練 bot 就照 p 開
  function addRunRow(C) {
    const i = C.rows.length, N = C.lanes, R = C.R;
    const P = C.profile(C.d);
    for (let tries = 0; tries < 600; tries++) {
      const freeS = P.free[0] + R() * (P.free[1] - P.free[0]);
      const k = Math.min(N - 1, P.block[0] + Math.floor(R() * (P.block[1] - P.block[0] + 1)));
      const lanes = [];
      for (let l = 0; l < N; l++) lanes.push(l);
      for (let a = lanes.length - 1; a > 0; a--) { const b = Math.floor(R() * (a + 1)); const t = lanes[a]; lanes[a] = lanes[b]; lanes[b] = t; }
      const blocked = new Set(lanes.slice(0, k));
      if (i === 0 && !blocked.has(C.start)) continue;
      const obs = [];
      let len = CFG.CAR_OBS_L;
      blocked.forEach(function (l) {
        const truck = i > 1 && R() < P.truck;
        obs.push({ lane: l, to: l, kind: truck ? "truck" : "car", len: truck ? CFG.TRUCK_L : CFG.CAR_OBS_L, color: Math.floor(R() * 5) });
        if (truck) len = CFG.TRUCK_L;
      });
      const occupied = new Set(blocked);
      if (i > 2 && R() < P.blink) {
        const cand = obs.filter(function (o) { return o.kind === "car"; });
        if (cand.length) {
          const o = cand[Math.floor(R() * cand.length)];
          const opts = [o.lane - 1, o.lane + 1].filter(function (l) { return l >= 0 && l < N && !blocked.has(l); });
          if (opts.length) { o.to = opts[Math.floor(R() * opts.length)]; o.blink = true; occupied.add(o.to); }
        }
      }
      if (occupied.size >= N) continue;
      const freeT = (i === 0) ? 9 : freeS;
      const gapD = (i === 0) ? C.d : C.prevEnd + CFG.CAR_L + freeS * P.v;
      const maxMove = Math.max(0, Math.floor((freeT - 0.05) / CFG.LANE_T));
      const cand = [];
      for (let l = 0; l < N; l++) if (!occupied.has(l) && Math.abs(l - C.p) <= maxMove) cand.push(l);
      if (!cand.length) continue;
      let coin = -1, pick;
      if (R() < P.coin) { coin = cand[Math.floor(R() * cand.length)]; pick = coin; }
      else pick = cand[Math.floor(R() * cand.length)];
      C.rows.push({ d: gapD, len: len, obs: obs, occupied: Array.from(occupied), coin: coin, maxMove: maxMove });
      C.plan.push(pick); C.p = pick; C.prevEnd = gapD + len;
      return;
    }
    throw new Error("run gen failed row " + i);
  }
  function extendRun(C, toS) { while (C.rows.length === 0 || C.prevEnd < toS) addRunRow(C); }

  // ---------- 日期（亞洲／台北）與連續天數 ----------
  let todayOverride = null;
  function todayStr() { return todayOverride || new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10); }
  function dayShift(date, n) {
    const a = date.split("-").map(Number);
    return new Date(Date.UTC(a[0], a[1] - 1, a[2] + n)).toISOString().slice(0, 10);
  }
  function streakAfterPlay(dl, date) {
    const o = Object.assign({}, dl);
    if (o.last === date) return o;
    o.streak = (o.last === dayShift(date, -1)) ? (o.streak || 0) + 1 : 1;
    o.last = date; o.maxStreak = Math.max(o.maxStreak || 0, o.streak);
    return o;
  }
  function streakShown(dl, today) { return (dl.last === today || dl.last === dayShift(today, -1)) ? (dl.streak || 0) : 0; }
  function dailySetup(date) {
    return { date: date, seed: hashStr("huandao-daily-" + date), lanes: (hashStr("huandao-lanes-" + date) % 2) ? 3 : 4 };
  }

  // ---------- DOM ----------
  const $ = function (id) { return document.getElementById(id); };
  const canvas = $("c"); // 畫面由 scene3d.js（Three.js）繪製
  const el = {
    hud: $("hud"), hudTitle: $("hudTitle"), hudSub: $("hudSub"), btnMute: $("btnMute"), btnPause: $("btnPause"), btnView: $("btnView"),
    hint: $("hint"), hintText: $("hintText"), sheet: $("sheet"), resTitle: $("resTitle"), resStars: $("resStars"),
    resBody: $("resBody"), btnRetry: $("btnRetry"), btnNext: $("btnNext"), btnMenu: $("btnMenu"), menu: $("menu"), levels: $("levels"), modes: $("modes"),
    heroTitle: $("heroTitle"), heroText: $("heroText"), btnStart: $("btnStart")
  };

  let store = {};
  try { store = JSON.parse(localStorage.getItem(CFG.STORE_KEY) || "{}") || {}; } catch (e) { store = {}; }
  function save() { try { localStorage.setItem(CFG.STORE_KEY, JSON.stringify(store)); } catch (e) {} }
  store.best = store.best || {};
  store.endless = store.endless || { best: 0, bestCoins: 0, runs: 0 };
  store.daily = store.daily || { date: "", best: 0, last: "", streak: 0, maxStreak: 0, runs: 0 };
  let muted = !!store.muted;

  // ---------- 音效（Web Audio，第一次觸控後解鎖） ----------
  let ac = null;
  function unlock() { if (ac) return; try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ac = null; } }
  function tone(f, dur, type, g, slide) {
    if (muted || !ac) return;
    const t = ac.currentTime, o = ac.createOscillator(), v = ac.createGain();
    o.type = type || "sine"; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
    v.gain.setValueAtTime(g || 0.05, t); v.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(v); v.connect(ac.destination); o.start(t); o.stop(t + dur + 0.02);
  }
  const sfx = {
    lane: function () { tone(520, 0.06, "triangle", 0.035, 700); },
    coin: function () { tone(880, 0.07, "square", 0.03); setTimeout(function () { tone(1320, 0.09, "square", 0.025); }, 60); },
    crash: function () { tone(160, 0.35, "sawtooth", 0.07, 50); },
    win: function () { [523, 659, 784, 1046].forEach(function (f, i) { setTimeout(function () { tone(f, 0.14, "triangle", 0.05); }, i * 90); }); }
  };

  // ---------- 狀態 ----------
  let level = null, course = null, st = "menu", paused = false, mode = "level", actPri = null, actSec = null, runDate = null;
  let car = null, t = 0, coins = 0, got = null, result = null, crashFx = 0;
  let bot = null;

  function laneX(l) { return l; }
  function begin(opts, title) {
    car = { s: 0, x: course.start, target: course.start };
    course.lo = 0;
    t = 0; coins = 0; got = {}; result = null; crashFx = 0; paused = false;
    bot = opts.bot ? { style: opts.bot, last: -1, side: 1 } : null;
    st = "play";
    el.menu.hidden = true; el.sheet.classList.remove("on"); el.hud.hidden = false; el.btnView.hidden = false;
    el.btnPause.hidden = false; el.btnPause.textContent = "暫停";
    el.hint.hidden = false; el.hintText.textContent = level.hint;
    el.hudTitle.textContent = title;
    hud();
  }
  function startLevel(id, opts) {
    opts = opts || {};
    mode = "level";
    level = LEVELS.find(function (L) { return L.id === id; }) || LEVELS[0];
    course = COURSES[level.id];
    begin(opts, "第 " + level.id + " 關　" + level.name);
  }
  // 無限模式（kind=endless）與每日挑戰（kind=daily）
  function startRun(kind, opts) {
    opts = opts || {};
    mode = kind;
    let seed, lanes, profile, title, hint;
    if (kind === "daily") {
      runDate = opts.date || todayStr();
      const D = dailySetup(runDate);
      seed = D.seed; lanes = D.lanes; profile = profileFor(0.25, 1400);
      title = "每日挑戰　" + runDate.slice(5).replace("-", "/");
      hint = "今天每個人的路都一樣，" + lanes + " 線道。可以一直重來，刷新今天的最佳分數。";
    } else {
      runDate = null;
      seed = opts.seed != null ? opts.seed >>> 0 : (Math.random() * 4294967295) >>> 0;
      lanes = 4; profile = profileFor(0, 1800);
      title = "無限模式";
      hint = "車流會越來越快、越來越密。撐越遠分數越高，金幣一枚加 5 分。";
    }
    level = { id: kind, name: title, lanes: lanes, v: profile(0).v, vView: 16.5, hint: hint };
    course = makeRun({ lanes: lanes, seed: seed, profile: profile });
    extendRun(course, level.vView * CFG.VIEW_S + 120);
    begin(opts, title);
  }
  function scoreNow() { return Math.floor(car.s) + 5 * coins; }
  function bestFor(kind) {
    if (kind === "endless") return store.endless.best;
    return store.daily.date === runDate ? store.daily.best : 0;
  }
  function hud() {
    if (!course) return;
    if (mode === "level") {
      const p = Math.min(100, Math.round(car.s / course.finish * 100));
      el.hudSub.textContent = "金幣 " + coins + "　三星 " + course.star3 + "　進度 " + p + "%";
    } else {
      el.hudSub.textContent = "分數 " + scoreNow() + "　" + (mode === "daily" ? "今日最佳 " : "最佳 ") + Math.max(bestFor(mode), 0);
    }
  }
  function press(dir) {
    if (st !== "play" || paused) return;
    const n = Math.max(0, Math.min(level.lanes - 1, car.target + dir));
    if (n !== car.target) { car.target = n; if (!bot) sfx.lane(); }
    if (!bot && t > 1.2) el.hint.hidden = true;
  }
  function vView() { return level.vView || level.v; }

  function obsLane(o, row) {
    if (!o.blink) return o.lane;
    const dt = (row.d - (car.s + CFG.CAR_L)) / level.v; // 距離（秒）
    if (dt > CFG.BLINK_SHIFT_S) return o.lane;
    const prog = Math.min(1, (CFG.BLINK_SHIFT_S - dt) * CFG.BLINK_SPEED);
    return o.lane + (o.to - o.lane) * prog;
  }

  function step(dt) {
    if (st !== "play" || paused) return;
    if (mode !== "level") { level.v = course.profile(car.s).v; extendRun(course, car.s + vView() * CFG.VIEW_S + 120); }
    if (bot) driveBot();
    t += dt;
    car.s += level.v * dt;
    const sp = dt / CFG.LANE_T;
    if (car.x < car.target) car.x = Math.min(car.target, car.x + sp);
    else if (car.x > car.target) car.x = Math.max(car.target, car.x - sp);
    const rows = course.rows;
    while (course.lo < rows.length - 1 && rows[course.lo].d + rows[course.lo].len < car.s - 2) course.lo++;
    for (let i = course.lo; i < rows.length; i++) {
      const r = rows[i];
      if (r.d > car.s + CFG.CAR_L + 1) break;
      if (r.d + r.len < car.s - 1) continue;
      for (let k = 0; k < r.obs.length; k++) {
        const o = r.obs[k];
        const ox = obsLane(o, r);
        const lonHit = car.s + CFG.CAR_L - CFG.HIT_FORGIVE > r.d && car.s + CFG.HIT_FORGIVE < r.d + o.len;
        if (lonHit && Math.abs(ox - car.x) < CFG.HIT_DX) { finish(false); return; }
      }
      if (r.coin >= 0 && !got[i]) {
        const cy = r.d + r.len * 0.5;
        if (cy > car.s && cy < car.s + CFG.CAR_L && Math.abs(r.coin - car.x) < 0.5) { got[i] = 1; coins++; if (!bot) sfx.coin(); }
      }
    }
    if (car.s >= course.finish) finish(true);
  }

  function driveBot() {
    const s = bot.style;
    if (s === "idle") return;
    if (s === "full") { press(1); return; }
    if (s === "mash") {
      const k = Math.floor(t / 0.14);
      if (k !== bot.last) { bot.last = k; press(k % 2 ? 1 : -1); }
      return;
    }
    // skilled：依 DP 路線，清過前一列才換
    const rows = course.rows;
    let j = rows.length - 1;
    for (let i = course.lo; i < rows.length; i++) { if (rows[i].d + rows[i].len >= car.s) { j = i; break; } }
    // late：模擬人手，清過前一列後再等 0.07 秒才出手
    if (s === "late" && j > 0 && car.s < rows[j - 1].d + rows[j - 1].len + level.v * 0.07) return;
    const want = course.plan[j];
    while (car.target < want) press(1);
    while (car.target > want) press(-1);
  }

  function stars() {
    if (coins >= course.star3) return 3;
    if (coins >= course.star2) return 2;
    return 1;
  }
  function finishRun() {
    st = "result";
    const score = scoreNow();
    const o = { mode: mode, ok: false, score: score, dist: Math.floor(car.s), coins: coins, time: t, reason: "撞到車了", newBest: false, v: level.v };
    if (mode === "endless") {
      store.endless.runs++;
      if (score > store.endless.best) { store.endless.best = score; store.endless.bestCoins = coins; o.newBest = true; }
    } else {
      const d = store.daily;
      if (d.date !== runDate) { d.date = runDate; d.best = 0; }
      d.runs++;
      if (score > d.best) { d.best = score; o.newBest = true; }
      store.daily = Object.assign(d, streakAfterPlay(d, runDate));
      o.streak = store.daily.streak;
    }
    save();
    o.best = bestFor(mode);
    result = o;
    crashFx = 1; if (!bot) sfx.crash();
    if (bot) return;
    setTimeout(showResult, 420);
  }
  function finish(ok) {
    if (mode !== "level") { finishRun(); return; }
    st = "result";
    const s = ok ? stars() : 0;
    result = { id: level.id, ok: ok, stars: s, coins: coins, time: t, reason: ok ? "到終點了" : "撞到車了",
      progress: Math.min(1, car.s / course.finish) };
    if (ok) {
      const b = store.best[level.id] || { stars: 0, coins: 0 };
      if (s > b.stars || coins > b.coins) store.best[level.id] = { stars: Math.max(s, b.stars), coins: Math.max(coins, b.coins) };
      save();
      if (!bot) sfx.win();
    } else { crashFx = 1; if (!bot) sfx.crash(); }
    if (bot) return;
    setTimeout(showResult, ok ? 250 : 420);
  }
  function showResult() {
    if (st !== "result") return;
    el.sheet.classList.add("on");
    el.btnPause.hidden = true;
    el.btnNext.hidden = false;
    if (mode !== "level") {
      const kind = mode, dateAtRun = runDate;
      el.resTitle.textContent = "撞到車了　" + result.score + " 分";
      el.resStars.textContent = result.newBest ? "新紀錄！" : "";
      el.resBody.textContent = (kind === "daily"
        ? "今天（" + dateAtRun.slice(5).replace("-", "/") + "）最佳 " + result.best + " 分，連續玩了 " + streakShown(store.daily, dateAtRun) + " 天。"
        : "最佳 " + result.best + " 分。") + "開了 " + result.dist + " 公尺，金幣 " + result.coins + " 枚。";
      el.btnRetry.textContent = "馬上再開";
      actPri = function () { startRun(kind); };
      el.btnNext.hidden = true; actSec = null;
      el.btnMenu.textContent = "回選單";
      maybeAd("result");
      return;
    }
    el.resTitle.textContent = result.ok ? "到終點了" : "撞到車了";
    el.resStars.textContent = result.ok ? "★".repeat(result.stars) + "☆".repeat(3 - result.stars) : "";
    el.resBody.textContent = result.ok
      ? "金幣 " + result.coins + " 枚（三星要 " + course.star3 + " 枚）。"
      : "開到 " + Math.round(result.progress * 100) + "%。按「馬上再開」立刻重來，不用等。";
    const id = level.id;
    el.btnMenu.textContent = "關卡選單";
    if (result.ok && id === LEVELS.length) {
      // 破完最後一關：下一步只有一個——去無限模式
      el.resBody.textContent += "　無限模式和每日挑戰解鎖了！";
      el.btnRetry.textContent = "挑戰無限模式";
      actPri = function () { startRun("endless"); };
      el.btnNext.textContent = "再玩這關"; actSec = function () { startLevel(id); };
    } else {
      el.btnRetry.textContent = "馬上再開";
      actPri = function () { startLevel(id); };
      el.btnNext.textContent = "下一關";
      actSec = function () { maybeAd("next"); startLevel(id + 1); };
      el.btnNext.hidden = !(result.ok && id < LEVELS.length);
    }
    maybeAd("result");
  }
  // 廣告呼叫點（預設關閉；永遠不在關卡進行中或失敗當下插入）
  function maybeAd(where) {
    if (!CFG.ADS_ENABLED || !CFG.ADS_CLIENT || where !== "next") return false;
    try { if (typeof window.adBreak === "function") window.adBreak({ type: "next", name: "level-next" }); } catch (e) {}
    return true;
  }
  function menu() {
    st = "menu"; bot = null;
    el.sheet.classList.remove("on"); el.menu.hidden = false; el.hud.hidden = true; el.btnView.hidden = true; el.btnPause.hidden = true; el.hint.hidden = true;
    renderMenu();
  }
  function unlocked(id) { return id === 1 || !!(store.best[id - 1] && store.best[id - 1].stars); }
  function modesOpen() { const b = store.best[LEVELS.length]; return !!(b && b.stars); }
  function renderModes() {
    const open = modesOpen(), today = todayStr();
    el.modes.className = open ? "on" : "";
    const dl = store.daily, shown = streakShown(dl, today), played = dl.date === today;
    const cards = [
      { id: "endless", title: "無限模式", sub: open ? (store.endless.best ? "最佳 " + store.endless.best + " 分" : "還沒玩過，車流越來越快") : "破完 " + LEVELS.length + " 關解鎖",
        go: function () { startRun("endless"); } },
      { id: "daily", title: "每日挑戰　" + today.slice(5).replace("-", "/"),
        sub: open ? (played ? "今日最佳 " + dl.best + " 分" : "今天還沒玩") + "　連續 " + shown + " 天" : "破完 " + LEVELS.length + " 關解鎖",
        go: function () { startRun("daily"); } }
    ];
    el.modes.innerHTML = '<h2>' + (open ? "闖關完成，接下來玩這個" : "闖關之後") + '</h2><div class="choices"></div>';
    const choices = el.modes.querySelector(".choices");
    cards.forEach(function (c, i) {
      const b = document.createElement("button");
      b.id = "mode-" + c.id; b.disabled = !open;
      b.className = open && (i === 0 ? !store.endless.runs : (store.endless.runs > 0 && !played)) ? "go" : "";
      b.innerHTML = '<span class="n">' + c.title + '</span><span class="s">' + c.sub + "</span>";
      b.addEventListener("click", function () { unlock(); c.go(); });
      choices.appendChild(b);
    });
  }
  // 選單主卡：下一步要玩的關（第一個已解鎖但還沒過的關）
  function nextLevelId() {
    for (let i = 0; i < LEVELS.length; i++) {
      const id = LEVELS[i].id, b = store.best[id];
      if (unlocked(id) && !(b && b.stars)) return id;
    }
    return null;
  }
  function renderHero() {
    if (!el.btnStart) return;
    const done = LEVELS.filter(function (L) { const b = store.best[L.id]; return b && b.stars; }).length;
    const next = nextLevelId(), last = LEVELS.length;
    let label, go;
    if (modesOpen()) {
      el.heroTitle.textContent = "歡迎回來";
      el.heroText.textContent = "已完成 " + last + " / " + last + " 關。全部關卡都完成了。";
      label = store.endless.runs ? "無限模式" : "挑戰無限模式";
      go = function () { startRun("endless"); };
    } else if (done > 0) {
      el.heroTitle.textContent = "歡迎回來";
      el.heroText.textContent = "已完成 " + done + " / " + last + " 關。" + (next ? "下一關：" + next + "　" + LEVELS[next - 1].name + "。" : "");
      const id = next || 1;
      label = "接續第 " + id + " 關";
      go = function () { startLevel(id); };
    } else {
      el.heroTitle.textContent = "怎麼玩";
      el.heroText.textContent = "點畫面左半邊往左換一道，點右半邊往右換一道。閃過車流、撿金幣，開到終點旗就過關。";
      label = "開始第 1 關";
      go = function () { startLevel(1); };
    }
    el.btnStart.textContent = label;
    el.btnStart.onclick = function () { unlock(); go(); };
  }
  function renderMenu() {
    renderModes();
    renderHero();
    el.menu.scrollTop = 0;
    el.levels.innerHTML = "";
    LEVELS.forEach(function (L) {
      const b = document.createElement("button");
      const best = store.best[L.id];
      b.disabled = !unlocked(L.id);
      b.innerHTML = '<span class="n">' + (best && best.stars ? "✓　" : "") + L.id + "　" + L.name + '</span><span class="s">' +
        (best && best.stars ? "★".repeat(best.stars) + '<span class="off">' + "☆".repeat(3 - best.stars) + "</span>" + (best.coins != null ? "　金幣 " + best.coins : "") : (b.disabled ? "未解鎖" : "未過關")) + "</span>";
      b.addEventListener("click", function () { unlock(); startLevel(L.id); });
      el.levels.appendChild(b);
    });
  }

  // ---------- 繪圖 ----------
  let W = 0, H = 0, dpr = 1;
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    // 畫布尺寸由 scene3d.js 的 renderer 管理
  }
  // 其他車：4 種低彩度顏色（都不是黃色，避免和玩家車混淆）
  const PAL = ["#b08585", "#7f95ad", "#8fa07a", "#9a8fb0"];
  function pal(i) { return PAL[i % PAL.length]; }
  // 場景：考照練習式平面畫法（見 docs/car-visual-spec.md）
  const ART = {
    ground: "#b7cea8", road: "#516766", shoulder: "#decdaf", dash: "#eee6c8",
    finishDark: "#465960", finishLight: "#fff6de",
    player: "#f3be59", glassFront: "#426965", glassRear: "#658a80", lamp: "#fff8dd",
    truckBox: "#d9d0b6", coin: "#f6c25e", coinEdge: "#cf8a19", indicator: "#ffc835"
  };
  function rr(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  // 平面車（俯視，車頭朝上）：圓角車身、前擋與後窗、前方兩個小頭燈，無陰影、無描邊
  function drawCar(cx, cy, w, h, color, opts) {
    opts = opts || {};
    ctx.fillStyle = color; rr(cx - w / 2, cy - h / 2, w, h, w * 0.24); ctx.fill();
    ctx.fillStyle = ART.glassFront;
    rr(cx - w * 0.37, cy - h * 0.27, w * 0.74, h * 0.15, 3); ctx.fill();
    ctx.fillStyle = ART.glassRear;
    rr(cx - w * 0.35, cy + h * 0.17, w * 0.70, h * 0.11, 3); ctx.fill();
    ctx.fillStyle = ART.lamp;
    ctx.fillRect(cx - w * 0.40, cy - h / 2 + h * 0.03, w * 0.18, h * 0.045);
    ctx.fillRect(cx + w * 0.22, cy - h / 2 + h * 0.03, w * 0.18, h * 0.045);
    if (opts.blink) {
      const on = Math.floor(performance.now() / 160) % 2 === 0;
      if (on) {
        ctx.fillStyle = ART.indicator;
        const sx = opts.dir > 0 ? cx + w / 2 - 4 : cx - w / 2 - 2;
        ctx.fillRect(sx, cy - h / 2 + 2, 6, 7); ctx.fillRect(sx, cy + h / 2 - 9, 6, 7);
      }
    }
  }
  // 卡車：前方駕駛室用車色，後方車廂米色，平面無陰影
  function drawTruck(cx, cy, w, h, color) {
    ctx.fillStyle = ART.truckBox; rr(cx - w / 2, cy - h / 2 + h * 0.24, w, h * 0.76, 5); ctx.fill();
    ctx.fillStyle = color; rr(cx - w / 2, cy - h / 2, w, h * 0.22, 6); ctx.fill();
    ctx.fillStyle = ART.glassFront; rr(cx - w * 0.36, cy - h / 2 + 4, w * 0.72, h * 0.08, 3); ctx.fill();
  }
  // ---- 車後／駕駛座視角：和考照練習 street-camera 同一套平面透視（只換畫法，不碰物理與判定）----
  // 座標：縱向 s（往前為正）、橫向以「道」為單位（1 道 = LANE_WU 個世界單位）、z 為高度
  const LANE_WU = 3.0;
  const P3 = {
    skyTop: "#83c7da", skyBottom: "#eff1ce", verge: "#b5c79d",
    carSide: "#efb74c", carBack: "#d9983f", carTop: "#ffcf70", carBottom: "#424e50",
    glass: "#476972", tail: "#b84a3f", tailLit: "#ffe260", plate: "#fff3d1",
    truckBack: "#c2baa2", truckSide: "#d9d0b6", head: "#fff8dd"
  };
  function shade(hex, k) {
    const n = parseInt(hex.slice(1), 16), r = Math.round(((n >> 16) & 255) * k), g = Math.round(((n >> 8) & 255) * k), b = Math.round((n & 255) * k);
    return "rgb(" + r + "," + g + "," + b + ")";
  }
  function drawPerspective(cockpit) {
    const N = level.lanes, g = ctx.createLinearGradient(0, 0, 0, H * 0.47);
    const behind = cockpit ? -0.4 : 6.6, height = cockpit ? 0.95 : 2.35;
    const lens = Math.min(W * 0.86, H * (cockpit ? 0.97 : 1.12)), horizon = H * (cockpit ? 0.47 : 0.34);
    g.addColorStop(0, P3.skyTop); g.addColorStop(1, P3.skyBottom);
    ctx.fillStyle = ART.ground; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, horizon);
    ctx.fillStyle = P3.verge; ctx.fillRect(0, horizon, W, H - horizon);
    const camX = car.x + 0.5, camS = car.s - behind;
    function proj(p) {
      const d = p[0] - camS;
      return [W / 2 + lens * ((p[1] - camX) * LANE_WU) / d, horizon + lens * (height - (p[2] || 0)) / d, d];
    }
    function poly(pts, color) {
      const out = [];
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i], q = pts[(i + 1) % pts.length];
        const dp = p[0] - camS, dq = q[0] - camS;
        if (dp >= 0.6) out.push(p);
        if ((dp >= 0.6) !== (dq >= 0.6)) {
          const k = (0.6 - dp) / (dq - dp);
          out.push([0.6 + camS, p[1] + (q[1] - p[1]) * k, (p[2] || 0) + ((q[2] || 0) - (p[2] || 0)) * k]);
        }
      }
      if (out.length < 3) return;
      ctx.beginPath();
      out.forEach(function (p, i) { const s = proj(p); if (i) ctx.lineTo(s[0], s[1]); else ctx.moveTo(s[0], s[1]); });
      ctx.closePath(); ctx.fillStyle = color; ctx.fill();
    }
    function strip(s1, x1, s2, x2, color) { poly([[s1, x1], [s2, x1], [s2, x2], [s1, x2]], color); }
    // 長方體：s0..s1、x0..x1、z0..z1，依鏡頭位置畫看得到的面
    function box(s0, s1, x0, x1, z0, z1, c) {
      const faces = [];
      faces.push({ d: (s0 + s1) / 2, f: function () { poly([[s0, x0, z1], [s1, x0, z1], [s1, x1, z1], [s0, x1, z1]], c.top); } });
      if (camS < s0) faces.push({ d: s0, f: function () { poly([[s0, x0, z0], [s0, x1, z0], [s0, x1, z1], [s0, x0, z1]], c.back || c.side); } });
      if (camS > s1) faces.push({ d: s1, f: function () { poly([[s1, x0, z0], [s1, x1, z0], [s1, x1, z1], [s1, x0, z1]], c.front || c.side); } });
      if (camX < x0) faces.push({ d: (s0 + s1) / 2 - 0.01, f: function () { poly([[s0, x0, z0], [s1, x0, z0], [s1, x0, z1], [s0, x0, z1]], c.side); } });
      if (camX > x1) faces.push({ d: (s0 + s1) / 2 - 0.01, f: function () { poly([[s0, x1, z0], [s1, x1, z0], [s1, x1, z1], [s0, x1, z1]], c.side); } });
      // 先畫遠的
      faces.sort(function (a, b) { return b.d - a.d; });
      faces.forEach(function (x) { x.f(); });
    }
    const far = car.s + 260;
    // 路肩、路面
    strip(camS, -1.2, far, 0, ART.shoulder); strip(camS, N, far, N + 1.2, ART.shoulder);
    strip(camS, 0, far, N, ART.road);
    for (let l = 1; l < N; l++) {
      const start = Math.floor((camS - 44) / 44) * 44;
      for (let s = start; s < far; s += 44) strip(s, l - 0.012, s + 22, l + 0.012, ART.dash);
    }
    // 終點線
    const fin = course.finish;
    if (isFinite(fin) && fin > camS) {
      for (let i = 0; i < N * 4; i++) for (let j = 0; j < 2; j++) {
        poly([[fin + j * 0.25, i / 4], [fin + (j + 1) * 0.25, i / 4], [fin + (j + 1) * 0.25, (i + 1) / 4], [fin + j * 0.25, (i + 1) / 4]], (i + j) % 2 ? ART.finishDark : ART.finishLight);
      }
    }
    // 由遠到近畫物件
    const items = [];
    course.rows.forEach(function (r, i) {
      // 已經整排開過去的車不畫：它們在鏡頭前很近，會變成巨大的色塊
      if (r.d > far || r.d + r.len < Math.max(camS + 0.6, car.s - 1.0)) return;
      if (r.coin >= 0 && !got[i]) items.push({ s: r.d + r.len * 0.5, coin: r.coin });
      r.obs.forEach(function (o) {
        const warn = o.blink && (r.d - (car.s + CFG.CAR_L)) / level.v < CFG.BLINK_WARN_S && obsLane(o, r) !== o.to;
        items.push({ s: r.d + o.len, o: o, lane: obsLane(o, r), warn: warn });
      });
    });
    if (!cockpit) items.push({ s: car.s + CFG.CAR_L, player: true });
    items.sort(function (a, b) { return b.s - a.s; });
    items.forEach(function (it) {
      if (it.coin != null) {
        const cx = it.coin + 0.5, pts = [];
        for (let k = 0; k < 14; k++) { const a = k / 14 * 6.283; pts.push([it.s, cx + Math.cos(a) * 0.15, 0.55 + Math.sin(a) * 0.45]); }
        poly(pts, ART.coinEdge);
        const inner = [];
        for (let k = 0; k < 14; k++) { const a = k / 14 * 6.283; inner.push([it.s, cx + Math.cos(a) * 0.115, 0.55 + Math.sin(a) * 0.34]); }
        poly(inner, ART.coin);
        return;
      }
      if (it.player) { drawRearCar(it.s - CFG.CAR_L, it.s, car.x + 0.5, CFG.CAR_W, ART.player, false, 0, box, poly, true); return; }
      const o = it.o, c = pal(o.color), cx = it.lane + 0.5;
      if (o.kind === "truck") {
        const hw = CFG.OBS_W / 2;
        box(it.s - o.len, it.s - o.len * 0.24, cx - hw, cx + hw, 0.1, 1.9, { top: shade(P3.truckSide, 1.06), side: P3.truckSide, back: P3.truckBack, front: P3.truckSide });
        box(it.s - o.len * 0.24, it.s, cx - hw, cx + hw, 0.1, 1.45, { top: shade(c, 1.05), side: c, back: shade(c, 0.9), front: c });
        if (camS < it.s - o.len) {
          poly([[it.s - o.len, cx - hw * 0.8, 0.55], [it.s - o.len, cx - hw * 0.45, 0.55], [it.s - o.len, cx - hw * 0.45, 0.8], [it.s - o.len, cx - hw * 0.8, 0.8]], it.warn && o.to < o.lane && blinkOn() ? P3.tailLit : P3.tail);
          poly([[it.s - o.len, cx + hw * 0.45, 0.55], [it.s - o.len, cx + hw * 0.8, 0.55], [it.s - o.len, cx + hw * 0.8, 0.8], [it.s - o.len, cx + hw * 0.45, 0.8]], it.warn && o.to > o.lane && blinkOn() ? P3.tailLit : P3.tail);
        }
      } else {
        drawRearCar(it.s - o.len, it.s, cx, CFG.OBS_W, c, it.warn, o.to - o.lane, box, poly, false);
      }
    });
    if (cockpit) {
      // 駕駛座：黃色引擎蓋、深色儀表台、方向盤（同考照練習）
      // 引擎蓋只留畫面底部一條，不蓋到底部的提示框（提示框底邊在畫面底部往上 18px）
      const hoodTop = H - 16;
      ctx.save();
      ctx.beginPath(); ctx.rect(0, hoodTop, W, H - hoodTop); ctx.clip();
      ctx.beginPath(); ctx.moveTo(0, hoodTop + 10); ctx.quadraticCurveTo(W * 0.5, hoodTop - 6, W, hoodTop + 10); ctx.lineTo(W, H); ctx.lineTo(0, H);
      ctx.fillStyle = "#e6a745"; ctx.fill();
      ctx.restore();
    }
    if (st === "result" && result && !result.ok) {
      ctx.fillStyle = "rgba(255,120,60," + Math.max(0, crashFx) * 0.5 + ")"; ctx.fillRect(0, 0, W, H);
    }
    if (st === "play" && t < 3 && !bot) {
      const y = cockpit ? H * 0.62 : H * 0.55;
      ctx.fillStyle = "rgba(255,246,222,.14)";
      ctx.fillRect(0, y - 40, W / 2 - 2, 80); ctx.fillRect(W / 2 + 2, y - 40, W / 2, 80);
      ctx.fillStyle = "#fff6de"; ctx.font = "bold 28px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("◀", W * 0.18, y); ctx.fillText("▶", W * 0.82, y);
    }
  }
  function blinkOn() { return Math.floor(performance.now() / 160) % 2 === 0; }
  // 從後方看的平面車：車尾、車頂、後窗、尾燈；玩家車另有白色車牌。車頭朝 +s
  function drawRearCar(s0, s1, cx, w, color, warn, dir, box, poly, player) {
    const L = s1 - s0, hw = w / 2, camBehind = true;
    const side = player ? P3.carSide : color, back = player ? P3.carBack : shade(color, 0.9), top = player ? P3.carTop : shade(color, 1.06);
    box(s0, s1, cx - hw, cx + hw, 0.08, 0.62, { top: side, side: side, back: back, front: side });
    box(s0 + L * 0.24, s1 - L * 0.2, cx - hw * 0.84, cx + hw * 0.84, 0.62, 1.12, { top: top, side: P3.glass, back: P3.glass, front: P3.glass });
    // 車尾細節（鏡頭在後方才看得到）
    const bs = s0 - 0.01;
    poly([[bs, cx - hw * 0.86, 0.3], [bs, cx - hw * 0.5, 0.3], [bs, cx - hw * 0.5, 0.5], [bs, cx - hw * 0.86, 0.5]], warn && dir < 0 && blinkOn() ? P3.tailLit : P3.tail);
    poly([[bs, cx + hw * 0.5, 0.3], [bs, cx + hw * 0.86, 0.3], [bs, cx + hw * 0.86, 0.5], [bs, cx + hw * 0.5, 0.5]], warn && dir > 0 && blinkOn() ? P3.tailLit : P3.tail);
    if (player) poly([[bs, cx - hw * 0.26, 0.26], [bs, cx + hw * 0.26, 0.26], [bs, cx + hw * 0.26, 0.42], [bs, cx - hw * 0.26, 0.42]], P3.plate);
  }
  // 視角：和考照練習一樣三段循環 俯視 → 車後 → 駕駛座（按 C 或按鈕），不存偏好；只影響畫法
  const VIEW_NAMES = ["俯視", "車後", "駕駛座"];
  let view = 1; // 預設車後，和考照練習的換道練習一樣；不存偏好
  function cycleView() {
    view = (view + 1) % VIEW_NAMES.length;
    el.btnView.textContent = "視角：" + VIEW_NAMES[view];
  }
  function draw() {
    if (view && course && car) { drawPerspective(view === 2); return; }
    ctx.fillStyle = ART.ground; ctx.fillRect(0, 0, W, H);
    if (!course) return;
    const N = level.lanes;
    const laneW = Math.min(W * 0.84 / N, 112);
    const roadW = laneW * N, x0 = (W - roadW) / 2;
    const carY = H - Math.max(150, H * 0.2);
    const ppm = (carY - 40) / (vView() * CFG.VIEW_S);
    const sy = function (s) { return carY - (s - car.s) * ppm; };
    // 路肩與路面（平面，無紋路）
    ctx.fillStyle = ART.shoulder; ctx.fillRect(x0 - 10, 0, 10, H); ctx.fillRect(x0 + roadW, 0, 10, H);
    ctx.fillStyle = ART.road; ctx.fillRect(x0, 0, roadW, H);
    ctx.strokeStyle = ART.dash; ctx.lineWidth = 3; ctx.setLineDash([22, 22]); ctx.lineDashOffset = -car.s * ppm;
    for (let l = 1; l < N; l++) { ctx.beginPath(); ctx.moveTo(x0 + l * laneW, 0); ctx.lineTo(x0 + l * laneW, H); ctx.stroke(); }
    ctx.setLineDash([]);
    const lx = function (l) { return x0 + (l + 0.5) * laneW; };
    // 終點
    const fy = sy(course.finish);
    if (fy > -30 && fy < H) {
      const sq = laneW / 4;
      for (let i = 0; i < N * 4; i++) for (let j = 0; j < 2; j++) { ctx.fillStyle = (i + j) % 2 ? ART.finishDark : ART.finishLight; ctx.fillRect(x0 + i * sq, fy - (j + 1) * sq, sq, sq); }
    }
    const cw = laneW * CFG.CAR_W, ow = laneW * CFG.OBS_W;
    course.rows.forEach(function (r, i) {
      const yTop = sy(r.d + r.len), yBot = sy(r.d);
      if (yBot < -60 || yTop > H + 60) return;
      if (r.coin >= 0 && !got[i]) {
        const cy = sy(r.d + r.len * 0.5), cx = lx(r.coin), rad = Math.min(laneW * 0.16, 15);
        ctx.fillStyle = ART.coinEdge; ctx.beginPath(); ctx.arc(cx, cy, rad, 0, 7); ctx.fill();
        ctx.fillStyle = ART.coin; ctx.beginPath(); ctx.arc(cx, cy, rad * 0.78, 0, 7); ctx.fill();
      }
      r.obs.forEach(function (o) {
        const ox = lx(obsLane(o, r));
        const y0 = sy(r.d + o.len), y1 = sy(r.d);
        const warn = o.blink && (r.d - (car.s + CFG.CAR_L)) / level.v < CFG.BLINK_WARN_S && obsLane(o, r) !== o.to;
        if (o.kind === "truck") drawTruck(ox, (y0 + y1) / 2, ow, y1 - y0, pal(o.color));
        else drawCar(ox, (y0 + y1) / 2, ow, y1 - y0, pal(o.color), { blink: warn, dir: o.to - o.lane });
      });
    });
    // 玩家
    const px = x0 + (car.x + 0.5) * laneW, ph = CFG.CAR_L * ppm;
    drawCar(px, carY - ph / 2, cw, ph, ART.player, { player: true });
    if (st === "result" && result && !result.ok) {
      ctx.fillStyle = "rgba(255,120,60," + Math.max(0, crashFx) * 0.5 + ")"; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 3;
      for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283; ctx.beginPath(); ctx.moveTo(px + Math.cos(a) * 14, carY - ph + Math.sin(a) * 14); ctx.lineTo(px + Math.cos(a) * 30, carY - ph + Math.sin(a) * 30); ctx.stroke(); }
    }
    // 左右提示
    if (st === "play" && t < 3 && !bot) {
      ctx.fillStyle = "rgba(255,246,222,.14)";
      ctx.fillRect(0, carY - 40, W / 2 - 2, 80); ctx.fillRect(W / 2 + 2, carY - 40, W / 2, 80);
      ctx.fillStyle = "#fff6de"; ctx.font = "bold 28px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("◀", W * 0.18, carY); ctx.fillText("▶", W * 0.82, carY);
    }
  }

  let last = 0, acc = 0;
  function loop(ts) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, last ? (ts - last) / 1000 : 0); last = ts;
    if (st === "play" && !paused) {
      acc += dt;
      while (acc >= CFG.TICK) { step(CFG.TICK); acc -= CFG.TICK; if (st !== "play") break; }
      hud();
    } else acc = 0;
    if (crashFx > 0) crashFx = Math.max(0, crashFx - dt * 1.6);
  }

  // ---------- 輸入：pointerdown 立即生效 ----------
  canvas.addEventListener("pointerdown", function (e) {
    e.preventDefault(); unlock();
    press(e.clientX < W / 2 ? -1 : 1);
  });
  window.addEventListener("keydown", function (e) {
    if (e.repeat) return;
    if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") press(-1);
    else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") press(1);
    else if ((e.key === "c" || e.key === "C") && st !== "menu" && !el.hud.hidden) cycleView();
    else if ((e.key === "Enter" || e.key === " ") && st === "result" && el.sheet.classList.contains("on") && actPri) actPri();
  });
  el.btnMute.textContent = muted ? "聲音 關" : "聲音 開";
  el.btnMute.addEventListener("click", function () { muted = !muted; store.muted = muted; save(); el.btnMute.textContent = muted ? "聲音 關" : "聲音 開"; });
  el.btnView.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
  el.btnView.addEventListener("click", function (e) { e.stopPropagation(); cycleView(); el.btnView.blur(); });
  el.btnPause.addEventListener("click", function () { if (st !== "play") return; paused = !paused; el.btnPause.textContent = paused ? "繼續" : "暫停"; });
  el.btnRetry.addEventListener("click", function () { unlock(); if (actPri) actPri(); });
  el.btnNext.addEventListener("click", function () { unlock(); if (actSec) actSec(); });
  el.btnMenu.addEventListener("click", menu);
  document.addEventListener("visibilitychange", function () { if (document.hidden && st === "play") { paused = true; el.btnPause.textContent = "繼續"; } });
  window.addEventListener("resize", resize);
  resize(); renderMenu(); requestAnimationFrame(loop);

  // ---------- 自動檢查 ----------
  function beatLevel(id, opts) {
    opts = opts || {};
    startLevel(id, { bot: opts.driver || "skilled" });
    let n = 0;
    while (st === "play" && n++ < 60 * 200) step(CFG.TICK);
    const out = Object.assign({ driver: bot.style }, result);
    menu();
    return out;
  }
  // 無限／每日機器人：dist 上限（公尺）內不撞就算通過
  function beatRun(kind, opts) {
    opts = opts || {};
    startRun(kind, { bot: opts.driver || "skilled", date: opts.date, seed: opts.seed });
    const cap = opts.cap || 2500;
    let n = 0;
    while (st === "play" && car.s < cap && n++ < 60 * 400) step(CFG.TICK);
    const out = { driver: bot ? bot.style : null, crashed: st === "result", dist: Math.floor(car.s), t: t, coins: coins, v: +level.v.toFixed(2),
      score: scoreNow(), lanes: level.lanes, rows: course.rows.length };
    if (st === "play") { st = "menu"; }
    menu();
    return out;
  }
  // 同一天的版面指紋（前 N 公尺所有車的位置）
  function dailyHash(date, meters) {
    const D = dailySetup(date);
    const C = makeRun({ lanes: D.lanes, seed: D.seed, profile: profileFor(0.25, 1400) });
    extendRun(C, meters || 600);
    return { hash: hashStr(JSON.stringify(C.rows.map(function (r) { return [Math.round(r.d * 100), r.coin, r.obs.map(function (o) { return [o.lane, o.to, o.kind]; })]; }))), lanes: D.lanes, rows: C.rows.length };
  }
  function beatAll(opts) {
    opts = opts || {};
    const d = opts.driver || "skilled";
    const rows = LEVELS.map(function (L) { return beatLevel(L.id, { driver: d }); });
    const ok = d === "skilled" ? rows.every(function (r) { return r.ok && r.stars === 3; }) : rows.every(function (r) { return !r.ok; });
    return { driver: d, ok: ok, rows: rows };
  }
  // 給 3D 渲染層讀取的狀態（唯讀用途）
  window.__HD_STATE__ = function () {
    return { st: st, mode: mode, level: level, course: course, car: car, got: got, view: view, t: t, result: result, crashFx: crashFx, bot: bot, paused: paused, obsLane: obsLane };
  };
  window.__HUANDAO__ = {
    CFG: CFG,
    LEVELS: LEVELS.map(function (L) { const c = COURSES[L.id]; return { id: L.id, name: L.name, lanes: L.lanes, v: L.v, finishSec: +(c.finish / L.v).toFixed(1), maxCoins: c.maxCoins, star3: c.star3 }; }),
    startLevel: startLevel, beatLevel: beatLevel, beatAll: beatAll, press: press,
    startEndless: function (o) { startRun("endless", o); }, startDaily: function (o) { startRun("daily", o); },
    showResult: showResult, setView: function (v) { view = v; el.btnView.textContent = "視角：" + VIEW_NAMES[view]; }, beatRun: beatRun, setToday: function (d) { todayOverride = d || null; renderModes(); }, today: todayStr,
    dailyHash: dailyHash, profileAt: function (d, kind) { const P = (kind === "daily" ? profileFor(0.25, 1400) : profileFor(0, 1800))(d); return P; },
    streakAfterPlay: streakAfterPlay, streakShown: streakShown, dayShift: dayShift, modesOpen: modesOpen, store: function () { return JSON.parse(JSON.stringify(store)); },
    get: function () { return { st: st, mode: mode, id: level && level.id, t: t, s: car && car.s, x: car && car.x, coins: coins, v: level && level.v, score: car ? scoreNow() : 0 }; },
    adsState: function () { return { enabled: CFG.ADS_ENABLED, client: CFG.ADS_CLIENT }; }
  };
})();
