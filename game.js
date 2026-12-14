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

  // ---------- DOM ----------
  const $ = function (id) { return document.getElementById(id); };
  const canvas = $("c"), ctx = canvas.getContext("2d");
  const el = {
    hud: $("hud"), hudTitle: $("hudTitle"), hudSub: $("hudSub"), btnMute: $("btnMute"), btnPause: $("btnPause"),
    hint: $("hint"), hintText: $("hintText"), sheet: $("sheet"), resTitle: $("resTitle"), resStars: $("resStars"),
    resBody: $("resBody"), btnRetry: $("btnRetry"), btnNext: $("btnNext"), btnMenu: $("btnMenu"), menu: $("menu"), levels: $("levels")
  };

  let store = {};
  try { store = JSON.parse(localStorage.getItem(CFG.STORE_KEY) || "{}") || {}; } catch (e) { store = {}; }
  function save() { try { localStorage.setItem(CFG.STORE_KEY, JSON.stringify(store)); } catch (e) {} }
  store.best = store.best || {};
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
  let level = null, course = null, st = "menu", paused = false;
  let car = null, t = 0, coins = 0, got = null, result = null, crashFx = 0;
  let bot = null;

  function laneX(l) { return l; }
  function startLevel(id, opts) {
    opts = opts || {};
    level = LEVELS.find(function (L) { return L.id === id; }) || LEVELS[0];
    course = COURSES[level.id];
    car = { s: 0, x: course.start, target: course.start };
    t = 0; coins = 0; got = {}; result = null; crashFx = 0; paused = false;
    bot = opts.bot ? { style: opts.bot, last: -1, side: 1 } : null;
    st = "play";
    el.menu.hidden = true; el.sheet.classList.remove("on"); el.hud.hidden = false;
    el.btnPause.hidden = false; el.btnPause.textContent = "暫停";
    el.hint.hidden = false; el.hintText.textContent = level.hint;
    el.hudTitle.textContent = "第 " + level.id + " 關　" + level.name;
    hud();
  }
  function hud() {
    if (!course) return;
    const p = Math.min(100, Math.round(car.s / course.finish * 100));
    el.hudSub.textContent = "金幣 " + coins + "　三星 " + course.star3 + "　進度 " + p + "%";
  }
  function press(dir) {
    if (st !== "play" || paused) return;
    const n = Math.max(0, Math.min(level.lanes - 1, car.target + dir));
    if (n !== car.target) { car.target = n; if (!bot) sfx.lane(); }
    if (!bot && t > 1.2) el.hint.hidden = true;
  }

  function obsLane(o, row) {
    if (!o.blink) return o.lane;
    const dt = (row.d - (car.s + CFG.CAR_L)) / level.v; // 距離（秒）
    if (dt > CFG.BLINK_SHIFT_S) return o.lane;
    const prog = Math.min(1, (CFG.BLINK_SHIFT_S - dt) * CFG.BLINK_SPEED);
    return o.lane + (o.to - o.lane) * prog;
  }

  function step(dt) {
    if (st !== "play" || paused) return;
    if (bot) driveBot();
    t += dt;
    car.s += level.v * dt;
    const sp = dt / CFG.LANE_T;
    if (car.x < car.target) car.x = Math.min(car.target, car.x + sp);
    else if (car.x > car.target) car.x = Math.max(car.target, car.x - sp);
    const rows = course.rows;
    for (let i = 0; i < rows.length; i++) {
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
    for (let i = 0; i < rows.length; i++) { if (rows[i].d + rows[i].len >= car.s) { j = i; break; } }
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
  function finish(ok) {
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
    el.resTitle.textContent = result.ok ? "到終點了" : "撞到車了";
    el.resStars.textContent = result.ok ? "★".repeat(result.stars) + "☆".repeat(3 - result.stars) : "";
    el.resBody.textContent = result.ok
      ? "金幣 " + result.coins + " 枚（三星要 " + course.star3 + " 枚）。"
      : "開到 " + Math.round(result.progress * 100) + "%。按「馬上再開」立刻重來，不用等。";
    el.btnNext.hidden = !(result.ok && level.id < LEVELS.length);
    el.btnRetry.textContent = "馬上再開";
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
    el.sheet.classList.remove("on"); el.menu.hidden = false; el.hud.hidden = true; el.btnPause.hidden = true; el.hint.hidden = true;
    renderMenu();
  }
  function unlocked(id) { return id === 1 || !!(store.best[id - 1] && store.best[id - 1].stars); }
  function renderMenu() {
    el.levels.innerHTML = "";
    LEVELS.forEach(function (L) {
      const b = document.createElement("button");
      const best = store.best[L.id];
      b.disabled = !unlocked(L.id);
      b.innerHTML = '<span class="n">' + L.id + "　" + L.name + '</span><span class="s">' +
        (best ? "★".repeat(best.stars) + "☆".repeat(3 - best.stars) : (b.disabled ? "未解鎖" : "未過關")) + "</span>";
      b.addEventListener("click", function () { unlock(); startLevel(L.id); });
      el.levels.appendChild(b);
    });
  }

  // ---------- 繪圖 ----------
  let W = 0, H = 0, dpr = 1;
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.floor(W * dpr); canvas.height = Math.floor(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  const PAL = ["#d9534f", "#4a90d9", "#5cb85c", "#9b59b6", "#e8e2d4"];
  function rr(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function drawCar(cx, cy, w, h, color, opts) {
    opts = opts || {};
    ctx.fillStyle = "rgba(0,0,0,.28)"; rr(cx - w / 2 + 3, cy - h / 2 + 5, w, h, w * 0.28); ctx.fill();
    ctx.fillStyle = color; rr(cx - w / 2, cy - h / 2, w, h, w * 0.28); ctx.fill();
    ctx.fillStyle = "rgba(25,32,40,.85)";
    rr(cx - w * 0.36, cy - h * (opts.player ? 0.24 : 0.3), w * 0.72, h * 0.2, 4); ctx.fill();
    rr(cx - w * 0.34, cy + h * 0.14, w * 0.68, h * 0.14, 4); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.18)"; rr(cx - w * 0.3, cy - h * 0.04, w * 0.6, h * 0.14, 3); ctx.fill();
    if (opts.blink) {
      const on = Math.floor(performance.now() / 160) % 2 === 0;
      if (on) {
        ctx.fillStyle = "#ffb400";
        const sx = opts.dir > 0 ? cx + w / 2 - 4 : cx - w / 2 - 2;
        ctx.fillRect(sx, cy - h / 2 + 2, 6, 7); ctx.fillRect(sx, cy + h / 2 - 9, 6, 7);
      }
    }
  }
  function drawTruck(cx, cy, w, h, color) {
    ctx.fillStyle = "rgba(0,0,0,.28)"; rr(cx - w / 2 + 3, cy - h / 2 + 5, w, h, 6); ctx.fill();
    ctx.fillStyle = "#d8d3c8"; rr(cx - w / 2, cy - h / 2 + h * 0.24, w, h * 0.76, 5); ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,.12)"; ctx.lineWidth = 1;
    for (let k = 1; k < 4; k++) { ctx.beginPath(); ctx.moveTo(cx - w / 2 + 3, cy - h / 2 + h * 0.24 + k * h * 0.19); ctx.lineTo(cx + w / 2 - 3, cy - h / 2 + h * 0.24 + k * h * 0.19); ctx.stroke(); }
    ctx.fillStyle = color; rr(cx - w / 2, cy - h / 2, w, h * 0.22, 6); ctx.fill();
    ctx.fillStyle = "rgba(25,32,40,.85)"; rr(cx - w * 0.36, cy - h / 2 + 4, w * 0.72, h * 0.08, 3); ctx.fill();
  }
  function draw() {
    ctx.fillStyle = "#3f6b3a"; ctx.fillRect(0, 0, W, H);
    if (!course) return;
    const N = level.lanes;
    const laneW = Math.min(W * 0.84 / N, 112);
    const roadW = laneW * N, x0 = (W - roadW) / 2;
    const carY = H - Math.max(150, H * 0.2);
    const ppm = (carY - 40) / (level.v * CFG.VIEW_S);
    const sy = function (s) { return carY - (s - car.s) * ppm; };
    // 路肩與草地紋
    const scroll = (car.s * ppm) % 40;
    ctx.fillStyle = "#4b7a44";
    for (let y = -40 + scroll; y < H; y += 40) { ctx.fillRect(0, y, x0 - 10, 18); ctx.fillRect(x0 + roadW + 10, y, W, 18); }
    ctx.fillStyle = "#c9c2b2"; ctx.fillRect(x0 - 10, 0, 10, H); ctx.fillRect(x0 + roadW, 0, 10, H);
    ctx.fillStyle = "#3b4048"; ctx.fillRect(x0, 0, roadW, H);
    ctx.strokeStyle = "rgba(244,239,230,.75)"; ctx.lineWidth = 3; ctx.setLineDash([22, 22]); ctx.lineDashOffset = -car.s * ppm;
    for (let l = 1; l < N; l++) { ctx.beginPath(); ctx.moveTo(x0 + l * laneW, 0); ctx.lineTo(x0 + l * laneW, H); ctx.stroke(); }
    ctx.setLineDash([]);
    const lx = function (l) { return x0 + (l + 0.5) * laneW; };
    // 終點
    const fy = sy(course.finish);
    if (fy > -30 && fy < H) {
      const sq = laneW / 4;
      for (let i = 0; i < N * 4; i++) for (let j = 0; j < 2; j++) { ctx.fillStyle = (i + j) % 2 ? "#111" : "#f4efe6"; ctx.fillRect(x0 + i * sq, fy - (j + 1) * sq, sq, sq); }
    }
    const cw = laneW * CFG.CAR_W, ow = laneW * CFG.OBS_W;
    course.rows.forEach(function (r, i) {
      const yTop = sy(r.d + r.len), yBot = sy(r.d);
      if (yBot < -60 || yTop > H + 60) return;
      if (r.coin >= 0 && !got[i]) {
        const cy = sy(r.d + r.len * 0.5), cx = lx(r.coin), rad = Math.min(laneW * 0.16, 15);
        ctx.fillStyle = "#b8860b"; ctx.beginPath(); ctx.arc(cx, cy + 2, rad, 0, 7); ctx.fill();
        ctx.fillStyle = "#f6c945"; ctx.beginPath(); ctx.arc(cx, cy, rad, 0, 7); ctx.fill();
        ctx.fillStyle = "#fff3b0"; ctx.beginPath(); ctx.arc(cx - rad * 0.3, cy - rad * 0.3, rad * 0.3, 0, 7); ctx.fill();
      }
      r.obs.forEach(function (o) {
        const ox = lx(obsLane(o, r));
        const y0 = sy(r.d + o.len), y1 = sy(r.d);
        const warn = o.blink && (r.d - (car.s + CFG.CAR_L)) / level.v < CFG.BLINK_WARN_S && obsLane(o, r) !== o.to;
        if (o.kind === "truck") drawTruck(ox, (y0 + y1) / 2, ow, y1 - y0, PAL[o.color]);
        else drawCar(ox, (y0 + y1) / 2, ow, y1 - y0, PAL[o.color], { blink: warn, dir: o.to - o.lane });
      });
    });
    // 玩家
    const px = x0 + (car.x + 0.5) * laneW, ph = CFG.CAR_L * ppm;
    drawCar(px, carY - ph / 2, cw, ph, "#f0b429", { player: true });
    if (st === "result" && result && !result.ok) {
      ctx.fillStyle = "rgba(255,120,60," + Math.max(0, crashFx) * 0.5 + ")"; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 3;
      for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283; ctx.beginPath(); ctx.moveTo(px + Math.cos(a) * 14, carY - ph + Math.sin(a) * 14); ctx.lineTo(px + Math.cos(a) * 30, carY - ph + Math.sin(a) * 30); ctx.stroke(); }
    }
    // 左右提示
    if (st === "play" && t < 3 && !bot) {
      ctx.fillStyle = "rgba(244,239,230,.16)";
      ctx.fillRect(0, carY - 40, W / 2 - 2, 80); ctx.fillRect(W / 2 + 2, carY - 40, W / 2, 80);
      ctx.fillStyle = "#f4efe6"; ctx.font = "bold 28px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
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
    if (st !== "menu") draw();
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
    else if ((e.key === "Enter" || e.key === " ") && st === "result" && el.sheet.classList.contains("on")) startLevel(level.id);
  });
  el.btnMute.textContent = muted ? "聲音 關" : "聲音 開";
  el.btnMute.addEventListener("click", function () { muted = !muted; store.muted = muted; save(); el.btnMute.textContent = muted ? "聲音 關" : "聲音 開"; });
  el.btnPause.addEventListener("click", function () { if (st !== "play") return; paused = !paused; el.btnPause.textContent = paused ? "繼續" : "暫停"; });
  el.btnRetry.addEventListener("click", function () { unlock(); startLevel(level.id); });
  el.btnNext.addEventListener("click", function () { unlock(); maybeAd("next"); startLevel(level.id + 1); });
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
  function beatAll(opts) {
    opts = opts || {};
    const d = opts.driver || "skilled";
    const rows = LEVELS.map(function (L) { return beatLevel(L.id, { driver: d }); });
    const ok = d === "skilled" ? rows.every(function (r) { return r.ok && r.stars === 3; }) : rows.every(function (r) { return !r.ok; });
    return { driver: d, ok: ok, rows: rows };
  }
  window.__HUANDAO__ = {
    CFG: CFG,
    LEVELS: LEVELS.map(function (L) { const c = COURSES[L.id]; return { id: L.id, name: L.name, lanes: L.lanes, v: L.v, finishSec: +(c.finish / L.v).toFixed(1), maxCoins: c.maxCoins, star3: c.star3 }; }),
    startLevel: startLevel, beatLevel: beatLevel, beatAll: beatAll, press: press,
    get: function () { return { st: st, id: level && level.id, t: t, s: car && car.s, x: car && car.x, coins: coins }; },
    adsState: function () { return { enabled: CFG.ADS_ENABLED, client: CFG.ADS_CLIENT }; }
  };
})();
