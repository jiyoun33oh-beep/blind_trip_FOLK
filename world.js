// [팀원 1 전용] 실제 지도, 안개, 위치(GPS), 개척률, 시연 모드
const CLEAR = 130;          // 한 번에 안개가 걷히는 반경(m)
const ARRIVE = 100;         // 목적지에 이만큼 가까워지면 도착(m)
const KOREA = [[33.9, 125.9], [38.5, 129.7]]; // 전국이 보이는 범위
// 도시마다 역과 장소를 모두 담는 네모를 개척률 계산 구역으로 씀
const areaOf = (region) => {
  const all = [region.station, ...PLACES.filter((p) => p.region === region.id)], a = all.map((p) => p.lat), b = all.map((p) => p.lng);
  return { south: Math.min(...a) - .005, north: Math.max(...a) + .005, west: Math.min(...b) - .006, east: Math.max(...b) + .006 };
};
const World = {
  extra: [], born: [], found: 0, foundAt: 0, frame: 0, // 안개가 걷히는 효과와 새 장소 표시에 쓰는 시각
  region: REGIONS[0], mode: "gps", pos: null, points: [], zones: {}, walking: false, status: "", watch: null, timer: null, map: null, el: null, onMove: null, onZone: null,

  key() { return "blind-trip-fog-" + this.mode; }, // 시연 기록과 실제 기록을 따로 저장
  load(mode) {
    this.mode = mode; this.points = []; this.born = []; this.zones = {}; this.pos = null; this.status = ""; this.gps = "off"; this.time = 0; this.odd = null;
    try { const d = JSON.parse(localStorage.getItem(this.key())); if (d) { this.points = d.points || []; this.zones = d.zones || {}; } } catch (e) {}
    this.rateCache = null; this.draw();
  },
  save() { try { localStorage.setItem(this.key(), JSON.stringify({ points: this.points, zones: this.zones })); } catch (e) {} },
  clear() { this.points = []; this.born = []; this.zones = {}; this.rateCache = null; this.save(); this.draw(); },

  setRegion(region) { this.region = region; this.rateCache = null; },
  // 도시를 100m 칸으로 나눠, 안개가 걷힌 칸의 비율(%)
  rate() {
    if (this.rateCache !== null && this.rateCache !== undefined) return this.rateCache;
    const A = areaOf(this.region), dLat = 100 / 111195, dLng = dLat / Math.cos(A.south * RAD), rows = Math.ceil((A.north - A.south) / dLat), cols = Math.ceil((A.east - A.west) / dLng), open = new Set();
    this.points.forEach(([a, b]) => {
      const i = Math.round((a - A.south) / dLat), j = Math.round((b - A.west) / dLng);
      for (let y = i - 2; y <= i + 2; y++) for (let x = j - 2; x <= j + 2; x++)
        if (y >= 0 && x >= 0 && y < rows && x < cols && distance({ lat: a, lng: b }, { lat: A.south + y * dLat, lng: A.west + x * dLng }) < CLEAR) open.add(y * cols + x);
    });
    return (this.rateCache = open.size / (rows * cols) * 100);
  },
  // 위치 하나를 받아 안개를 걷고 새 구역을 확인
  visit(p) {
    const last = this.pos; this.pos = p;
    const gap = last ? distance(last, p) : 0, steps = gap < 200 ? Math.max(1, Math.ceil(gap / 40)) : 1;
    for (let i = 1; i <= steps; i++) {
      const q = steps === 1 ? p : { lat: last.lat + (p.lat - last.lat) * i / steps, lng: last.lng + (p.lng - last.lng) * i / steps };
      if (!this.points.some(([a, b]) => distance({ lat: a, lng: b }, q) < 35)) { this.points.push([+q.lat.toFixed(5), +q.lng.toFixed(5)]); this.born[this.points.length - 1] = performance.now(); this.rateCache = null; }
    }
    ZONES.forEach((z) => { if (!this.zones[z.id] && distance(z, p) < ZONE_RADIUS) { this.zones[z.id] = "open"; if (this.onZone) this.onZone(z); } });
    if (this.map && !this.view) this.map.setView([p.lat, p.lng], this.map.getZoom(), { animate: false });
    this.draw(); if (this.onMove) this.onMove();
  },
  // gps: "off" 꺼짐, "finding" 찾는 중, "ok" 정상, "weak" 정확도 낮음, "denied" 권한 거부, "lost" 신호 없음, "none" 쓸 수 없는 브라우저
  gps: "off", acc: 0, time: 0, odd: null, first: true, turn: 0, // acc: 오차(m), time: 마지막으로 제대로 받은 시각, turn: 멈춘 뒤에 온 위치를 버리는 번호
  say(gps, acc) {
    const hand = " 도착하면 아래 버튼을 눌러 직접 기록할 수 있어요.";
    this.gps = gps;
    this.status = {
      finding: "내 위치를 찾고 있어요.", weak: "위치 정확도가 낮아요(오차 약 " + (acc < 1000 ? Math.round(acc / 10) * 10 + "m" : Math.round(acc / 1000) + "km") + "). 하늘이 보이는 곳으로 나가면 좋아져요.",
      denied: "위치 권한이 꺼져 있어요. 브라우저 설정에서 위치를 허용한 뒤 다시 찾아주세요." + hand, lost: "위치 신호를 받지 못했어요. 잠시 뒤 다시 찾아주세요." + hand, none: "이 브라우저에서는 위치를 쓸 수 없어요." + hand
    }[gps] || "";
    if (this.onMove) this.onMove();
  },
  // 받은 위치 하나를 검사해서 씀. sure: 사용자가 버튼을 눌러 새로 확인한 위치
  accept(g, sure) {
    const { latitude: lat, longitude: lng, accuracy } = g.coords, p = { lat, lng }, now = Date.now();
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
    if (accuracy > 100) { if (sure || this.gps !== "ok" || now - this.time > 15000) this.say("weak", accuracy); return; } // 잠깐 흐려진 것은 무시
    // 새로 찾기 시작한 뒤 첫 위치는 그대로 쓰고, 갑자기 멀리 튄 위치는 한 번 더 같은 곳이 나와야 믿음 (KTX보다 빠른 이동)
    const gap = this.pos ? distance(this.pos, p) : 0;
    if (!sure && !this.first && gap > 500 && gap / Math.max(1, (now - this.time) / 1000) > 120 && !(this.odd && distance(this.odd, p) < 500)) { this.odd = p; return; }
    this.first = false; this.odd = null; this.acc = accuracy || 0; this.time = now; this.gps = "ok"; this.status = "";
    this.visit(p); this.save();
  },
  fail(e, sure) {
    if (e.code !== 1 && !sure && this.gps === "ok" && Date.now() - this.time < 60000) return; // 방금까지 잘 됐으면 잠깐 끊긴 것으로 봄
    this.say(e.code === 1 ? "denied" : "lost");
  },
  startGps() {
    this.stop();
    if (!navigator.geolocation) return this.say("none");
    const turn = this.turn; this.first = true; this.say("finding");
    this.watch = navigator.geolocation.watchPosition((g) => { if (turn === this.turn) this.accept(g); }, (e) => { if (turn === this.turn) this.fail(e); }, { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 });
  },
  // 도착 버튼을 눌렀을 때: 최근 위치가 없으면 새로 확인. 길어도 12초 뒤에는 끝남
  async refresh() {
    if (!navigator.geolocation || (this.gps === "ok" && !this.odd && Date.now() - this.time < 30000)) return;
    const turn = this.turn;
    const done = await new Promise((ok) => {
      setTimeout(() => ok(false), 12000);
      navigator.geolocation.getCurrentPosition((g) => { if (turn === this.turn) this.accept(g, true); ok(true); }, (e) => { if (turn === this.turn) this.fail(e, true); ok(true); }, { enableHighAccuracy: true, maximumAge: 0, timeout: 8000 });
    });
    if (!done && turn === this.turn) this.fail({ code: 3 }, true);
  },
  stop() { if (this.watch !== null) navigator.geolocation.clearWatch(this.watch); this.watch = null; this.turn++; this.odd = null; this.gps = "off"; this.status = ""; clearInterval(this.timer); this.walking = false; },
  // 시연 이동에 쓰는 시계. paused()가 true인 동안에는 그 자리에서 기다림
  paused: () => false,
  play(ms, step, done) {
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches; let spent = 0, last = performance.now();
    this.timer = setInterval(() => {
      const now = performance.now(), wait = this.paused(); if (!wait) spent += now - last; last = now;
      if (wait) return;
      const t = calm ? 1 : Math.min(1, spent / ms); step(t);
      if (t >= 1) { clearInterval(this.timer); this.walking = false; done(); }
    }, 40);
  },
  // 실제 보행 경로. 한 번 받은 길은 기억해 두고, 못 받으면 직선으로 대신함
  roads: {},
  path(from, to) {
    const id = [from.lat, from.lng, to.lat, to.lng].map((n) => n.toFixed(4)).join(",");
    if (!this.roads[id]) {
      let saved = null; try { saved = JSON.parse(localStorage.getItem("blind-trip-road-" + id)); } catch (e) {}
      this.roads[id] = saved ? Promise.resolve(saved) : this.askRoad(from, to).then((road) => {
        if (road.length > 2) { try { localStorage.setItem("blind-trip-road-" + id, JSON.stringify(road)); } catch (e) {} }
        else delete this.roads[id]; // 실패했으면 다음에 다시 시도
        return road;
      });
    }
    return this.roads[id];
  },
  // FOSSGIS OSRM 서버에 물어봄. 8초까지 기다림
  async askRoad(from, to) {
    const line = [from, { lat: to.lat, lng: to.lng }], stop = new AbortController(), late = setTimeout(() => stop.abort(), 8000);
    try {
      const at = (p) => p.lng.toFixed(5) + "," + p.lat.toFixed(5);
      const res = await fetch("https://routing.openstreetmap.de/routed-foot/route/v1/foot/" + at(from) + ";" + at(to) + "?overview=full&geometries=geojson", { signal: stop.signal });
      const road = (await res.json()).routes[0].geometry.coordinates.map(([lng, lat]) => ({ lat, lng }));
      const long = road.reduce((m, p, i) => m + (i ? distance(road[i - 1], p) : 0), 0);
      // 엉뚱하게 먼 길이나 다른 곳이 오면 쓰지 않음
      if (road.length < 2 || !(long < distance(from, to) * 4 + 500) || distance(road[0], from) > 400 || distance(road[road.length - 1], to) > 400) return line;
      return [from, ...road, line[1]];
    } catch (e) { console.warn("길을 받지 못해 직선으로 이동합니다.", e); return line; } finally { clearTimeout(late); }
  },
  // 시연 모드: 도시까지 약 3.5초 동안 이동. 걸은 것이 아니므로 개척률에는 넣지 않음
  ride(from, to, done) {
    if (this.walking) return;
    this.walking = true;
    this.play(3500, (t) => {
      this.pos = { lat: from.lat + (to.lat - from.lat) * t, lng: from.lng + (to.lng - from.lng) * t };
      this.extra.push([this.pos.lat, this.pos.lng]); this.draw();
    }, done);
  },
  // 시연 모드: 실제 길을 따라 약 5초 동안 걸어가는 것처럼 위치를 옮김
  async walkTo(to, done) {
    if (this.walking) return;
    this.walking = true; const turn = this.turn;
    const road = await this.path(this.pos || this.region.station, to), spots = [];
    if (!this.walking || turn !== this.turn) return; // 길을 받는 동안 여행을 그만둔 경우
    road.forEach((p, i) => {
      if (!i) return;
      const q = road[i - 1], n = Math.max(1, Math.ceil(distance(q, p) / 30));
      for (let k = 1; k <= n; k++) spots.push({ lat: q.lat + (p.lat - q.lat) * k / n, lng: q.lng + (p.lng - q.lng) * k / n });
    });
    let i = 0;
    this.play(5000, (t) => { const goal = Math.ceil(t * spots.length); while (i < goal) this.visit(spots[i++]); }, () => { this.save(); done(); });
  },
  // 북쪽을 0도로 한 방향(시계 방향). 화살표를 돌리는 데 씀
  bearing(to) { return (Math.atan2((to.lng - this.pos.lng) * Math.cos(to.lat * RAD), to.lat - this.pos.lat) / RAD + 360) % 360; },
  // 목적지 이름 대신 방향과 거리만 알려줌
  compass(to) {
    if (!this.pos) return "";
    // 시연 모드에서는 버튼을 누르기 전에 다음 길을 미리 받아둠
    const next = this.mode === "demo" && !this.walking ? to.lat + "," + to.lng + "," + this.pos.lat : "";
    if (next && next !== this.ready) { this.ready = next; this.path(this.pos, to); }
    const m = distance(this.pos, to), a = Math.atan2((to.lng - this.pos.lng) * Math.cos(to.lat * RAD), to.lat - this.pos.lat) / RAD;
    const dir = ["북", "북동", "동", "남동", "남", "남서", "서", "북서"][Math.round((a + 360) / 45) % 8];
    return dir + "쪽으로 " + (m < 1000 ? Math.round(m / 10) * 10 + "m" : (m / 1000).toFixed(1) + "km");
  },

  // 지도는 한 번만 만들고, 화면이 바뀔 때마다 slot으로 옮겨 붙임
  // view: "" 내 위치 중심, "nation" 전국, "area" 도시 전체(목적지 위치를 숨김), "stops" 장소가 다 보이게
  // clear: 걷지 않았지만 안개를 걷어 보여줄 곳
  // flags: 깃발을 꽂을 곳. count가 있으면 숫자도 씀
  mount(slot, stops, view, clear, flags) {
    this.extra = (clear || []).map((p) => [p.lat, p.lng]);
    if (typeof L === "undefined") { slot.appendChild(this.note()); return this.mapFail(true); } // 지도 프로그램을 못 받아도 여행은 계속
    if (!this.map) {
      this.el = document.createElement("div"); this.el.className = "world"; slot.appendChild(this.el);
      this.map = L.map(this.el, { zoomControl: false, attributionControl: true, minZoom: 5, zoomSnap: .25, maxZoom: 18 }).setView([START.lat, START.lng], 15);
      this.map.attributionControl.setPrefix(false);
      // 파일을 더블클릭해 열면(file://) 지도 서버가 거절하므로 간단한 배경만 사용
      if (location.protocol.startsWith("http")) this.layer = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> | <a href="https://routing.openstreetmap.de/about.html" target="_blank" rel="noopener">OSRM</a>', referrerPolicy: "strict-origin-when-cross-origin" })
        .on("loading", () => { this.good = 0; clearTimeout(this.late); this.late = setTimeout(() => { if (!this.good) this.mapFail(true); }, 12000); })
        .on("tileload", () => { this.good++; this.mapFail(false); if (!this.tiles) { this.tiles = true; this.draw(); } })
        .on("tileerror", () => { if (!this.good) this.mapFail(true); }).on("load", () => clearTimeout(this.late));
      if (this.layer) this.layer.addTo(this.map);
      this.el.appendChild(this.note());
      this.fog = document.createElement("canvas"); this.fog.className = "fog"; this.el.appendChild(this.fog);
      this.marks = L.layerGroup().addTo(this.map);
      this.map.on("move zoom viewreset resize", () => this.draw());
    } else slot.appendChild(this.el);
    this.map.invalidateSize({ animate: false });
    if (stops.length > this.found && !view) this.foundAt = performance.now(); this.found = stops.length;
    this.stops = stops; this.view = view; this.flags = flags || [];
    const A = areaOf(this.region), home = this.region.station;
    if (view === "nation") this.map.fitBounds(KOREA, { paddingTopLeft: [0, innerWidth < 900 ? 48 : 0], paddingBottomRight: [0, innerWidth < 900 ? 20 : 0], animate: false });
    else if (view === "area") this.map.fitBounds([[A.south, A.west], [A.north, A.east]], { animate: false });
    else if (view === "stops" && stops.length) this.map.fitBounds([[home.lat, home.lng], ...stops.map((p) => [p.lat, p.lng])], { paddingTopLeft: [40, 64], paddingBottomRight: [40, innerWidth < 900 ? 64 : 40], animate: false });
    else { const p = this.pos || stops[stops.length - 1] || home; this.map.setView([p.lat, p.lng], 15, { animate: false }); }
    this.draw();
  },
  // 지도를 못 불러왔을 때의 안내와 다시 시도 버튼. 지도와 함께 화면을 옮겨 다님
  good: 0,
  note() {
    if (!this.box) { this.box = document.createElement("div"); this.box.className = "maperr"; this.box.hidden = true; this.box.setAttribute("role", "status"); this.box.innerHTML = `<span>지도를 불러오지 못했어요. 여행은 계속할 수 있어요.</span><button class="link" data-do="mapRetry">다시 시도</button>`; }
    return this.box;
  },
  mapFail(on) { this.note().hidden = !on; },
  // ready: 지도 프로그램을 새로 받은 뒤 화면을 다시 그리는 함수
  retryMap(ready) {
    this.mapFail(false);
    if (this.layer) { this.layer.redraw(); return; }
    const code = document.createElement("script"); code.src = "leaflet.js?again=" + Date.now();
    code.onload = ready; code.onerror = () => { code.remove(); this.mapFail(true); }; document.head.append(code);
  },
  draw() {
    if (!this.map || !this.el.isConnected) return;
    const size = this.map.getSize(), k = Math.min(2, devicePixelRatio || 1), c = this.fog, x = c.getContext("2d");
    if (c.width !== size.x * k || c.height !== size.y * k) { c.width = size.x * k; c.height = size.y * k; }
    x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, size.x, size.y);
    // 새로 걷힌 곳은 0.7초 동안 번지듯 열림
    const now = performance.now(), calm = matchMedia("(prefers-reduced-motion: reduce)").matches; let moving = false;
    const ease = (from, ms) => { const t = calm || !from ? 1 : Math.min(1, (now - from) / ms); if (t < 1) moving = true; return 1 - (1 - t) ** 3; };
    // 다크모드는 검은 안개, 화이트모드는 베이지 안개. 전국 지도는 윤곽이 보이게 조금 옅게. 테마를 바꾸면 0.3초 동안 이어지듯 바뀜
    const light = document.documentElement.dataset.theme === "light", lit = light ? ease(this.themeAt, 300) : 1 - ease(this.themeAt, 300), mix = (a, b) => a + (b - a) * lit;
    x.fillStyle = "rgba(" + [[16, 232], [16, 229], [16, 218]].map(([a, b]) => Math.round(mix(a, b))) + "," + (this.view === "nation" ? mix(.7, .8) : mix(.86, .94)).toFixed(3) + ")"; x.fillRect(0, 0, size.x, size.y);
    x.globalCompositeOperation = "destination-out";
    const px = (lat, lng) => this.map.latLngToContainerPoint([lat, lng]);
    const mid = this.map.getCenter(), r = Math.abs(px(mid.lat + CLEAR / 111195, mid.lng).y - px(mid.lat, mid.lng).y) * 1.35 < 26 ? 26 : Math.abs(px(mid.lat + CLEAR / 111195, mid.lng).y - px(mid.lat, mid.lng).y) * 1.35; // 멀리서 봐도 길이 보이게
    const full = r;
    this.points.concat(this.extra || []).forEach(([a, b], i) => {
      const p = px(a, b); if (p.x < -full || p.y < -full || p.x > size.x + full || p.y > size.y + full) return;
      const r = full * (.25 + .75 * ease(this.born[i], 700));
      const g = x.createRadialGradient(p.x, p.y, r * .45, p.x, p.y, r); g.addColorStop(0, "rgba(0,0,0,1)"); g.addColorStop(1, "rgba(0,0,0,0)");
      x.fillStyle = g; x.beginPath(); x.arc(p.x, p.y, r, 0, 7); x.fill();
    });
    if (!this.tiles) { // 지도를 못 불러오면 200m 격자로 대신 표시
      x.globalCompositeOperation = "destination-over"; x.strokeStyle = "#fff"; x.lineWidth = 5; x.beginPath();
      const g = 200 / 111195, h = g / Math.cos(37.55 * RAD), b = this.map.getBounds();
      if (this.map.getZoom() > 12) {
        for (let v = Math.floor(b.getSouth() / g) * g; v < b.getNorth(); v += g) { const y = px(v, mid.lng).y; x.moveTo(0, y); x.lineTo(size.x, y); }
        for (let v = Math.floor(b.getWest() / h) * h; v < b.getEast(); v += h) { const q = px(mid.lat, v).x; x.moveTo(q, 0); x.lineTo(q, size.y); }
      }
      x.stroke(); x.fillStyle = "#CFE6D2"; x.fillRect(0, 0, size.x, size.y);
    }
    x.globalCompositeOperation = "source-over"; x.textAlign = "center"; x.textBaseline = "middle"; x.font = "600 14px Rubik, sans-serif";
    const dot = (p, radius, fill, line, edge) => { x.beginPath(); x.arc(p.x, p.y, radius, 0, 7); x.fillStyle = fill; x.fill(); if (line) { x.lineWidth = line; x.strokeStyle = edge || "#CFE66E"; x.stroke(); } };
    (this.stops || []).forEach((s, i, all) => {
      const p = px(s.lat, s.lng), fresh = !this.view && i === all.length - 1 && this.foundAt;
      if (fresh) { const t = ease(this.foundAt, 1100); if (t < 1) { x.beginPath(); x.arc(p.x, p.y, 14 + 54 * t, 0, 7); if (light) { x.lineWidth = 5; x.strokeStyle = "rgba(85,101,38," + (1 - t) * .6 + ")"; x.stroke(); } x.lineWidth = light ? 3 : 1.5; x.strokeStyle = "rgba(207,230,110," + (1 - t) + ")"; x.stroke(); } }
      dot(p, 14 * (fresh ? .4 + .6 * ease(this.foundAt, 500) : 1), "#101010", 1.5); x.fillStyle = "#CFE66E"; x.fillText(i + 1, p.x, p.y + 1);
    });
    (this.flags || []).forEach((f) => {
      const p = px(f.lat, f.lng), h = 30; x.lineJoin = "round"; x.lineCap = "round"; dot(p, 3.5, "#101010", 1.5);
      x.strokeStyle = light ? "#252820" : "#CFE66E"; x.lineWidth = 1.8; x.beginPath(); x.moveTo(p.x, p.y - 4); x.lineTo(p.x, p.y - h); x.stroke();
      x.fillStyle = "#CFE66E"; x.beginPath(); x.moveTo(p.x, p.y - h); x.lineTo(p.x + 25, p.y - h + 8.5); x.lineTo(p.x, p.y - h + 17); x.closePath(); if (light) x.stroke(); x.fill();
      if (f.count) { x.fillStyle = "#101010"; x.font = "600 11px Rubik, sans-serif"; x.fillText(f.count, p.x + 8, p.y - h + 9); }
    });
    const me = this.hideMe ? null : this.pos ? this.pos : this.extra && this.extra.length ? { lat: this.extra[0][0], lng: this.extra[0][1] } : null;
    if (me) { const p = px(me.lat, me.lng); const g = x.createRadialGradient(p.x, p.y, 4, p.x, p.y, 26); const glow = light ? "rgba(110,132,40," : "rgba(207,230,110,"; g.addColorStop(0, glow + ".42)"); g.addColorStop(1, glow + "0)"); dot(p, 26, g); dot(p, 7, "#CFE66E", 2.5, "#101010"); }
    if (moving && !this.frame) this.frame = requestAnimationFrame(() => { this.frame = 0; this.draw(); });
  }
};
