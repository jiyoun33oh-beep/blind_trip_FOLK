// [팀원 2 전용] 도전 사진 인증
// 사진은 이 브라우저 안에서만 쓰고 어디에도 올리지 않습니다. 장소마다 한 장씩 저장해서(IndexedDB) 첫 화면의 추억에서 다시 볼 수 있습니다.
const Photo = {
  ready: true,
  all: {}, // "gps-21": 사진. 시연 기록과 실제 기록을 따로 둠
  key: (mode, id) => mode + "-" + id,
  open() {
    return this.db || (this.db = new Promise((done, fail) => {
      const q = indexedDB.open("blind-trip-photos", 1);
      q.onupgradeneeded = () => q.result.createObjectStore("photos");
      q.onsuccess = () => done(q.result); q.onerror = () => fail(q.error);
    }));
  },
  // 저장소에 일 시키기. 끝까지 저장되면 true, 저장할 수 없는 브라우저면 false
  async work(how, job) {
    try {
      const db = await this.open();
      return await new Promise((done) => {
        const t = db.transaction("photos", how); job(t.objectStore("photos"));
        t.oncomplete = () => done(true); t.onerror = t.onabort = () => done(false);
      });
    } catch (e) { return false; }
  },
  get(mode, id) { return this.all[this.key(mode, id)] || ""; },
  async keep(mode, id, img) {
    const key = this.key(mode, id); this.all[key] = img;
    if (!await this.work("readwrite", (box) => box.put(img, key))) alert("이 브라우저에는 사진을 저장할 수 없어요. 오늘의 발견을 이미지로 저장해 주세요.");
  },
  clear(mode) {
    const keys = Object.keys(this.all).filter((k) => k.startsWith(mode + "-")); keys.forEach((k) => delete this.all[k]);
    return this.work("readwrite", (box) => keys.forEach((k) => box.delete(k)));
  },
  // 앱을 열 때 저장한 사진을 불러오고, 여행 중이었다면 그 여행의 사진도 되돌림
  async load() {
    await this.work("readonly", (box) => { box.openCursor().onsuccess = (e) => { const c = e.target.result; if (c) { if (!this.all[c.key]) this.all[c.key] = c.value; c.continue(); } }; });
    if (!Object.keys(this.all).length) return;
    if (s.started) s.ids.forEach((id, i) => { if (i <= s.at && !ui.photos[i]) ui.photos[i] = this.mine(s.mode, id) || null; });
    if (["home", "trip", "record"].includes(s.screen) && !/INPUT|SELECT/.test(document.activeElement.tagName)) render();
  },
  // 이번 여행 날짜에 찍은 사진만. 예전에 같은 곳에서 찍은 사진이 섞이지 않게 함
  mine(mode, id) { const log = Log.all(mode)[id]; return log && log.date === s.c.date ? this.get(mode, id) : ""; },
  // 사진을 찍거나 고르면 가로 800px 이하 JPEG data URL을, 취소하면 null을 돌려줌
  pick() {
    const mode = s.mode, id = s.ids[s.at]; // 고르는 동안 화면이 바뀌어도 찍은 장소에 저장
    return new Promise((done) => {
      const input = document.createElement("input");
      input.type = "file"; input.accept = "image/*"; input.hidden = true;
      const end = (v) => { input.remove(); done(v); };
      input.addEventListener("cancel", () => end(null));
      input.addEventListener("change", async () => {
        const file = input.files[0];
        try { const img = file ? await Photo.shrink(file) : null; if (img) Photo.keep(mode, id, img); end(img); }
        catch (e) { alert("이 사진은 열 수 없어요. 다른 사진을 골라주세요."); end(null); }
      });
      document.body.appendChild(input); input.click();
    });
  },
  shrink(file) {
    return new Promise((done, fail) => {
      const url = URL.createObjectURL(file), img = new Image();
      img.onload = () => {
        const k = Math.min(1, 800 / img.naturalWidth, 1200 / img.naturalHeight), c = document.createElement("canvas");
        c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
        const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url); done(c.toDataURL("image/jpeg", .82));
      };
      img.onerror = () => { URL.revokeObjectURL(url); fail(new Error("사진을 열 수 없음")); };
      img.src = url;
    });
  }
};
document.addEventListener("DOMContentLoaded", () => Photo.load());
