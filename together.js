// [팀원 5 전용] 친구와 같은 여행 하기
const Together = {
  ready: true,

  async send(trip) {
    const { date, start, time, budget, pace } = trip.c;
    const data = { ids: trip.ids, c: { date, start, time, budget, pace } };
    const url = new URL(location.href);
    url.hash = "trip=" + encodeURIComponent(JSON.stringify(data));
    if (navigator.share) {
      try {
        await navigator.share({ title: "BLIND TRIP", url: url.href });
        return "여행 링크를 공유했어요.";
      } catch (error) {
        if (error.name === "AbortError") return "공유를 취소했어요.";
      }
    }
    try {
      await navigator.clipboard.writeText(url.href);
      return "여행 링크를 복사했어요.";
    } catch {
      return "링크를 복사하지 못했어요.";
    }
  },

  read() {
    if (!location.hash.startsWith("#trip=") || location.hash.length > 1200) return null;
    try {
      const trip = JSON.parse(decodeURIComponent(location.hash.slice(6)));
      if (!Array.isArray(trip.ids) || trip.ids.length !== 3 ||
          new Set(trip.ids).size !== 3 || !trip.ids.every(Number.isSafeInteger)) return null;
      const { date, start, time, budget, pace } = trip.c;
      if (![date, start, time, budget, pace].every(value => typeof value === "string")) return null;
      return { ids: trip.ids, c: { date, start, time, budget, pace } };
    } catch {
      return null;
    }
  },

  // 실제 위치를 전송하지 않는 시연용 데이터
  demoFriends: [
    { name: "구름", meters: 180, approved: true },
    { name: "산책", meters: 420, approved: true },
    { name: "달빛", meters: 90, approved: false },
    { name: "노을", meters: 1300, approved: true }
  ],
  approved: false,

  nearby(friends) {
    if (!this.approved) return [];
    return friends.filter(friend => friend.approved === true && friend.meters >= 0 && friend.meters <= 1000)
      .sort((a, b) => a.meters - b.meters);
  },

  open() {
    const sheet = document.createElement("dialog");
    sheet.setAttribute("aria-labelledby", "nearby-title");
    sheet.style.cssText = "width:min(430px,94vw);margin:auto auto 0;border:0;border-radius:24px 24px 0 0;padding:24px;background:var(--deep);color:white";
    sheet.innerHTML = `
      <section style="display:grid;gap:14px">
        <h1 class="small" id="nearby-title">주변 친구 찾기</h1>
        <p style="background:var(--peach);color:var(--ink);padding:12px 16px;border-radius:16px;font-weight:700">시연용 화면이에요. 아래 친구와 거리는 가상이고, 내 위치는 보내지 않아요.</p>
        <p>승인하면 1km 안에서 서로 승인한 친구끼리 별명과 대략적인 거리를 볼 수 있어요.</p>
        <div aria-live="polite" style="display:grid;gap:8px"></div>
        <button class="main" type="button"></button>
        <button class="link center" type="button">닫기</button>
      </section>`;
    const list = sheet.querySelector("[aria-live]");
    const toggle = sheet.querySelector(".main");
    const update = () => {
      toggle.textContent = this.approved ? "승인 취소하고 숨기기" : "승인하고 친구 찾기";
      list.replaceChildren();
      if (!this.approved) return;
      const friends = this.nearby(this.demoFriends);
      if (!friends.length) list.textContent = "지금 주변에 승인한 친구가 없어요.";
      for (const friend of friends) {
        const row = document.createElement("p");
        row.style.cssText = "background:var(--mint);color:var(--ink);padding:14px 18px;border-radius:16px;font-weight:700";
        row.textContent = friend.name + " · 약 " + friend.meters + "m";
        list.append(row);
      }
    };
    toggle.onclick = () => {
      this.approved = !this.approved;
      update();
    };
    sheet.querySelector(".link").onclick = () => sheet.close();
    sheet.onclose = () => sheet.remove();
    update();
    document.body.append(sheet);
    sheet.showModal();
  },

  connect() {
    const app = document.getElementById("app");
    const insert = () => {
      if (typeof s === "undefined" || !s.started || s.mode !== "demo") return; // 가상 친구를 실제로 오해하지 않게 시연 모드에서만 보임
      const target = app.querySelector(".trip .place small, .trip .next h2");
      if (!target || app.querySelector("[data-nearby]")) return;
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.nearby = "";
      button.style.cssText = "justify-self:end;width:fit-content;min-height:44px;padding:6px 0 6px 10px;border:0;background:none;color:var(--mint);font-size:14px;font-weight:700;display:inline-flex;align-items:center;gap:6px";
      button.innerHTML = `<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
        <circle cx="9" cy="8" r="3.5"/><path d="M2 20v-1a7 5 0 0 1 14 0v1M16 5a3.5 3.5 0 0 1 0 7m2 3q4 1 4 5"/>
      </svg>주변 친구(시연)`;
      button.onclick = () => this.open();
      if (target.matches("small, h2")) {
        const row = document.createElement("div");
        row.style.cssText = "display:flex;align-items:center;justify-content:space-between;gap:8px";
        target.replaceWith(row);
        row.append(target, button);
      } else {
        target.before(button);
      }
    };
    new MutationObserver(insert).observe(app, { childList: true });
    insert();
  }
};

// 로컬 미리보기에서만 미완성 기능을 시험할 수 있도록 한다.
if (Together.ready || location.origin === "http://127.0.0.1:8012") {
  Together.connect();
}
