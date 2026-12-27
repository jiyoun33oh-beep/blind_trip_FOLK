// [팀원 4 전용] 추첨과 일정 변경. 화면 코드는 여기에 넣지 마세요.
const HOURS = { "반나절": 300, "당일": 840, "1박 2일": 2160 };
const BUDGETS = { "5만원": 50000, "10만원": 100000, "20만원": 200000, "30만원": 300000, "40만원": 400000, "50만원": 500000 }; // 교통비, 식비, 숙소비 포함
const MEAL = 12000, LOCAL = 6000; // 한 끼(2026년 11월 서울 비빔밥 12,077원, 칼국수 10,115원 참고), 하루 현지 교통비(버스 네 번 안팎)
const MEALS = { "반나절": 1, "당일": 2, "1박 2일": 4 }; // 여행 중 먹는 끼니 수
// 서울에서 가는 KTX 일반실 어른 편도 요금(원)과 시간(분). 2026년 7~12월 시간표에서 확인. 할인 전 금액
const KTX = { gangneung: [27600, 120], jeonju: [34400, 100], gyeongju: [49300, 130], busan: [59800, 160], yeosu: [46000, 185] };
// 여행 도시에서 가까운 역들의 편도 요금(원)과 시간(분). "출발역>도착역". 2026-12-27에 검색한 시간표와 요금표 기준, 할인 전
// 요금은 2026-09-01 코레일 운임표를 옮긴 사이트를 우선함. 익산>전주와 포항>경주는 무궁화호, 나머지는 KTX
// 확인 못 한 구간(대전·오송·광주송정>전주, 광주송정·진주>여수, 창원중앙>경주·부산, 진주>부산)은 거리로 어림
const RAIL = {
  "익산역>전주역": [2600, 18], "울산역>경주역": [7500, 11], "동대구역>경주역": [7500, 17], "포항역>경주역": [2600, 37], "부산역>경주역": [10100, 35],
  "순천역>여수엑스포역": [8400, 22], "울산역>부산역": [8400, 21], "동대구역>부산역": [11400, 47], "경주역>부산역": [10100, 35]
};
// 숙소 종류별 한 사람 1박 어림값. 호텔은 2026년 여름 강릉·경주·여수 평균가 참고, 나머지는 어림. 금·토요일 밤은 20% 더함
const INNS = { "게스트하우스": 35000, "비즈니스호텔": 80000, "호텔": 170000 };
// 도시마다 묵을 동네. 특정 숙소가 아니라 숙소가 모인 곳의 대략적인 위치
const INN_AT = {
  seoul: { name: "종로3가", lat: 37.5704, lng: 126.9921 }, gangneung: { name: "경포해변", lat: 37.8045, lng: 128.9080 }, jeonju: { name: "전주한옥마을", lat: 35.8150, lng: 127.1530 },
  gyeongju: { name: "황리단길", lat: 35.8370, lng: 129.2100 }, busan: { name: "서면", lat: 35.1577, lng: 129.0592 }, yeosu: { name: "이순신광장", lat: 34.7390, lng: 127.7360 }
};
const isNight = (c) => c.time === "1박 2일";
// 여행자가 지도에서 찾은 숙소(s.c.innAt)가 있으면 그 위치를, 없으면 숙소가 모인 동네를 씀
const innOf = (region) => { const mine = typeof s === "undefined" ? null : s.c.innAt; return mine && mine.region === region.id ? mine : INN_AT[region.id]; };
const innKind = (c) => (INNS[c.inn] ? c.inn : "게스트하우스");
const innCost = (c, kind) => Math.round(INNS[kind || innKind(c)] * ([5, 6].includes(new Date(c.date + "T12:00").getDay()) ? 1.2 : 1) / 1000) * 1000;
const DAY = 1440, MORNING = DAY + 570, BED = 22 * 60; // 둘째 날은 아침 9시 30분에 숙소에서 출발, 첫날은 밤 10시 전에 숙소 도착
const RAD = Math.PI / 180;
// 두 지점의 직선거리(m)
function distance(a, b) {
  const x = (b.lng - a.lng) * RAD * Math.cos((a.lat + b.lat) / 2 * RAD), y = (b.lat - a.lat) * RAD;
  return Math.sqrt(x * x + y * y) * 6371000;
}
// 이동 시간 어림값(분). 가까우면 걷고, 멀면 대중교통으로 계산. 실제 길찾기 결과가 아닙니다.
function moveTime(a, b) {
  const km = distance(a, b) / 1000 * 1.3;
  return Math.ceil(km <= 1.6 ? km * 14 : 16 + km * 4);
}

// 출발지에서 도시까지 시간(분)과 편도 요금(원). 직선거리로 어림한 값이며 실제 차편이 아닙니다.
function travel(from, region) {
  const km = distance(from, region.station) / 1000, near = RAIL[from.name + ">" + region.station.name];
  // 서울을 오가는 기차와 같은 방식: 1시간과 지하철비를 더하고 1,000원 단위로 올림
  if (near) return { min: near[1] + 60, fare: Math.ceil((near[0] + 1500) / 1000) * 1000 };
  if (km < 30) return { min: Math.ceil(10 + km * 3.5), fare: 1500 + Math.round(km / 10) * 500 };
  // 서울을 오가는 기차는 실제 요금을 씀. 역까지 가고 기다리는 1시간과 지하철비를 더하고, 도시가 들키지 않게 1,000원 단위로 올림
  const train = distance(from, START) < 60000 ? KTX[region.id] : region.id === "seoul" ? KTX[(REGIONS.find((r) => r.id !== "seoul" && distance(r.station, from) < 30000) || {}).id] : null;
  if (train) return { min: train[1] + 60, fare: Math.ceil((train[0] + 1500) / 1000) * 1000 };
  const viaSeoul = [from, region.station].some((p) => distance(p, START) < 60000); // 서울을 오가는 기차가 아니면 더 오래 걸린다고 봄
  return { min: Math.ceil((60 + km * .5) * (viaSeoul ? 1 : 1.4) / 10) * 10, fare: Math.max(5000, Math.round(km * .185) * 1000) };
}
// 장소 비용을 뺀 나머지 비용(원)과,
// 도시에 도착하는 시각, 그 도시를 떠나야 하는 시각, 현지에서 쓸 수 있는 돈
function costs(c, region) {
  const night = isNight(c), real = c.real || {}; // real: 여행자가 직접 확인해서 적은 금액. 있으면 어림값 대신 씀
  return { fare: travel(c.from, region).fare * 2, local: LOCAL * (night ? 2 : 1), meals: MEAL * MEALS[c.time], lodging: night ? innCost(c) : 0, ...real };
}
function limits(c, region) {
  const start = toMin(c.start), go = travel(c.from, region), night = isNight(c), x = costs(c, region);
  return { clock: start + go.min, end: night ? DAY + Math.min(20 * 60, 23 * 60 - go.min) : Math.min(start + HOURS[c.time], 23 * 60 + 30) - go.min, money: BUDGETS[c.budget] - x.fare - x.local - x.meals - x.lodging };
}
const regionOf = (route) => REGIONS.find((r) => r.id === (route[0] || {}).region) || REGIONS[0];
const toMin = (t) => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
const toTime = (n) => String(Math.floor(n / 60) % 24).padStart(2, "0") + ":" + String(n % 60).padStart(2, "0");
const pickOne = (list) => list[Math.floor(Math.random() * list.length)];
const stay = (p, c) => (c.pace === "부지런하게" ? Math.round(p.minutes * 0.7) : p.minutes);
const liked = (p, c) => p.tags.some((t) => c.tastes.includes(t));

// count곳을 순서대로 고르는 모든 방법 중, 예산·시간·영업시간에 맞는 것만 반환
function findRoutes(pool, count, from, clock, end, money, c, home) {
  if (isNight(c) && count === 1 && clock < DAY) { // 1박 2일의 마지막 한 곳은 숙소에서 자고 둘째 날에 감
    const inn = innOf(REGIONS.find((r) => r.station === home));
    if (clock + moveTime(from, inn) > BED) return [];
    from = inn; clock = MORNING;
  }
  const day = clock >= DAY ? 1 : 0, base = day * DAY;
  if (count === 0) return clock + moveTime(from, home) <= end ? [[]] : []; // 역으로 돌아올 시간까지 확인
  const out = [];
  for (const p of pool) {
    const arrive = clock + moveTime(from, p);
    const leave = arrive + stay(p, c);
    if (p.cost > money || arrive - base < p.open * 60 || leave - base > p.close * 60 || !opens(p, c, day)) continue;
    const rest = findRoutes(pool.filter((q) => q !== p), count - 1, p, leave, end, money - p.cost, c, home);
    for (const r of rest) out.push([p, ...r]);
  }
  return out;
}

// 여행 날짜에 여는 곳인지, 싫어하는 특징은 없는지
const opens = (p, c, day) => !p.closed.includes((new Date(c.date + "T12:00").getDay() + day) % 7);
const usable = (p, c) => (opens(p, c, 0) || (isNight(c) && opens(p, c, 1))) && !p.avoid.some((a) => c.avoid.includes(a));

// 도시 안에서 이동하는 시간 합계(분). 역에서 출발해 장소들(1박 2일이면 숙소도)을 거쳐 역으로 돌아옴
function tour(c, route) {
  const region = regionOf(route), home = region.station, stops = isNight(c) ? [...route.slice(0, 2), innOf(region), ...route.slice(2)] : route;
  return [...stops, home].reduce((sum, p, i) => sum + moveTime(stops[i - 1] || home, p), 0);
}
// 이동이 짧은 순서로 줄 세우기. done은 이미 다녀온 장소, routes는 그 뒤에 갈 장소 목록들
const byTour = (routes, c, done = []) => routes.map((r) => ({ r, min: tour(c, [...done, ...r]) })).sort((a, b) => a.min - b.min).map((x) => x.r);
// 여행 중에 장소를 바꿀 때: 이동이 가장 짧은 3개 중 하나. ai.js에서도 쓸 수 있음
const pickNear = (routes, c, done) => pickOne(byTour(routes, c, done).slice(0, 3));
// 같은 3곳이면 이동이 가장 짧은 순서 하나만 남기기. 갔던 길을 되돌아오는 순서를 없앰
function bestOrder(routes, c) {
  const best = new Map();
  routes.forEach((r) => { const key = r.map((p) => p.id).sort().join(), min = tour(c, r), old = best.get(key); if (!old || min < old.min) best.set(key, { r, min }); });
  return [...best.values()].map((x) => x.r);
}

// 조건 → 한 도시의 장소 3곳. 맞는 곳이 없으면 null
function drawPlaces(c) {
  // 1박 2일이면 출발지와 같은 도시는 빼기
  const cities = REGIONS.filter((region) => !isNight(c) || distance(c.from, region.station) > 30000).map((region) => {
    const t = limits(c, region), pool = PLACES.filter((p) => p.region === region.id && usable(p, c));
    return findRoutes(pool, 3, region.station, t.clock, t.end, t.money, c, region.station);
  }).filter((all) => all.length);
  if (!cities.length) return null;
  const all = bestOrder(pickOne(cities), c); // 도시마다 뽑힐 확률이 같음
  // 취향 2곳 + 의외 1곳을 먼저 찾고, 없으면 가능한 것 중에서 뽑기. 의외의 장소는 동선에 맞는 순서에 들어감
  const best = all.filter((r) => r.filter((p) => liked(p, c)).length === 2);
  const near = byTour(best.length ? best : all, c);
  return pickOne(near.slice(0, Math.max(5, Math.ceil(near.length / 2)))); // 이동이 짧은 절반에서 뽑기. 후보가 적으면 5개까지
}

// 하루 일정표(어림값). [{ day, at: 분, what }]. what: city 도시 도착, 0~2 장소 번호, inn 숙소 도착, morning 숙소 출발, home 집 도착
function schedule(c, route) {
  const region = regionOf(route), go = travel(c.from, region), out = []; let t = toMin(c.start) + go.min, here = region.station, day = 1;
  const add = (what, at) => out.push({ day, at: at % DAY, what });
  add("city", t);
  route.forEach((p, i) => {
    if (isNight(c) && i === 2) { const inn = innOf(region); add("inn", Math.max(15 * 60, t + moveTime(here, inn))); day = 2; here = inn; t = MORNING; add("morning", t); }
    t += moveTime(here, p); add(i, t); t += stay(p, c); here = p;
  });
  add("home", t + moveTime(here, region.station) + go.min);
  return out;
}

// 구간별 이동 시간과 도착 시각(어림값). 날씨 확인에 씀. 실제 길찾기 결과가 아닙니다.
// { door: 집→도시 편도(분), total: 도시 안 이동 합계(분), moves: [{ from, to, min, when }] }. when은 도착 시각 "2027-01-09T12:38"
// from과 to에는 이름과 좌표가 있음. 아직 비밀인 장소 이름은 화면에 보여주지 마세요.
function legs(c, route) {
  const region = regionOf(route), home = region.station, plan = schedule(c, route), spot = ({ name, lat, lng }) => ({ name, lat, lng });
  const stamp = (day, at) => new Date(Date.parse(c.date + "T00:00Z") + ((day - 1) * DAY + at) * 60000).toISOString().slice(0, 16);
  const stops = plan.filter((e) => typeof e.what === "number" || e.what === "inn").map((e) => ({ place: e.what === "inn" ? innOf(region) : route[e.what], when: stamp(e.day, e.at) }));
  const last = plan.filter((e) => typeof e.what === "number").pop(), end = route[route.length - 1];
  stops.push({ place: home, when: stamp(last.day, last.at + stay(end, c) + moveTime(end, home)) });
  const moves = stops.map((x, i) => { const from = i ? stops[i - 1].place : home; return { from: spot(from), to: spot(x.place), min: moveTime(from, x.place), when: x.when }; });
  return { door: travel(c.from, region).min, total: moves.reduce((sum, m) => sum + m.min, 0), moves };
}

// 하나만 풀었을 때 실제로 티켓이 나오는 조건만 제안
function suggestRelax(c) {
  const tries = [];
  if (isNight(c) && innKind(c) !== "게스트하우스") tries.push({ label: "숙소를 게스트하우스로", now: "지금은 " + innKind(c), change: { inn: "게스트하우스" } });
  Object.keys(BUDGETS).filter((b) => BUDGETS[b] > BUDGETS[c.budget] && drawPlaces({ ...c, budget: b })).slice(0, 2).forEach((b) => tries.push({ label: "예산을 " + b + "으로", now: "지금은 " + c.budget, change: { budget: b } }));
  if (c.time !== "당일") tries.push({ label: "당일치기로", now: "지금은 " + c.time, change: { time: "당일" } });
  if (c.pace !== "부지런하게") tries.push({ label: "조금 부지런하게", now: "머무는 시간을 줄여요", change: { pace: "부지런하게" } });
  c.avoid.forEach((a) => tries.push({ label: a + "도 괜찮아요", now: "지금은 제외", change: { avoid: c.avoid.filter((x) => x !== a) } }));
  if (c.start !== "09:00") tries.push({ label: "오전 9시에 출발", now: "지금은 " + c.start, change: { start: "09:00" } });
  return tries.filter((t) => drawPlaces({ ...c, ...t.change }));
}

// 직접 쓴 말 → 상황. 나중에 이 함수만 AI 호출로 바꾸면 됩니다.
function readSituation(text) {
  if (/발|다리|힘들|피곤|지쳐|지쳤/.test(text)) return "힘들어";
  if (/배고|배가 고|먹고/.test(text)) return "배고파";
  if (/비|눈 와|눈이|젖|추워|춥/.test(text)) return "비 와";
  return null;
}

// 상황에 맞게 남은 장소만 교체. { ok, route, message }
function changePlan(trip, situation) {
  const c = trip.conditions;
  const done = trip.route.slice(0, trip.at + 1);
  const left = trip.route.length - done.length;
  if (!left) return { ok: false, route: trip.route, message: "이미 마지막 장소예요." };
  const region = regionOf(trip.route), home = region.station, lim = limits(c, region);
  const clock = done.reduce((t, p, i) => t + moveTime(done[i - 1] || home, p) + stay(p, c), lim.clock);
  const money = lim.money - done.reduce((s, p) => s + p.cost, 0);
  const pool = PLACES.filter((p) => p.region === region.id && !done.includes(p) && usable(p, c));
  const fits = {
    "비 와": (r) => r.every((p) => p.indoor),
    "힘들어": (r) => r[0].rest && !r[0].avoid.includes("오래 걷기"),
    "배고파": (r) => r[0].tags.includes("먹거리")
  }[situation];
  const now = trip.route.slice(trip.at + 1);
  if (fits(now)) return { ok: true, route: trip.route, message: "다음 장소가 이미 잘 맞아요. 그대로 가도 괜찮아요." };
  const routes = findRoutes(pool, left, done[done.length - 1] || home, clock, lim.end, money, c, home).filter(fits);
  if (!routes.length) return { ok: false, route: trip.route, message: "남은 예산과 시간에 맞는 곳이 없어요. 일정은 그대로예요." };
  const said = { "비 와": "실내로 바꿨어요.", "힘들어": "쉴 수 있는 곳으로 바꿨어요.", "배고파": "먹을 수 있는 곳을 먼저 넣었어요." };
  return { ok: true, route: [...done, ...pickNear(routes, c, done)], message: said[situation] + " 어디인지는 아직 비밀이에요." };
}
