// [팀원 1 전용] 화면과 버튼, 모두의 기능 연결
// 팀원 2, 3, 5의 기능은 이미 연결돼 있습니다. 각 파일의 ready가 true가 되면 켜집니다.
const KEY = "blind-trip-3";
const today = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
const fresh = () => ({
  screen: "home",
  c: { date: today(), start: "09:00", time: "당일", budget: "10만원", inn: "게스트하우스", from: stationOf(), avoid: [], pace: "느긋하게", tastes: ["자연", "먹거리"], meet: "혼자 할래요" },
  ids: [], city: 0, at: -1, notes: ["", "", ""], changed: [], started: false, mode: "gps" // city: 0 비밀, 1 도시 공개, 2 도시 도착
});
let s = fresh();
let ui = { open: false, sos: false, zone: "", wipe: false, photos: [null, null, null], info: "", finding: false, rain: false, thinking: false, message: "", mood: "", said: "", asked: "", moving: false, check: null, quit: false, menu: false, fold: false, stage: "" }; // 저장하지 않는 값
let contact = ""; // 비상 연락처는 개인정보라 저장하지 않음
try { const saved = JSON.parse(localStorage.getItem(KEY)); if (saved && saved.c && saved.c.from) s = saved; if (!s.started) s.c.from = stationOf(s.c.from.name); } catch (e) {}
s.c.inn = innKind(s.c); // 예전에 저장된 조건에는 숙소 종류가 없음
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} };

const esc = (t) => String(t).replace(/[&<>"']/g, (x) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[x]));
const route = () => s.ids.map((id) => PLACES.find((p) => p.id === id));
const region = () => regionOf(route());
const span = (n) => (n >= 60 ? Math.floor(n / 60) + "시간" + (n % 60 ? " " + (n % 60) + "분" : "") : n + "분");
const won = (n) => n.toLocaleString() + "원";
const backBy = () => (isNight(s.c) ? "다음 날 " + toTime(Math.round(schedule(s.c, route()).pop().at / 10) * 10) + "쯤" : toTime(Math.min(toMin(s.c.start) + HOURS[s.c.time], 23 * 60 + 30)) + " 전");
const day = () => { const [, m, d] = s.c.date.split("-"); return Number(m) + "월 " + Number(d) + "일"; };
const kind = (p) => (liked(p, s.c) ? "취향에 맞춘 곳" : "의외의 곳");
// 아이콘. 모두 24칸 격자에 같은 굵기의 선으로 그림
const ICONS = {
  plus: "M12 5v14M5 12h14", minus: "M5 12h14", target: "M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM12 2v5M12 17v5M2 12h5M17 12h5", track: "M12 3l7 17-7-3.5L5 20z", more: "M5 12h.01M12 12h.01M19 12h.01", pause: "M9 5v14M15 5v14", stop: "M6 6h12v12H6z", down: "M6 9l6 6 6-6",
  back: "M15 5l-7 7 7 7", next: "M5 12h14M13 6l6 6-6 6", check: "M5 12.5l4.5 4.5L19 7.5", close: "M6 6l12 12M18 6L6 18",
  calendar: "M4 6h16v14H4zM4 10.5h16M8 3v4M16 3v4", clock: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3.5 2",
  pin: "M12 21s-7-6-7-11.5a7 7 0 0 1 14 0C19 15 12 21 12 21zM12 7.2a2.3 2.3 0 1 0 0 4.6 2.3 2.3 0 0 0 0-4.6z",
  wallet: "M4 7h16v13H4zM4 7l11-3.5V7M16 13.5h4", block: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM5.7 5.7l12.6 12.6",
  leaf: "M5 19C4 9 10 5 20 5c0 10-5 14.5-11.5 14.5-1.5 0-3-.5-3.5-1M4 21c1.5-5 5-8.5 10-10.5", bowl: "M3 11h18a9 9 0 0 1-6 8.2V21H9v-1.8A9 9 0 0 1 3 11zM9 7.5C9 6 10.5 6 10.5 4M14 7.5C14 6 15.5 6 15.5 4",
  book: "M12 6C10 4.5 7 4 4 4v14c3 0 6 .5 8 2 2-1.5 5-2 8-2V4c-3 0-6 .5-8 2zM12 6v14", alley: "M4 20v-9l4-4 4 4v9M12 13l4-3.5 4 3.5v7M2 20h20M8 20v-4.5",
  hand: "M14.5 4.5l5 5L9 20H4v-5zM12 7l5 5", camera: "M4 8h4l1.5-3h5L16 8h4v11H4zM12 10a3.3 3.3 0 1 0 0 6.6 3.3 3.3 0 0 0 0-6.6z",
  walk: "M13.5 3.2a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6zM9 21l2.5-6-2-3.5L10.5 8l3.5 2.5 3 1M10.5 8L7 10v3M11.5 15l3 2 1 4", mountain: "M2.5 19.5L9 8l4 7 2.2-3.5 6.3 8z",
  people: "M9 5a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM3 20c0-4 2.5-6 6-6s6 2 6 6M16 5.5a3 3 0 0 1 0 5.2M18 14.5c2 .8 3 2.8 3 5.5", person: "M12 4a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zM5 20c0-4 3-6 7-6s7 2 7 6",
  sun: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6L19 19M19 5l-1.4 1.4M6.4 17.6L5 19", home: "M4 11l8-7 8 7v9H4zM10 20v-5h4v5",
  chat: "M4 5h16v11H10l-5 4v-4H4z", cup: "M5 9h12v6a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5zM17 10.5h1.5a2.3 2.3 0 0 1 0 4.6H17M9 3v3M13 3v3", bolt: "M13 3L5 14h6l-1 7 8-11h-6z",
  rain: "M7 15a4 4 0 0 1 .5-8A5.5 5.5 0 0 1 18 8.5a3.3 3.3 0 0 1-.5 6.5zM8 18l-1 3M13 18l-1 3M18 18l-1 3", tired: "M4 8h14v9H4zM21 11v3M7 11v3", lock: "M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3",
  eye: "M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z", share: "M12 15V4M8 7.5L12 4l4 3.5M5 12v8h14v-8", save: "M12 4v11M8 11.5l4 3.5 4-3.5M5 19.5h14",
  bag: "M5 8h14l-1 12H6zM9 8V7a3 3 0 0 1 6 0v1", train: "M6 4h12v12H6zM6 11h12M9 16l-2.5 4M15 16l2.5 4", ticket: "M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4zM14 7v10",
  alert: "M12 4L2.5 20h19zM12 10v4.5M12 17.2v.1", send: "M4 12l16-8-5 16-3.5-6.5z", play: "M8 5l11 7-11 7z", flag: "M6 21V4h12l-2.5 4L18 12H6", needle: "M12 3l6.5 17-6.5-4-6.5 4z", redo: "M19 12a7 7 0 1 1-2-5l2 2M19 4v5h-5", spark: "M12 3l2 7 7 2-7 2-2 7-2-7-7-2 7-2z"
};
const icon = (name) => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[name]}"/></svg>`;
// 선택지마다 붙는 아이콘과 짧은 설명
const LOOK = {
  "오래 걷기": "walk", "높은 곳": "mountain", "사람 많은 곳": "people", "야외": "sun", "느긋하게": "cup", "부지런하게": "bolt", "자연": "leaf", "먹거리": "bowl",
  "책과 전시": "book", "오래된 골목": "alley", "손으로 체험": "hand", "사진": "camera", "혼자 할래요": "person", "가벼운 대화 좋아요": "chat", "비 와": "rain", "힘들어": "tired", "배고파": "bowl"
};
const chips = (key, list, cls, sub) => `<div class="picks ${cls}">` + list.map((x) => {
  const v = s.c[key]; const on = Array.isArray(v) ? v.includes(x) : v === x;
  return `<button class="pick" aria-pressed="${on}" data-do="choose" data-key="${key}" data-value="${x}">${LOOK[x] ? icon(LOOK[x]) : ""}<span>${x}${sub ? `<small>${sub(x)}</small>` : ""}</span></button>`;
}).join("") + "</div>";
const card = (name, title, body, note) => `<section class="card"><h2>${icon(name)}${title}${note ? `<em>${note}</em>` : ""}</h2>${body}</section>`;
const steps = (n) => `<div class="steps" role="img" aria-label="2단계 중 ${n}단계"><i class="on"></i><i class="${n > 1 ? "on" : ""}"></i><b>${n}<span>/2</span></b></div>`;
const logo = `<div class="logo">모르<b>GO<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 9.5l7-7M4 2.5h5.5V8"/></svg></b></div>`;
const SLOGAN = "모르고 떠나, 우연을 만나다.";
const fact = (name, title, value, cls = "") => `<div class="${cls}"><dt>${icon(name)}${title}</dt><dd>${value}</dd></div>`;

const RESUME = `<button class="main" data-do="pause">${icon("play")}여행 이어하기</button>`;
// 여행 중단 확인. 티켓과 여행 화면이 함께 씀
const QUIT = `<div class="veil"><section role="dialog" aria-modal="true" aria-label="여행 중단 확인"><h1 class="small">여행을 여기서 그만둘까요?</h1>
      <p>지금까지 방문한 곳과 걸은 길, 해낸 미션은 내 지도에 남아요. 남은 장소는 비밀로 남고, 이 티켓은 다시 이어갈 수 없어요.</p>
      <button class="main" data-do="quitClose">계속 여행하기</button><button class="chip warn" data-do="quit">여행 중단하기</button></section></div>`;
const screens = {
  // 첫 화면 (팀원 2의 home.js). 로고, 슬로건, 시작 버튼 문구만 새 이름에 맞춰 바꿔 끼움. home.js가 바뀌어 자리를 못 찾으면 원래 화면을 그대로 둠
  home: () => Home.screen().replace(/<div class="logo">.*?<\/div>/, logo).replace("<h1>", `<p class="slogan">${SLOGAN}</p><h1>`).replace("모르는 도시로 떠나기</button>", "모르GO 떠나기</button>"),
  plan: () => `<main class="screen plan">
    <section class="stage cover">${coverArt()}<div class="cover-text">${logo}<div><h1>어디로 갈지는<br>묻지 않을게요</h1><p>계획하는 여행 말고, 발견하는 여행</p></div></div></section>
    <div class="panel">
      <div class="bar"><button class="link" data-do="go" data-value="home">${icon("back")}내 지도로 돌아가기</button>${steps(1)}</div>
      ${card("calendar", "언제 떠날까요?", `<div class="two"><label>떠나는 날<input type="date" data-c="date" value="${s.c.date}"></label><label>출발 시각<input type="time" data-c="start" value="${s.c.start}"></label></div>`)}
      ${card("pin", "어디서 출발하나요?", `<div class="two"><button class="pick" aria-pressed="${s.c.from.name === "현위치"}" data-do="locate"><span>${ui.finding ? "찾는 중" : "현위치"}</span></button>
        <select aria-label="출발할 역 고르기" id="from"><option value="">역 고르기</option>${stationList(s.c.from.name)}</select></div>
        <small aria-live="polite">${esc(ui.info || "현위치는 거리 계산에만 쓰고, 저장하는 이미지나 링크에는 넣지 않아요.")}</small>`)}
      ${card("clock", "쓸 수 있는 시간", chips("time", Object.keys(HOURS), "three", (x) => (x === "1박 2일" ? "하룻밤 묵기" : "최대 " + span(HOURS[x]))))}
      ${isNight(s.c) ? card("home", "어디서 묵을까요?", chips("inn", Object.keys(INNS), "three", (x) => "약 " + innCost(s.c, x) / 10000 + "만원") + `<small>숙소 종류를 정하면 여기에 맞춰 움직여요. 첫날 두 곳을 들르고 숙소에서 쉰 뒤, 둘째 날 한 곳을 보고 돌아와요. 동네는 도시와 함께 비밀이에요.</small>`, "혼자 1박") : ""}
      ${card("wallet", "한 사람 예산", chips("budget", Object.keys(BUDGETS), "three"), "교통, 식사, 숙소 모두 포함")}
      ${card("block", "이것만은 빼주세요", chips("avoid", ["오래 걷기", "높은 곳", "사람 많은 곳", "야외"], "two cross"), "고르지 않아도 돼요")}
      <div class="dock"><button class="main" data-do="go" data-value="taste">다음${icon("next")}</button></div>
    </div></main>`,

  taste: () => `<main class="screen taste">
    <section class="stage cover wide-only">${coverArt()}<div class="cover-text">${logo}<div><h1>취향 둘에<br>의외 하나</h1><p>좋아할 곳 사이에 뜻밖의 한 곳을 숨겨둘게요.</p></div></div></section>
    <div class="panel">
      <div class="bar"><button class="link" data-do="go" data-value="plan">${icon("back")}이전</button>${steps(2)}</div>
      <header><h1>어떤 우연이 좋아요?</h1><p>고른 취향을 바탕으로 세 곳을 몰래 정해요.</p></header>
      ${card("spark", "끌리는 것", chips("tastes", ["자연", "먹거리", "책과 전시", "오래된 골목", "손으로 체험", "사진"], "two"), "여러 개 가능")}
      ${card("walk", "여행 속도", chips("pace", ["느긋하게", "부지런하게"], "two"))}
      ${card("people", "낯선 사람과의 만남", chips("meet", ["혼자 할래요", "가벼운 대화 좋아요"], "two"))}
      ${card("alert", "긴급할 때 연락할 사람", `<input type="tel" id="contact" aria-label="긴급할 때 연락할 번호" placeholder="연락처 입력" autocomplete="off" value="${esc(contact)}">
        <small>긴급 버튼을 누르면 이 번호로 보낼 위치 문자를 써드려요. 번호는 저장하지 않아요.</small>`, "선택")}
      <div class="dock"><button class="main" data-do="draw">${icon("ticket")}블라인드 티켓 뽑기</button></div>
    </div></main>`,

  relax: () => { const list = suggestRelax(s.c); return `<main class="screen relax">
    <section class="stage cover wide-only">${coverArt()}<div class="cover-text">${logo}<div><h1>조금만 풀면<br>길이 열려요</h1></div></div></section>
    <div class="panel">
      <div class="bar"><button class="link" data-do="go" data-value="taste">${icon("back")}이전</button></div>
      <header><h1>조건에 맞는<br>도시가 없어요</h1><p>${list.length ? "하나만 풀어주면 바로 티켓을 뽑을게요." : "조건을 두 가지 이상 바꿔야 해요."}</p></header>
      <section class="options">${list.slice(0, 4).map((r) => `<button class="option" data-do="relax" data-value="${esc(JSON.stringify(r.change))}"><span><b>${r.label}</b><small>${r.now}</small></span>${icon("next")}</button>`).join("")}</section>
      <div class="dock"><button class="${list.length ? "chip" : "main"}" data-do="go" data-value="plan">${icon("redo")}조건 처음부터 고르기</button></div>
    </div></main>`; },

  ticket: () => { const r = route(), city = region(), go = travel(s.c.from, city), known = ui.open || s.city; return `<main class="screen pass">
    <section class="stage"><div class="slot tall"></div>
      <div class="over"><button class="link pill" data-do="${s.started ? "go" : "again"}" data-value="trip">${icon("back")}${s.started ? "여행으로 돌아가기" : "조건 다시 고르기"}</button></div></section>
    <div class="panel">
      <article class="ticket">
        <header>${logo}<span>${known ? "목적지 공개" : "목적지 비공개"}${icon(known ? "eye" : "lock")}</span></header>
        <h1>${known ? city.name + "행" : "어디로 가는지는"}<br>${known ? "티켓이에요" : "비밀이에요"}</h1>
        <div class="leg"><div><small>출발</small><b>${esc(s.c.from.name)}</b></div><i>${icon("train")}</i><div><small>도착</small>${known ? `<b>${city.station.name}</b>` : `<b class="redact" aria-label="아직 비밀">???</b>`}</div></div>
        <div class="tear"></div>
        <dl>${fact("calendar", "떠나는 날", day())}${fact("clock", "출발", s.c.start)}${fact("home", "돌아오기", backBy())}${fact("wallet", "예산", s.c.budget + " 이내")}
          ${fact("train", "도시까지, 어림값", `약 ${span(go.min)}, 편도 약 ${won(go.fare)}`, "wide fare")}${fact("bag", "챙길 것", (r.some((p) => !p.indoor) ? "겉옷, 교통카드" : "교통카드") + (s.c.time === "1박 2일" ? ", 숙소 예약" : ""), "wide")}</dl>
        <div class="tear"></div>
        ${ui.open ? `<ol class="names">${r.map((p) => `<li>${esc(p.name)}</li>`).join("")}</ol>`
        : `<div class="sealed"><div aria-hidden="true">${r.map(() => `<i>${icon("lock")}</i>`).join("")}</div><p>취향에 맞춘 ${r.filter((p) => liked(p, s.c)).length}곳, 의외의 ${r.filter((p) => !liked(p, s.c)).length}곳이 ${s.city ? city.name : "어느 도시"}에 숨어 있어요.</p></div>`}
      </article>
      ${Prep.budget(s.c, r)}
      <div class="dock">${s.started ? `<button class="main" data-do="go" data-value="trip">여행 계속하기${icon("next")}</button>` : `<button class="main" data-do="depart" data-value="gps">안개 속으로 출발${icon("next")}</button>`}</div>
      ${s.started ? "" : `<button class="chip demo" data-do="depart" data-value="demo">${icon("play")}<span>걷지 않고 시연해보기<small>실제 위치 대신 가상으로 움직여요</small></span></button>`}
      <div class="links">${Together.ready && !s.started ? `<button class="link" data-do="invite">${icon("share")}${esc(ui.info || "친구와 같은 여행 하기")}</button>` : ""}
      <button class="link" data-do="open">${icon(ui.open ? "lock" : "eye")}${ui.open ? "다시 가리기" : "불안하면 지금 전부 공개"}</button>
      ${s.started && s.mode === "gps" && s.at < 2 ? `<button class="link" data-do="toDemo">${icon("play")}걷지 않고 시연으로 보기</button>` : ""}
      ${s.started ? `<button class="link" data-do="quit">${icon("close")}이 여행 그만두기</button>` : ""}</div>
    </div>${ui.quit ? QUIT : ""}</main>`; },

  trip: () => { const r = route(), p = r[s.at], next = r[s.at + 1], demo = s.mode === "demo", city = region(), go = travel(s.c.from, city), rise = ui.moving ? " rise" : ""; return `<main class="screen trip">
    <section class="stage hero"><div class="slot${s.city < 2 ? " wide-map" : ""}"></div>
      <div class="over top"><strong>${logo}${p ? "3곳 중 " + (s.at + 1) + "번째" : s.city === 2 ? "첫 장소로 가는 중" : s.city ? city.name + "행" : "모르는 도시로"}</strong><span><button class="link pill" data-do="go" data-value="ticket">${icon("ticket")}내 티켓</button><button class="sos" data-do="sos">${icon("alert")}긴급</button></span></div>
      <div class="hud"><div><small>방문한 곳</small><b>${s.at + 1}<span>/3</span></b><em aria-hidden="true">${r.map((_, i) => `<i class="${i <= s.at ? "on" : i === s.at + 1 && s.city === 2 ? "now" : ""}"></i>`).join("")}</em></div>
        ${s.city === 2 ? `<div><small>${city.name} 개척률</small><b class="rate" id="rate"></b></div>` : ""}</div></section>
    <div class="panel">
    ${demo || s.at >= 2 ? "" : `<div class="gps" id="gps" role="status" hidden><span></span><button class="link" data-do="gpsRetry">다시 찾기</button></div>`}
    ${s.slept && s.at === 1 ? `<section class="place${rise}"><small>둘째 날</small><h1>좋은 아침이에요</h1><p class="big">${esc(s.c.innName || innOf(city).name + " 숙소")}에서 마지막 장소로 떠나요.</p></section>` : p ? `<section class="place${rise}"><small>${kind(p)}</small><h1>${esc(p.name)}</h1>
      <div class="mission"><h2>${icon("flag")}도전</h2><p class="big">${esc(s.c.meet === "혼자 할래요" ? p.mission : p.talk)}</p>
        <label class="note">발견한 것<span id="count">${s.notes[s.at].length}/60</span><input id="note" aria-label="발견한 것 한 줄 기록" maxlength="60" placeholder="한 줄로 남겨보세요" value="${esc(s.notes[s.at])}"></label>
        ${ui.photos[s.at] ? `<img class="shot" src="${esc(ui.photos[s.at])}" alt="내가 남긴 도전 사진">` : ""}
        ${Photo.ready ? `<button class="chip" data-do="photo">${icon("camera")}${ui.photos[s.at] ? "사진 다시 찍기" : "도전 사진 남기기"}</button>` : ""}</div></section>` : ""}
    ${s.city < 2 ? `<section class="place${rise}"><small>${s.city ? "오늘의 도시" : "오늘의 도시는 비밀"}</small><h1>${s.city ? city.name : "어디일까요?"}</h1><p class="big">${esc(city.hint)}</p></section>
    <section class="next"><h2>${s.city ? city.station.name + "까지" : "거기까지"}</h2><p class="far">약 ${span(go.min)}<span>편도 약 ${won(go.fare)}</span></p><p>어림한 값이에요. ${s.city ? "실제 차편과 요금은 예매할 때 확인하세요." : "표를 사기 직전에 열어보세요."}</p></section>
    ${s.city ? Prep.checks(s.c, r, s.prep || []) : ""}
    <div class="dock">${s.paused ? RESUME : `<button class="main stick" data-do="${!s.city ? "openCity" : demo ? "ride" : "inCity"}">${!s.city ? icon("eye") + "도시 열어보기" : demo ? icon("train") + "시연: " + city.station.name + "으로 이동" : icon("pin") + city.station.name + "에 도착했어요"}</button>`}</div>`
    : needInn() ? `<section class="next${rise}"><h2>첫째 날의 마지막</h2><p class="clue">${esc(s.c.innName || innOf(city).name + " 근처 숙소")}에서 하룻밤</p>
      <div class="way"><i id="needle">${icon("needle")}</i><b id="compass"></b></div>${Guide.box(innOf(city))}
      <div class="tags"><span>${icon("home")}${innKind(s.c)}</span><span>${icon("wallet")}${s.c.real && s.c.real.lodging !== undefined ? "" : "약 "}${won(costs(s.c, city).lodging)}</span></div><p>${s.c.innAt ? "지도에서 찾은 숙소 위치로 안내해요." : s.c.innName ? "화살표는 " + innOf(city).name + " 쪽을 가리켜요. 자세한 길은 숙소 주소로 확인하세요." : "숙소가 모인 동네를 알려드려요."} 내일은 여기에서 출발해요.</p></section>
    <div class="dock">${s.paused ? RESUME : `<button class="main stick" data-do="${demo ? "walk" : "sleep"}">${icon(demo ? "walk" : "home")}${demo ? "시연: 숙소까지 이동" : "숙소에 도착했어요"}</button>`}</div>`
    : next ? `<section class="next${rise}"><h2>안개 너머 ${p ? "다음" : "첫"} 장소</h2><p class="clue">${esc(next.hint)}</p>
      <div class="way"><i id="needle">${icon("needle")}</i><b id="compass"></b></div>${Guide.box(next)}
      <div class="tags"><span>${icon(next.indoor ? "home" : "sun")}${next.indoor ? "실내" : "야외"}</span><span>${icon("wallet")}${next.cost ? next.cost.toLocaleString() + "원 안팎" : "무료"}</span></div></section>
    <section class="talk"><h2>${icon("chat")}상황이 바뀌었나요?</h2>
      ${ui.asked ? `<div class="bubble mine">${esc(ui.asked)}</div>` : ""}
      <p class="bubble" aria-live="polite">${ui.thinking ? `<i class="dots" aria-hidden="true"></i>` : ""}${esc(ui.thinking ? "무슨 뜻인지 생각하고 있어요." : ui.message || (ui.rain ? "지금 비가 와요. 다음 장소가 야외인데, 실내로 바꿀까요? 아래 '비 와'를 눌러주세요." : "상황이 바뀌면 가린 채로 바꿔드려요."))}</p>
      <div class="replies">${["비 와", "힘들어", "배고파"].map((m) => `<button class="chip" aria-pressed="${ui.mood === m}" data-do="mood" data-value="${m}">${icon(LOOK[m])}${m}</button>`).join("")}</div>
      <form id="say"><input id="said" aria-label="지금 상황 직접 말하기" placeholder="예: 발 아프고 추워" value="${esc(ui.said)}"><button class="send" aria-label="보내기">${icon("send")}</button></form>
      ${Weather.ready ? `<small class="credit">${demo ? "시연 모드의 비는 가상이에요. 실제 여행의 날씨 출처: " : "날씨 출처: "}<a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a></small>` : ""}</section>
    <div class="dock">${s.paused ? RESUME : `<button class="main stick" data-do="${demo ? "walk" : "arrive"}"${demo && ui.thinking ? " disabled" : ""}>${icon(demo ? "walk" : "pin")}${demo ? "시연: 다음 장소까지 걷기" : "도착했어요"}</button>`}</div>`
    : `<section class="done${rise}">${icon("spark")}<h2>안개 너머를 모두 만났어요</h2><p>오늘 연 세 곳을 한 장의 일기로 모아뒀어요.</p></section><div class="dock"><button class="main" data-do="go" data-value="record">오늘의 발견 보기${icon("next")}</button></div>`}
    </div>
    ${ui.sos ? `<div class="veil"><section role="dialog" aria-modal="true" aria-label="긴급 도움"><h1 class="small">도움이 필요한가요?</h1>
      <p>위급하면 먼저 112나 119에 전화하세요. ${demo ? "시연 모드의 위치는 가짜라 문자를 만들지 않아요." : smsLink() ? "문자 앱이 열리면 직접 보내기를 눌러주세요." + (Date.now() - World.time > 120000 ? " 위치는 " + Math.round((Date.now() - World.time) / 60000) + "분 전에 확인한 곳이에요." : "") : "아직 내 위치를 찾지 못했어요."}</p>
      ${smsLink() ? `<a class="main red" href="${esc(smsLink())}">${icon("send")}내 위치 문자 쓰기</a>` : ""}<button class="chip" data-do="sosOpen">${icon("eye")}목적지 전부 확인하기</button>
      <button class="link center" data-do="sosClose">괜찮아요, 계속할게요</button></section></div>`
    : ui.quit ? QUIT
    : ui.check ? `<div class="veil"><section role="dialog" aria-modal="true" aria-label="도착 확인"><h1 class="small">${esc(ui.check.title)}</h1><p>${esc(ui.check.text)}</p>
      <button class="main" data-do="checkClose">${ui.check.hand ? "아직이에요" : "계속 찾아가기"}</button>${ui.check.hand ? `<button class="chip" data-do="manual">${icon("check")}네, 도착했어요</button>` : ""}${s.mode === "gps" ? `<button class="chip" data-do="toDemo">${icon("play")}걷지 않고 시연으로 보기</button>` : ""}</section></div>` : ""}</main>`; },

  record: () => { const city = region(), opened = ZONES.filter((z) => z.region === city.id && World.zones[z.id]); return `<main class="screen clear">
    <section class="stage"><div class="slot"></div><div class="over">${logo}</div></section>
    <div class="panel">
      <header><p class="date">${day()}의 여행</p><h1>모르는 채로<br>${city.obj} 열었어요</h1></header>
      <section class="stats"><div><b>${s.at + 1}<span>곳</span></b><small>방문한 장소</small></div><div><b class="rate" id="rate"></b><small>${city.name} 개척률</small></div><div><b>${opened.filter((z) => World.zones[z.id] === "done").length}<span>개</span></b><small>해낸 구역 미션</small></div></section>
      <p class="zones">새로 연 구역 ${opened.length}곳: ${opened.map((z) => z.name + (World.zones[z.id] === "done" ? "(미션 성공)" : "")).join(", ") || "아직 없음"}${s.mode === "gps" ? `<small>개척률과 구역은 이 도시에서 지금까지 쌓인 기록이에요.</small>` : ""}</p>
      <section class="notes">${route().map((p, i) => `<article><i>${i + 1}</i><div><h2>${esc(p.name)}</h2>${s.changed.includes(p.id) ? "<em>상황이 바뀌어 만난 곳</em>" : ""}${liked(p, s.c) ? "" : "<em>의외의 곳</em>"}${ui.photos[i] ? `<img class="shot" src="${esc(ui.photos[i])}" alt="${esc(p.name)}에서 남긴 사진">` : ""}<p class="${s.notes[i] ? "big" : "quiet"}">${esc(s.notes[i] || "말없이 지나온 곳")}</p></div></article>`).join("")}</section>
      ${Share.ready ? `<div class="dock"><button class="main" data-do="share">${icon("save")}${esc(ui.info || "이미지로 저장하기")}</button></div>` : ""}
      <button class="${Share.ready ? "chip" : "main"}" data-do="reset">${icon("flag")}내 지도에서 깃발 보기</button>
      <button class="link center" data-do="wipe">${ui.wipe ? "한 번 더 누르면 이동 기록과 깃발이 사라져요" : "내 이동 기록 지우기"}</button>
    </div></main>`; }
};

let shown = ""; // 마지막에 그린 화면. 화면이 바뀔 때만 등장 효과를 줌
function render() {
  if (["ticket", "trip", "record"].includes(s.screen) && (s.ids.length !== 3 || route().some((p) => !p))) s = fresh();
  // 다시 그린 뒤에도 방금 누른 버튼에 초점을 유지
  const f = document.activeElement && document.activeElement.dataset.do ? document.activeElement.dataset : null;
  const same = f ? { do: f.do, value: f.value, key: f.key } : null;
  if (World.watch !== null && !(s.started && s.at < 2 && ["trip", "ticket"].includes(s.screen))) World.stop(); // 여행 중이 아니면 GPS를 끔
  const app = document.getElementById("app");
  if (shown !== s.screen) { shown = s.screen; app.className = "enter"; } else app.className = "";
  app.innerHTML = screens[s.screen]();
  const slot = document.querySelector(".slot"), hero = document.querySelector(".hero"); if (hero) { hero.append(deck); paintDeck(); }
  try { // 지도에서 오류가 나도 여행 화면과 버튼은 계속 쓸 수 있게 함
  if (slot && s.screen === "home") Home.mount(slot);
  else if (slot) {
    const ticket = s.screen === "ticket", all = ticket && ui.open, stops = all ? route() : route().slice(0, s.at + 1), far = s.city < 2 && !all;
    World.setRegion(region());
    World.hideMe = s.screen === "record" || !!(ticket && s.c.innAt && isNight(s.c) && s.city && !all);
    const inn = s.c.innAt && isNight(s.c) && s.city && !all && s.screen !== "record" ? innOf(region()) : null, near = ticket && inn; // 찾은 숙소는 깃발로 표시
    World.mount(slot, stops, near ? "area" : all || s.screen === "record" ? "stops" : far ? "nation" : ticket ? "area" : "", near ? [inn] : all ? [region().station, ...route()] : far ? (World.walking ? World.extra.map(([lat, lng]) => ({ lat, lng })) : [s.c.from]) : [], inn && (near || !far) ? [inn] : []);
    if (near) World.map.setView([inn.lat, inn.lng], 14, { animate: false });
  }
  } catch (e) { console.warn("지도를 그리지 못했습니다.", e); World.mapFail(true); }
  if (slot && s.screen !== "home") hud();
  if (same) { const b = [...document.querySelectorAll("[data-do]")].find((x) => x.dataset.do === same.do && x.dataset.value === same.value && x.dataset.key === same.key); if (b) b.focus({ preventScroll: true }); }
  if (World.walking && s.screen === "trip") lockWalk(); else if (checking && s.screen === "trip") lockCheck();
  ui.moving = false;
  save();
}
// 시연으로 걷는 동안 버튼을 잠금. 걷는 중에 화면을 다시 그려도 유지됨
function lockWalk() {
  const b = document.querySelector(".stick"); if (b) { b.disabled = true; b.textContent = s.city < 2 ? region().name + "행, 이동 중" : "안개를 걷는 중"; }
  document.querySelectorAll(".talk button, .talk input, .hero button:not(.sos, .maperr button, .deck button), .place button, .prep button").forEach((x) => { x.disabled = true; });
}
// 화면 전체를 다시 그리지 않고 거리와 개척률만 바꿈
function hud() {
  const next = goal(), q = (id) => document.getElementById(id);
  if (q("gps")) { const b = q("gps"), t = World.status; b.hidden = !t || !!s.paused; if (b.firstChild.textContent !== t) b.firstChild.textContent = t; b.lastChild.hidden = !["denied", "lost"].includes(World.gps); }
  if (q("rate")) q("rate").textContent = World.rate().toFixed(1) + "%";
  if (q("compass") && next) { const t = (World.pos ? World.compass(next) + (World.status ? ", 마지막으로 확인한 위치 기준." : ".") + (s.mode === "gps" && !needInn() && tooClose() ? " 도착하면 아래 버튼을 눌러주세요." : "") : "위치를 찾으면 방향과 거리를 알려드려요."); if (q("compass").textContent !== t) q("compass").textContent = t;
    q("needle").hidden = !World.pos; if (World.pos) q("needle").firstChild.style.transform = "rotate(" + World.bearing(next).toFixed(0) + "deg)"; }
  Guide.update();
  paintGps(); paintQuest();
}
// 지도 위 조작 버튼, 위치 상태, 미션 카드. 한 번만 만들고 화면을 다시 그릴 때 옮겨 붙여서 효과가 반복되지 않음
const deck = document.createElement("div"); deck.className = "deck";
const tool = (act, name, label, value = "") => `<button data-do="${act}" data-value="${value}" aria-label="${label}" title="${label}">${icon(name)}</button>`;
deck.innerHTML = `<div class="admin">${tool("menu", "more", "여행 관리")}<span class="state" role="status"></span>
  <div class="menu" hidden><button data-do="pause"></button><button class="warn" data-do="quitAsk">${icon("stop")}여행 중단하기</button></div></div>
  <div class="ctrl">${tool("center", "target", "현재 위치로 돌아가기")}${tool("mapZoom", "plus", "지도 확대", 1)}${tool("follow", "track", "")}${tool("mapZoom", "minus", "지도 축소", -1)}</div>
  <section class="quest" aria-label="구역 미션" hidden></section><p class="sr" aria-live="polite"></p>`;
const part = (q) => deck.querySelector(q);
const STATES = { finding: "위치 찾는 중", ok: "위치 연결됨", weak: "위치 정확도 낮음", denied: "위치 권한 필요", lost: "위치 신호 없음", none: "위치 사용 불가" };
function paintGps() {
  const e = part(".state"), over = s.at >= 2, kind = over ? "" : s.paused ? "pause" : s.mode === "demo" ? "demo" : World.gps, t = kind === "pause" ? "일시정지 중" : kind === "demo" ? "시연 모드" : STATES[kind] || "";
  if (e.textContent !== t) e.textContent = t; e.dataset.kind = kind; e.hidden = !t;
}
function paintDeck() {
  const on = World.tracking(), f = part("[data-do=follow]"), label = on ? "현재 위치 따라가기 끄기" : "현재 위치 따라가기 켜기", z = World.map ? World.map.getZoom() : 10;
  f.setAttribute("aria-pressed", on); f.setAttribute("aria-label", label); f.title = label;
  part("[data-do=mapZoom][data-value='1']").disabled = z >= 18; part("[data-do=mapZoom][data-value='-1']").disabled = z <= 5;
  part("[data-do=menu]").hidden = s.at >= 2; part("[data-do=menu]").setAttribute("aria-expanded", ui.menu); part(".menu").hidden = !ui.menu || s.at >= 2;
  const p = part("[data-do=pause]"), say = icon(s.paused ? "play" : "pause") + (s.paused ? "여행 이어하기" : "여행 일시정지"); if (p.dataset.on !== String(!!s.paused)) { p.dataset.on = String(!!s.paused); p.innerHTML = say; }
}
World.onView = paintDeck;

// 구역 미션. 끝내지 않은 미션은 World.zones에 "open"으로 남아 있어서 여러 개를 넘겨볼 수 있음
// ui.stage: "" 없음, "wait" 물결이 퍼지는 중, "show" 지도 가운데, "dock" 아래로 내려감
const quests = () => { const mine = s.found || [], here = s.city === 2 ? region().id : ""; return Object.keys(World.zones).filter((id) => World.zones[id] === "open").map((id) => ZONES.find((z) => z.id === id)).filter((z) => z && (z.region === here || mine.includes(z.id))); };
let news = [], clocks = [], doneId = ""; // 아직 보여주지 않은 새 구역, 연출 순서를 재는 시계, 방금 끝낸 미션
const later = (f, ms) => clocks.push(setTimeout(f, ms));
function endQuest() { clocks.forEach(clearTimeout); clocks = []; news = []; doneId = ""; ui.stage = ""; ui.zone = ""; ui.fold = false; deck.querySelectorAll(".win").forEach((e) => e.remove()); }
const glide = (e, frames, ms) => { if (e.animate) return e.animate(World.calm() ? [{ opacity: 0 }, { opacity: 1 }] : frames, { duration: World.calm() ? 160 : ms, easing: "cubic-bezier(.2,.8,.3,1)" }); };
// 안개가 걷힘 → 물결과 입자 → 가운데 카드 → 아래로 이동
function discover() {
  if (!news.length || doneId || ["wait", "show"].includes(ui.stage) || s.screen !== "trip" || ui.sos || ui.quit || ui.check || document.hidden) return;
  const id = news[0]; news = []; ui.stage = "wait";
  later(() => World.burst(), 250);
  later(() => { ui.zone = id; ui.stage = "show"; news = []; paintQuest(); const z = quests().find((x) => x.id === ui.zone); if (z) part(".sr").textContent = "새 구역 발견! " + z.mission;
    glide(part(".quest"), [{ transform: "scale(.7)", opacity: 0 }, { transform: "scale(1.05)", opacity: 1, offset: .6 }, { transform: "scale(1)", opacity: 1 }], 560); }, 800);
  later(settle, 3800);
}
function settle() {
  if (ui.stage !== "show") return;
  const q = part(".quest"), a = q.getBoundingClientRect(); ui.stage = "dock"; paintQuest(); const b = q.getBoundingClientRect();
  glide(q, [{ transform: `translate(${a.x + a.width / 2 - b.x - b.width / 2}px,${a.y + a.height / 2 - b.y - b.height / 2}px)`, opacity: .5 }, { transform: "none", opacity: 1 }], 520);
}
function paintQuest() {
  if (s.screen !== "trip") return;
  discover();
  const box = part(".quest"), list = quests(); if (ui.stage === "wait" && !list.some((x) => x.id === ui.zone)) { box.hidden = true; return; }
  let z = doneId ? ZONES.find((x) => x.id === doneId) : list.find((x) => x.id === ui.zone); if (!z) { z = list[list.length - 1]; if (z) ui.zone = z.id; }
  const n = list.length, at = list.indexOf(z) + 1, look = ui.stage === "show" ? "show" : ui.fold ? "fold" : "dock", key = z ? [z.id, n, at, look, doneId].join() : "";
  box.hidden = !z; if (box.dataset.key === key) return;
  const held = box.contains(document.activeElement) ? document.activeElement.dataset.do : ""; box.dataset.key = key; box.dataset.look = z ? look : ""; if (!z) { box.innerHTML = ""; return; }
  const ok = `<button class="ok" data-do="zoneDone" data-value="${z.id}"${doneId ? " disabled" : ""}>${doneId ? icon("check") + "완료" : "해냈어요"}</button>`;
  box.innerHTML = look === "fold" ? `<button class="tab" data-do="questFold" aria-expanded="false">${icon("spark")}미션 ${n}</button>`
    : look === "show" ? `${icon("spark")}<b>새 구역 발견!</b><p>${esc(z.mission)}</p>${ok}`
    : `${n > 1 ? `<button class="turn" data-do="questNext" aria-label="다음 미션 보기, ${n}개 중 ${at}번째">${at}/${n}${icon("next")}</button>` : icon("spark")}<p>${esc(z.mission)}</p>${ok}<button class="down" data-do="questFold" aria-expanded="true" aria-label="미션 접기" title="미션 접기">${icon("down")}</button>`;
  if (held) { const b = box.querySelector(`[data-do=${held}]:not(:disabled)`) || box.querySelector("button:not(:disabled)"); if (b) b.focus({ preventScroll: true }); }
}
// 완료 표시: 체크와 "미션 완료!"가 나타났다가 약 1.5초 뒤 사라짐
function cheer() {
  const e = document.createElement("div"), calm = World.calm(); e.className = "win"; e.innerHTML = `<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="29"/><path d="M20 33l8.5 8.5L45 24"/></svg><b>미션 완료!</b>`;
  deck.append(e); part(".sr").textContent = "미션 완료!"; World.burst(true);
  if (!calm && e.animate) { e.animate([{ transform: "scale(.7)", opacity: 0 }, { transform: "scale(1.05)", opacity: 1, offset: .6 }, { transform: "scale(1)", opacity: 1 }], { duration: 420, easing: "ease-out" }); e.querySelector("path").animate([{ strokeDashoffset: 40 }, { strokeDashoffset: 0 }], { duration: 380, delay: 160, fill: "backwards", easing: "ease-out" }); }
  later(() => { const end = () => e.remove(); if (!e.animate) return end(); const f = e.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: calm ? "none" : "translateY(-8px)" }], { duration: 260, fill: "forwards" }); f.onfinish = end; later(end, 400); }, 1500);
}
// 시연의 가상 위치로는 절대 만들지 않음
const smsLink = () => s.mode !== "gps" || World.mode !== "gps" || !World.pos ? "" : "sms:" + contact.replace(/[^0-9+]/g, "") + "?&body=" + encodeURIComponent("도움이 필요해요. 지금 제 위치예요: https://www.google.com/maps?q=" + World.pos.lat.toFixed(5) + "," + World.pos.lng.toFixed(5));
// 도시의 역에 도착. 여기서부터 장소를 하나씩 찾아감
function inCity() {
  if (s.city === 2) return;
  s.city = 2; const st = region().station; World.setRegion(region());
  if (s.mode === "demo") { World.pos = null; World.visit({ lat: st.lat, lng: st.lng }); }
  ui.moving = true; go("trip"); checkRain();
}
function arrive() { if (s.at >= 2 || s.city < 2) return; s.at += 1; s.walkAt = null; if (s.at >= 2) { const { pos, time } = World; World.stop(); World.pos = pos; World.time = time; } Log.add(s.mode, s.ids[s.at], s.c.date, ""); ui.moving = true; go("trip"); checkRain(); }
// 1박 2일이면 두 곳을 본 뒤 숙소에 들렀다가 마지막 장소로 감
const needInn = () => isNight(s.c) && s.city === 2 && s.at === 1 && !s.slept;
const goal = () => (needInn() ? innOf(region()) : route()[s.at + 1]);
const lastSpot = () => (s.slept && s.at === 1 ? innOf(region()) : route()[s.at] || region().station);
function sleep() { if (!needInn()) return; s.slept = true; s.walkAt = null; ui.moving = true; go("trip"); checkRain(); }
// 실제 여행의 도착 버튼. 위치를 알면 거리를 확인하고, 모르면 한 번 더 물어본 뒤 직접 기록함
const STATION = 1500, NEAR = 300; // 역은 1.5km 안이면 도착. 장소 입구가 지도와 달라도 300m 안이면 직접 기록할 수 있음
let checking = false;
const spot = () => [s.started, s.mode, s.screen, s.city, s.at, !!s.slept, s.ids.join()].join("|"); // 기다리는 동안 상황이 바뀌었는지 비교
const land = () => (s.city < 2 ? inCity : needInn() ? sleep : arrive)();
function lockCheck() { const b = document.querySelector(".stick"); if (b) { b.disabled = true; b.textContent = "위치를 확인하는 중"; } }
async function reach() {
  if (checking || s.paused || s.mode !== "gps" || World.walking) return;
  const was = spot(), inn = needInn(), to = s.city < 2 ? region().station : goal(), limit = s.city < 2 || inn ? STATION : ARRIVE;
  checking = true; lockCheck();
  try { await World.refresh(); } catch (e) {} finally { checking = false; }
  if (spot() !== was || ui.sos || ui.quit || s.paused) { if (s.screen === "trip") render(); return; }
  const m = World.gps === "ok" && World.pos ? distance(World.pos, to) : null, far = m === null ? "" : m < 1000 ? Math.round(m / 10) * 10 + "m" : (m / 1000).toFixed(1) + "km";
  if (m !== null && m <= limit + Math.min(World.acc, 50)) return land();
  ui.check = m === null ? { hand: true, title: "정말 도착했나요?", text: "지금은 위치를 확인할 수 없어요. " + (s.city < 2 ? to.name : inn ? "숙소" : "힌트에 맞는 장소") + "에 도착했을 때만 눌러주세요." }
    : inn ? { hand: true, title: "숙소에 도착했나요?", text: "숙소가 모인 동네에서 약 " + far + " 떨어져 있어요. 다른 곳에 묵는다면 그대로 기록해도 돼요." }
    : m <= NEAR ? { hand: true, title: "거의 다 왔어요", text: "약 " + far + " 남은 것으로 보여요. 장소 입구가 지도와 다를 수 있어요. 도착한 게 맞나요?" }
    : { hand: false, title: "아직 도착 전이에요", text: "약 " + far + " 남았어요. 가까워지면 " + (s.city === 2 && tooClose() ? "버튼을 다시 눌러주세요." : "자동으로 도착해요.") };
  render(); const b = document.querySelector(".veil button"); if (b) b.focus({ preventScroll: true });
}
// 비가 오고 다음 장소가 야외이면 실내로 바꾸자고 제안 (팀원 5의 weather.js)
async function checkRain() {
  ui.rain = false; const next = route()[s.at + 1], at = s.at;
  if (!Weather.ready || s.city < 2 || !next || next.indoor || needInn()) return;
  try { const wet = await Weather.raining(World.pos || route()[s.at] || START, s.mode === "demo"); if (wet && s.at === at && s.screen === "trip" && !World.walking) { ui.rain = true; if (document.activeElement.tagName !== "INPUT") render(); } } catch (e) {}
}
let asks = 0; // 화면을 옮기거나 새로 물어보면 커짐. 이전 번호의 답은 버림
// 직접 쓴 말 이해하기: AI가 안 되면 단어 찾기로 (팀원 3의 ai.js)
async function listen(text) {
  if (World.walking) return;
  const ask = ++asks; ui.asked = text.trim();
  let mood = null;
  if (AI.ready && text.trim()) {
    const at = s.at; ui.thinking = true; render();
    try { mood = await Promise.race([AI.understand(text), new Promise((_, no) => setTimeout(() => no(new Error("시간 초과")), 4000))]); } catch (e) {}
    if (ask !== asks || s.at !== at || s.screen !== "trip") return; // 기다리는 사이 도착했으면 늦은 답은 버림
    ui.thinking = false;
  }
  react(["비 와", "힘들어", "배고파"].includes(mood) ? mood : readSituation(text));
}
// 친구가 보낸 링크 확인 (팀원 5의 together.js). 이상한 값이 들어 있으면 무시
function openShared() {
  try {
    const t = Together.ready && !s.started ? Together.read() : null; if (!t) return;
    const ids = t.ids.map(Number), c = t.c;
    if (new Set(ids).size !== 3 || ids.some((id) => !PLACES.find((p) => p.id === id)) || new Set(ids.map((id) => PLACES.find((p) => p.id === id).region)).size !== 1 || !/^\d{4}-\d{2}-\d{2}$/.test(c.date) || !/^\d{2}:\d{2}$/.test(c.start) || !HOURS[c.time] || !BUDGETS[c.budget]) return;
    Object.assign(s, { ids, city: 0, at: -1, screen: "ticket" }); s.c.real = {}; s.c.innName = ""; s.c.innAt = null;
    Object.assign(s.c, { date: c.date, start: c.start, time: c.time, budget: c.budget, pace: c.pace === "부지런하게" ? "부지런하게" : "느긋하게" });
    history.replaceState(null, "", location.pathname + location.search); // 새로고침할 때 같은 링크가 다시 열리지 않게
  } catch (e) {}
}
World.onZone = (z) => { if (!s.started) return; s.found = [...(s.found || []), z.id]; news.push(z.id); World.save(); };
// 두 장소의 도착 범위(100m)가 겹치면 한자리에서 연달아 도착하므로, 자동 도착 대신 버튼으로 넘어감
const tooClose = () => distance(lastSpot(), route()[s.at + 1]) < ARRIVE * 2;
let kept = 0; // 시연으로 걷던 자리를 마지막으로 저장한 시각
World.onMove = () => {
  hud();
  if (s.mode === "demo" && s.city === 2 && World.walking && performance.now() - kept > 1000) keepSpot();
  const next = route()[s.at + 1];
  const sms = document.querySelector(".veil a.red"); if (ui.sos && s.mode === "gps" && smsLink()) { if (sms) sms.href = smsLink(); else if (document.querySelector(".veil")) render(); }
  const live = s.mode === "gps" && s.started && s.screen === "trip" && !ui.sos && !ui.quit && !s.paused && !checking && World.pos && World.gps === "ok";
  if (live && s.city === 1 && distance(World.pos, region().station) < STATION) return inCity();
  if (!(live && s.city === 2 && next && !needInn() && !tooClose() && distance(World.pos, next) < ARRIVE)) { hit = null; return; }
  // 오차가 큰 위치는 두 번 연속 가까워야 도착
  if (World.acc <= 50 || (hit && hit.at === s.at && hit.time !== World.time)) { hit = null; arrive(); } else if (!hit || hit.at !== s.at) hit = { at: s.at, time: World.time };
};
let hit = null;
// 걷는 도중에 새로고침해도 걷던 자리에서 이어가게 함
function keepSpot() { if (s.mode !== "demo" || s.city !== 2 || !World.pos) return; kept = performance.now(); s.walkAt = { lat: World.pos.lat, lng: World.pos.lng }; World.save(); save(); }
World.paused = () => ui.sos || ui.quit || !!s.paused || s.screen !== "trip"; // 긴급 화면이나 티켓을 보는 동안 시연 이동을 멈춤
document.addEventListener("visibilitychange", () => { if (document.hidden) return; if (s.screen === "trip") paintQuest(); if (s.started && !s.paused && s.mode === "gps" && s.at < 2 && ["trip", "ticket"].includes(s.screen)) World.startGps(); }); // 화면을 껐다 켜면 끊긴 GPS를 다시 연결
addEventListener("online", () => { if (!World.note().hidden) actions.mapRetry(); });
function go(screen) { s.screen = screen; ui.check = null; ui.quit = ui.menu = false; asks++; AI.turn++; // 이전 AI 요청의 답은 버림
  ui.message = ""; ui.info = ""; ui.mood = ""; ui.said = ""; ui.asked = ""; ui.thinking = false; render(); scrollTo(0, 0); }
function draw() {
  s.c.real = {}; s.c.innName = ''; s.c.innAt = null; // 새 도시를 뽑으면 직접 적은 금액과 숙소는 지움
  const r = drawPlaces(s.c);
  if (!r) return go("relax");
  Object.assign(s, { ids: r.map((p) => p.id), prep: [], city: 0, at: -1, notes: ["", "", ""], changed: [], started: false, slept: false });
  ui.open = false; ui.photos = [null, null, null]; go("ticket");
}
function react(mood) {
  if (World.walking) return; // 이동 중에는 목적지를 바꾸지 않음
  if (!mood) { ui.message = "조금만 더 알려주세요. 날씨, 체력, 배고픔 중 무엇 때문인가요?"; ui.mood = ""; return render(); }
  const old = s.ids, res = changePlan({ conditions: s.c, route: route(), at: s.at }, mood);
  s.ids = res.route.map((p) => p.id);
  s.changed = s.ids.filter((id, i) => i > s.at ? (!old.includes(id) || s.changed.includes(id)) : s.changed.includes(id));
  ui.rain = false; ui.message = res.message; ui.mood = mood; ui.said = ""; render();
}
const actions = {
  // 화면을 다시 그리지 않고 색만 바꿔서 여행, 채팅, 입력하던 글이 그대로 남음
  theme: () => {
    const root = document.documentElement, t = root.dataset.theme === "light" ? "dark" : "light";
    root.classList.add("theming"); clearTimeout(ui.theming); ui.theming = setTimeout(() => root.classList.remove("theming"), 350);
    root.dataset.theme = t; try { localStorage.setItem("blind-trip-theme", t); } catch (e) {}
    document.querySelector("meta[name=theme-color]").content = t === "light" ? "#F5F2E9" : "#101010"; themeName();
    World.themeAt = performance.now(); World.draw();
  },
  go: (v) => { go(v); if (v === "trip") World.onMove(); }, draw, arrive: reach, inCity: reach, sleep: reach,
  checkClose: () => { ui.check = null; render(); World.onMove(); }, manual: () => { if (ui.check && ui.check.hand) { ui.check = null; land(); } },
  gpsRetry: () => { if (!s.paused) World.startGps(); }, mapRetry: () => World.retryMap(render),
  prep: (id) => { const done = s.prep || []; s.prep = done.includes(id) ? done.filter((x) => x !== id) : [...done, id]; render(); },
  openCity: () => { s.city = 1; ui.moving = true; go("trip"); World.onMove(); },
  ride: () => { if (World.walking || s.paused || s.city !== 1) return; lockWalk(); scrollTo(0, 0); World.ride(s.c.from, region().station, inCity); },
  // 현위치를 약 100m 단위로 뭉뚱그려 출발지로 사용
  locate: () => {
    const fail = (t) => { ui.finding = false; if (s.screen === "plan") { ui.info = t; render(); } };
    if (!navigator.geolocation) return fail("이 브라우저에서는 위치를 쓸 수 없어요. 역을 골라주세요.");
    ui.finding = true; ui.info = ""; render();
    navigator.geolocation.getCurrentPosition((g) => {
      if (!["plan", "taste"].includes(s.screen)) return fail(""); // 이미 티켓을 뽑았으면 출발지를 바꾸지 않음
      const lat = +g.coords.latitude.toFixed(3), lng = +g.coords.longitude.toFixed(3);
      if (lat < 33 || lat > 38.7 || lng < 124.5 || lng > 131) return fail("지금은 국내에서만 출발할 수 있어요. 역을 골라주세요.");
      s.c.from = { name: "현위치", lat, lng }; fail("현위치에서 출발해요.");
    }, (e) => fail(e.code === 1 ? "위치 권한이 꺼져 있어요. 역을 골라주세요." : "위치를 찾지 못했어요. 역을 골라주세요."), { timeout: 10000, maximumAge: 60000 });
  },
  walk: () => { if (World.walking || s.paused || ui.thinking) return; asks++; lockWalk(); scrollTo(0, 0); World.walkTo(goal(), needInn() ? sleep : arrive); },
  // 직접 눌렀을 때만, 한 번만 완료됨
  zoneDone: (id) => {
    if (doneId || World.zones[id] !== "open") return;
    World.zones[id] = "done"; World.save(); clocks.forEach(clearTimeout); clocks = []; doneId = id; if (ui.stage === "wait") ui.stage = "dock"; paintQuest();
    later(cheer, 250); later(() => { doneId = ""; ui.stage = "dock"; paintQuest(); }, 700);
  },
  questFold: () => { ui.fold = !ui.fold; paintQuest(); if (!ui.fold) glide(part(".quest"), [{ transform: "translateY(10px) scale(.96)", opacity: 0 }, { transform: "none", opacity: 1 }], 240); },
  questNext: () => { const list = quests(); if (!list.length) return; ui.zone = list[(list.findIndex((z) => z.id === ui.zone) + 1) % list.length].id; paintQuest(); },
  // 지도 조작
  mapZoom: (n) => World.zoom(Number(n)),
  center: () => { if (!World.locate() && s.mode === "gps" && !s.paused) World.startGps(); },
  follow: () => { if (World.tracking()) World.setFollow(false); else actions.center(); },
  // 여행 관리
  menu: () => { ui.menu = !ui.menu; paintDeck(); },
  pause: () => {
    if (!s.started || s.at >= 2) return; s.paused = !s.paused; ui.menu = false;
    if (s.mode === "gps") { if (s.paused) { World.stop(); World.save(); } else World.startGps(); } else if (s.paused) keepSpot();
    render();
  },
  quitAsk: () => { ui.menu = false; ui.quit = true; render(); const b = document.querySelector(".veil button"); if (b) b.focus({ preventScroll: true }); },
  quitClose: () => { ui.quit = false; render(); const b = s.screen === "trip" ? part("[data-do=menu]") : document.querySelector(".links [data-do=quit]"); if (b) b.focus({ preventScroll: true }); if (s.screen === "trip") World.onMove(); },
  wipe: () => { if (ui.wipe) { World.clear(); Log.clear(s.mode); } ui.wipe = !ui.wipe; render(); },
  again: () => go("plan"),
  // 실제 여행을 같은 티켓, 같은 단계에서 시연으로 바꿈. 도시에 도착한 뒤라면 마지막으로 들른 곳에서 이어감
  toDemo: () => {
    if (!s.started || s.mode !== "gps") return;
    const slept = s.slept, photos = ui.photos; ui.check = null; actions.depart("demo"); s.slept = slept; ui.photos = photos;
    if (s.city === 2) { const { lat, lng } = lastSpot(); World.pos = null; World.visit({ lat, lng }); }
    render();
  },
  quit: () => { if (!ui.quit) return actions.quitAsk(); World.save(); ui.quit = false; actions.reset(); }, // 처음에는 확인 팝업을 띄움. 이미 들른 곳의 깃발과 추억은 남음
  depart: (mode) => {
    endQuest(); s.started = true; s.slept = false; s.paused = false; s.found = []; s.walkAt = null; s.mode = mode; ui.open = false; World.load(mode);
    if (mode === "demo") { World.stop(); World.clear(); } else World.startGps(); // 시연은 매번 새 안개로 시작
    ui.photos = [null, null, null]; go("trip"); checkRain();
  },
  open: () => { ui.open = !ui.open; render(); },
  mood: (v) => { ui.asked = v; react(v); },
  photo: async () => { const at = s.at; try { const img = await Photo.pick(); if (img && String(img).startsWith("data:image/")) { ui.photos[at] = img; render(); } } catch (e) {} },
  invite: async () => { const { date, start, time, budget, pace } = s.c; try { ui.info = await Together.send({ ids: s.ids, c: { date, start, time, budget, pace } }); } catch (e) { ui.info = "링크를 만들지 못했어요."; } render(); },
  share: async () => { try { ui.info = await Share.save({ day: day(), city: region(), from: s.c.from, rate: World.rate().toFixed(1), places: route().map((p, i) => ({ name: p.name, note: s.notes[i], photo: ui.photos[i], surprise: !liked(p, s.c) })) }); } catch (e) { ui.info = "이미지를 저장하지 못했어요."; } render(); },
  relax: (v) => { Object.assign(s.c, JSON.parse(v)); draw(); },
  sos: () => { ui.sos = true; ui.menu = false; render(); if (s.paused && s.mode === "gps") World.refresh(); /* 쉬는 동안 꺼둔 위치를 한 번만 새로 확인 */ const b = document.querySelector(".veil a, .veil button"); if (b) b.focus({ preventScroll: true }); }, sosClose: () => { ui.sos = false; render(); const b = document.querySelector(".sos"); if (b) b.focus({ preventScroll: true }); World.onMove(); },
 sosOpen: () => { ui.sos = false; ui.open = true; go("ticket"); },
  ...Home.actions, ...Prep.actions,
  reset: () => { World.stop(); endQuest(); Home.mode = s.mode; Home.city = ""; Home.sure = false; ui.wipe = false; ui.zone = ""; const c = s.c; s = fresh(); s.c = { ...c, date: today(), from: stationOf(c.from.name) }; World.load(Home.mode); go("home"); },
  choose: (v, key) => {
    const old = s.c[key];
    s.c[key] = Array.isArray(old) ? (old.includes(v) ? old.filter((x) => x !== v) : [...old, v]) : v; render();
  }
};
const themeName = () => document.querySelector(".theme").setAttribute("aria-label", document.documentElement.dataset.theme === "light" ? "다크모드로 바꾸기" : "화이트모드로 바꾸기");
themeName();
document.addEventListener("click", (e) => { const b = e.target.closest("[data-do]"); if (ui.menu && !e.target.closest(".admin")) actions.menu(); if (b) actions[b.dataset.do](b.dataset.value, b.dataset.key); });
document.addEventListener("change", (e) => {
  if (e.target.id !== "from") return;
  s.c.from = stationOf(e.target.value); ui.info = s.c.from.name + "에서 출발해요."; render();
});
document.addEventListener("keydown", (e) => { if (e.key !== "Escape") return; if (ui.sos) actions.sosClose(); else if (ui.quit) actions.quitClose(); else if (ui.menu) { actions.menu(); part("[data-do=menu]").focus(); } else if (ui.check) actions.checkClose(); });
document.addEventListener("submit", (e) => { e.preventDefault(); if (ui.thinking) return;
  // 답이 온 뒤에도 입력칸이 아래 고정 버튼에 가리지 않게
  const show = () => { const f = document.getElementById("say"); if (f) f.scrollIntoView({ block: "nearest" }); };
  Promise.resolve(listen(ui.said)).then(show); show();
});
document.addEventListener("input", (e) => {
  const t = e.target;
  if (t.dataset.c && t.value) s.c[t.dataset.c] = t.value;
  if (t.id === "note") { s.notes[s.at] = t.value; Log.add(s.mode, s.ids[s.at], s.c.date, t.value); document.getElementById("count").textContent = t.value.length + "/60"; }
  if (t.id === "said") ui.said = t.value;
  if (t.id === "contact") contact = t.value;
  save();
});
if (!s.started && s.screen === "plan") s.screen = "home";
openShared();
// 새로고침해도 하던 여행을 이어감
if (s.started) {
  World.load(s.mode);
  const here = (s.mode === "demo" && s.walkAt) || lastSpot(); World.setRegion(region());
  if (s.mode === "demo") { if (s.city === 2) World.visit({ lat: here.lat, lng: here.lng }); } else if (s.at < 2 && !s.paused) World.startGps();
} else World.load("gps"); // 전에 실제로 걸었던 곳은 티켓 지도에도 보임
render();
