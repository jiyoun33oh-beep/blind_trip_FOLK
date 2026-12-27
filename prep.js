// [팀원 2 전용] 여행 준비: 예산안과 떠나기 전 확인
// 금액은 모두 한 사람 기준 어림값입니다. 계산 기준은 draw.js의 costs()에 있습니다.
const Prep = {
  // 티켓에 나오는 준비 과정: 1 도시만 열기, 2 기차표와 숙소 찾기, 3 예산 확정
  budget(c, route) {
    return `${s.started ? "" : s.city ? this.checks(c, route, s.prep || []) : `<section class="bill"><h2>기차표와 숙소부터 정할까요?</h2><p>도시만 먼저 열어서 실제 표와 숙소를 찾아볼 수 있어요. 들를 장소 세 곳은 계속 비밀이에요.</p><button class="chip" data-do="openPrep" style="width:100%">${icon("train")}도시만 열고 표와 숙소 찾기</button></section>`}
      ${this.bill(c, route)}${this.days(c, route)}`;
  },
  // 계산. 직접 적은 금액(c.real)이 있으면 어림값 대신 씀
  sum(c, route) {
    const x = costs(c, regionOf(route)), real = c.real || {}, spots = route.reduce((n, p) => n + p.cost, 0), night = isNight(c);
    const inside = Math.min(MEALS[c.time], route.filter((p) => p.tags.includes("먹거리") && p.cost >= 8000).length), out = MEALS[c.time] - inside; // 찾아갈 곳에서 먹는 끼니는 두 번 세지 않음
    const meals = real.meals !== undefined ? real.meals : out * MEAL, total = x.fare + x.local + spots + meals + x.lodging;
    const rows = [["fare", "왕복 교통비", x.fare], ["local", "현지 교통비", x.local], ["", "찾아갈 곳 3곳의 식사와 이용료", spots], ["meals", "그 밖의 식사 " + out + "끼", meals], ...(night ? [["lodging", "숙소 1박, " + innKind(c), x.lodging]] : [])];
    return { rows, total, left: BUDGETS[c.budget] - total, night };
  },
  bill(c, route) {
    const { rows, total, left, night } = this.sum(c, route), real = c.real || {}, box = "display:inline-block;width:112px;height:44px;padding:0 10px;text-align:right;font-weight:500";
    return `<section class="bill"><h2>예산안, 한 사람. 금액을 눌러 고칠 수 있어요</h2><table><tbody>${rows.map(([id, name, v]) => `<tr><th scope="row">${name}<small id="mark-${id}" style="display:block">${id ? (real[id] !== undefined ? "직접 적은 금액" : "어림값") : "비밀이라 고칠 수 없어요"}</small></th><td>${id ? `<input data-cost="${id}" type="text" inputmode="numeric" autocomplete="off" maxlength="11" aria-label="${name} 금액" value="${v.toLocaleString()}" style="${box}">원` : v ? won(v) : "무료"}</td></tr>`).join("")}</tbody>
      <tfoot><tr><th scope="row">합계</th><td id="bill-total">${won(total)}</td></tr><tr><th scope="row" id="bill-name">${this.leftName(left)}</th><td id="bill-left">${won(Math.abs(left))}</td></tr></tfoot></table>
      <small>${distance(c.from, START) < 60000 && regionOf(route).id !== "seoul" ? "KTX 일반실 요금(할인 전)과 " : ""}한 끼 ${won(MEAL)}을 기준으로 계산했어요.${night ? " 숙소비는 혼자 묵을 때의 어림값이에요." : ""} 칸을 비우면 어림값으로 돌아가요.</small></section>`;
  },
  leftName: (left) => (left < 0 ? "예산에서 넘는 돈" : "남는 비상금"),
  // 금액을 적는 동안 화면 전체를 다시 그리지 않고 합계만 바꿈 (키보드가 닫히지 않게)
  type(box) {
    const id = box.dataset.cost, text = box.value.replace(/[^0-9]/g, "").slice(0, 8);
    s.c.real = { ...(s.c.real || {}) }; if (text) s.c.real[id] = Number(text); else delete s.c.real[id];
    box.value = text ? Number(text).toLocaleString() : "";
    const { total, left } = this.sum(s.c, route()), put = (at, v) => { const e = document.getElementById(at); if (e) e.textContent = v; };
    put("mark-" + id, text ? "직접 적은 금액" : "어림값"); put("bill-total", won(total)); put("bill-name", this.leftName(left)); put("bill-left", won(Math.abs(left)));
  },
  actions: { openPrep: () => { s.city = 1; render(); const h = document.querySelector(".prep"); if (h) h.scrollIntoView({ block: "center" }); } },
  // 이름을 가린 일정표. 1박 2일이면 숙소를 거쳐 둘째 날로 이어짐
  days(c, route) {
    const said = { city: "도시 도착", inn: "숙소 도착, " + innKind(c), morning: "숙소에서 출발", home: "출발지에 돌아옴" }, rows = schedule(c, route), nth = ["첫 번째 장소", "두 번째 장소", "세 번째 장소"];
    const table = (day) => `<table><tbody>${rows.filter((r) => r.day === day).map((r) => `<tr><th scope="row">${said[r.what] || nth[r.what]}</th><td>${toTime(Math.round(r.at / 10) * 10)}쯤</td></tr>`).join("")}</tbody></table>`;
    return `<section class="bill"><h2>${isNight(c) ? "첫째 날" : "하루 일정"}, 어림값</h2>${table(1)}</section>${isNight(c) ? `<section class="bill"><h2>둘째 날</h2>${table(2)}</section>` : ""}`;
  },
  // 도시를 연 뒤에만 보임. 앱이 빈자리를 아는 것은 아니므로 직접 확인하고 표시하게 함
  checks(c, route, done) {
    const r = regionOf(route), st = r.station, near = distance(c.from, st) < 30000, map = (w) => "https://map.kakao.com/link/search/" + encodeURIComponent(w), web = (w) => "https://search.naver.com/search.naver?query=" + encodeURIComponent(w);
    const start = REGIONS.find((x) => distance(c.from, x.station) < 60000), stay = innOf(r).name + " " + innKind(c);
    const list = [
      near ? ["go", "가는 길", [["대중교통 길찾기", "https://map.kakao.com/link/to/" + encodeURIComponent(st.name) + "," + st.lat + "," + st.lng]]]
        : ["go", "왕복 기차표", [["요금과 시간표", web((start ? start.name + " " : "") + r.name + " 기차 시간표 요금")], ["코레일 예매", "https://www.korail.com"]]],
      ...(isNight(c) ? [["stay", "숙소, " + innOf(r).name + " 근처", [["가격 비교", web(stay + " 예약")], ["지도에서 보기", map(stay)]]]] : []),
      ["eat", "식당", [[st.name + " 근처 식당 보기", map(st.name + " 식당")]]]
    ];
    return `<section class="prep"><h2>떠나기 전에 확인</h2>${list.map(([id, name, links]) => `<div><p><b>${name}</b>${links.map(([label, url]) => `<a style="margin-right:14px" href="${esc(url)}" target="_blank" rel="noopener">${esc(label)}</a>`).join("")}</p><button class="chip" aria-pressed="${done.includes(id)}" aria-label="${name} 확인함" data-do="prep" data-value="${id}">${done.includes(id) ? "확인함" : "확인 전"}</button></div>`).join("")}
      ${isNight(c) ? `<label style="display:grid;gap:6px;font-size:13px">예약한 숙소 이름<input id="inn-name" maxlength="30" autocomplete="off" placeholder="정했으면 적어주세요" value="${esc(c.innName || "")}"></label>` : ""}
      <small>${s.started ? "" : "찾은 금액은 아래 예산안에 적어주세요. "}${list.every((x) => done.includes(x[0])) ? "모두 확인했어요. 이제 떠나면 돼요!" : "빈자리와 영업 여부는 앱이 알 수 없어요. 열어서 확인한 뒤 표시해 주세요."}</small></section>`;
  }
};
document.addEventListener("input", (e) => {
  if (e.target.dataset.cost) Prep.type(e.target); else if (e.target.id === "inn-name") s.c.innName = e.target.value; else return;
  save();
});
