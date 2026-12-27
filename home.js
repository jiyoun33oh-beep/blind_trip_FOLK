// [팀원 2 전용] 첫 화면: 전국 지도, 탐색 현황, 깃발
// 다녀온 기록. 이 브라우저에만 저장하고, 시연 기록은 실제 기록과 따로 둡니다.
const Log = {
  key: (mode) => "blind-trip-flags-" + mode,
  all(mode) { try { return JSON.parse(localStorage.getItem(this.key(mode))) || {}; } catch (e) { return {}; } },
  add(mode, id, date, note) {
    const log = this.all(mode), old = log[id] || {}; log[id] = { date, note: note || (old.date === date ? "" : old.note) || "" };
    try { localStorage.setItem(this.key(mode), JSON.stringify(log)); } catch (e) {}
  },
  clear(mode) { Photo.clear(mode); Trail.clear(mode); try { localStorage.removeItem(this.key(mode)); } catch (e) {} }
};
// 시연은 시작할 때마다 안개를 새로 덮으므로, 첫 화면에 보여줄 "지금까지 걸은 길"은 따로 모아둠. 실제 여행의 길은 World에 계속 쌓여 있음
const Trail = {
  key: (mode) => "blind-trip-trail-" + mode, LIMIT: 8000,
  spot: ([a, b]) => a.toFixed(4) + "," + b.toFixed(4), // 약 10m 단위로 같은 점은 하나만
  all(mode) { try { return JSON.parse(localStorage.getItem(this.key(mode))) || []; } catch (e) { return []; } },
  add(mode, points) {
    if (mode !== "demo" || !points.length) return;
    const old = this.all(mode), seen = new Set(old.map(this.spot)), more = points.filter((p) => { const k = this.spot(p); if (seen.has(k)) return false; seen.add(k); return true; });
    if (more.length) try { localStorage.setItem(this.key(mode), JSON.stringify([...old, ...more].slice(-this.LIMIT))); } catch (e) {}
  },
  clear(mode) { try { localStorage.removeItem(this.key(mode)); } catch (e) {} },
  // 이 기능이 생기기 전에 다녀온 곳: 저장돼 있던 보행 경로 중 들른 장소로 끝나는 길을 되살림
  restore() {
    if (localStorage.getItem(this.key("demo"))) return;
    const log = Log.all("demo"), seen = PLACES.filter((p) => log[p.id]), ends = [...seen, ...REGIONS.map((r) => r.station), ...Object.values(INN_AT)], out = [];
    const at = (lat, lng, list) => list.some((p) => distance(p, { lat, lng }) < 30);
    Object.keys(localStorage).filter((k) => k.startsWith("blind-trip-road-")).forEach((k) => {
      const [a, b, c, d] = k.slice(16).split(",").map(Number); if (!at(c, d, seen) || !at(a, b, ends)) return;
      const road = JSON.parse(localStorage.getItem(k));
      road.forEach((p, i) => { if (!i) return; const q = road[i - 1], n = Math.max(1, Math.ceil(distance(q, p) / 40)); for (let j = 1; j <= n; j++) out.push([+(q.lat + (p.lat - q.lat) * j / n).toFixed(5), +(q.lng + (p.lng - q.lng) * j / n).toFixed(5)]); });
    });
    this.add("demo", out);
  }
};
try { Trail.restore(); } catch (e) {}
const saveWorld = World.save;
World.save = function () { saveWorld.call(this); Trail.add(this.mode, this.points); };
const Home = {
  city: "", // 자세히 보는 도시. 비어 있으면 전국
  sure: false,
  mode: "gps",
  places() { const log = Log.all(this.mode); return PLACES.filter((p) => log[p.id]).map((p) => ({ ...p, ...log[p.id] })); },

  screen() {
    const seen = this.places(), cities = REGIONS.filter((r) => seen.some((p) => p.region === r.id)), city = cities.find((r) => r.id === this.city);
    if (!city) this.city = "";
    const rate = Math.round(seen.length / PLACES.length * 100), demo = Object.keys(Log.all("demo")).length > 0, left = REGIONS.length - cities.length;
    const list = city ? seen.filter((p) => p.region === city.id) : [...seen].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6); // 전국에서는 최근 6곳
    const day = (d) => Number(d.slice(5, 7)) + "월 " + Number(d.slice(8)) + "일";
    return `<main class="screen home">
    <header><div class="top"><div class="logo"><b>BLIND</b> TRIP</div>${this.mode === "demo" ? "<strong>시연 기록</strong>" : ""}</div>
      <h1>${city ? city.name + "에 꽂은<br>깃발 " + seen.filter((p) => p.region === city.id).length + "개" : seen.length ? "전국에 꽂은<br>깃발 " + seen.length + "개" : "전국이 아직<br>안개 속이에요"}</h1></header>
    <section class="full"><div class="slot tall"></div></section>
    <section class="status"><dl><div><dt>만난 도시</dt><dd>${cities.length} / ${REGIONS.length}</dd></div><div><dt>찾은 장소</dt><dd>${seen.length} / ${PLACES.length}</dd></div><div><dt>탐색률</dt><dd>${rate}%</dd></div></dl>
      <div class="gauge" role="img" aria-label="탐색률 ${rate}퍼센트"><i style="width:${seen.length ? Math.max(3, rate) : 0}%"></i></div></section>
    ${cities.length ? `<div class="wrap"><button class="chip" aria-pressed="${!city}" data-do="homeCity" data-value="">전국</button>${cities.map((r) => `<button class="chip" aria-pressed="${city === r}" data-do="homeCity" data-value="${r.id}">${r.name}</button>`).join("")}</div>` : `<p>첫 여행을 마치면 지나온 도시에 깃발이 꽂혀요.</p>`}
    ${list.length ? `<section class="visits"><h2>${city ? city.name + "의 추억" : "나의 추억"}</h2>${list.map((p) => { const img = Photo.get(this.mode, p.id); return `<article><div><b>${esc(p.name)}</b><span>${city ? "" : REGIONS.find((r) => r.id === p.region).name + " "}${day(p.date)}</span></div>${p.note ? `<p>${esc(p.note)}</p>` : ""}${img ? `<img class="shot" style="margin-top:10px" src="${esc(img)}" alt="${esc(p.name)}에서 남긴 사진">` : ""}</article>`; }).join("")}</section>${!city && seen.length > list.length ? `<p>도시를 고르면 그곳의 추억을 모두 볼 수 있어요.</p>` : ""}` : ""}
    ${!city && cities.length && left ? `<p>아직 안개 속에 도시 ${left}곳이 남아 있어요.</p>` : ""}
    <footer><button class="main stick" data-do="go" data-value="plan">모르는 도시로 떠나기</button>
      ${demo || this.mode === "demo" ? `<button class="link center" data-do="homeMode">${this.mode === "demo" ? "내 실제 기록 보기" : "시연 기록 보기"}</button>` : ""}
      ${seen.length ? `<button class="link center" data-do="homeClear">${this.sure ? "한 번 더 누르면 깃발, 글, 사진, 걸은 길이 모두 사라져요" : (this.mode === "demo" ? "시연" : "내") + " 기록 지우기"}</button>` : ""}</footer></main>`;
  },
  // 전국에서는 도시마다 깃발 하나, 도시를 고르면 장소마다 깃발 하나
  mount(slot) {
    const seen = this.places(), city = REGIONS.find((r) => r.id === this.city);
    if (World.mode !== this.mode || World.pos) World.load(this.mode);
    World.hideMe = true; World.setRegion(city || REGIONS[0]);
    const flags = city ? seen.filter((p) => p.region === city.id).map((p) => ({ lat: p.lat, lng: p.lng }))
      : REGIONS.map((r) => ({ ...r.station, count: seen.filter((p) => p.region === r.id).length })).filter((f) => f.count);
    // 역이 아니라 들른 장소와 걸은 길의 안개를 걷음
    const near = (p) => !city || p.region === city.id, walked = Trail.all(this.mode).map(([lat, lng]) => ({ lat, lng }));
    World.mount(slot, [], city ? "area" : "nation", [...seen.filter(near).map((p) => ({ lat: p.lat, lng: p.lng })), ...walked], flags);
  },
  actions: {
    homeCity: (v) => { Home.city = v; Home.sure = false; render(); },
    homeMode: () => { Home.mode = Home.mode === "demo" ? "gps" : "demo"; Home.city = ""; Home.sure = false; render(); },
    homeClear: () => { if (Home.sure) { Log.clear(Home.mode); World.load(Home.mode); World.clear(); Home.city = ""; } Home.sure = !Home.sure; render(); }
  }
};
// 실제 기록이 없고 시연 기록만 있으면, 새로고침해도 시연 기록부터 보여줌
if (!Object.keys(Log.all("gps")).length && Object.keys(Log.all("demo")).length) Home.mode = "demo";
