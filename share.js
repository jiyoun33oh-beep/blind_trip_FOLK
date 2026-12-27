// [팀원 2 전용] 발견 기록을 이미지 한 장(1080x1350)으로 저장
const Share = {
  ready: true,
  W: 1080, H: 1350, INK: "#18242E", FOG: "#18344A", MINT: "#CFE6D2", CORAL: "#FF7A59", PEACH: "#FFB199",

  // trip = { day, rate, places: [{ name, note, photo, surprise }] }
  async save(trip) {
    const canvas = await this.paint(trip);
    const blob = await new Promise((ok) => canvas.toBlob(ok, "image/png"));
    if (!blob) throw new Error("이미지를 만들지 못함");
    const name = "blind-trip.png", file = new File([blob], name, { type: "image/png" });
    const phone = matchMedia("(pointer: coarse)").matches;
    if (phone && navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file] }); return "이미지를 내보냈어요"; }
      catch (e) { if (e.name === "AbortError") return "이미지로 저장하기"; }
    }
    if (phone) { this.preview(canvas.toDataURL("image/png")); return "이미지 다시 보기"; }
    const a = document.createElement("a"), url = URL.createObjectURL(blob);
    a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    return "이미지를 저장했어요";
  },

  // 공유 창이 없는 브라우저(카카오톡 안 등): 이미지를 띄워 길게 눌러 저장
  preview(src) {
    const box = document.createElement("div");
    box.setAttribute("role", "dialog"); box.setAttribute("aria-label", "저장할 이미지");
    box.style.cssText = "position:fixed;inset:0;z-index:10;background:#10273A;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:20px";
    const text = document.createElement("p"); text.textContent = "이미지를 길게 눌러 저장하세요.";
    const img = document.createElement("img"); img.src = src; img.alt = "발견 기록 이미지"; img.style.cssText = "max-width:100%;max-height:74vh;border-radius:16px";
    const close = document.createElement("button"); close.className = "chip"; close.textContent = "닫기"; close.onclick = () => box.remove();
    box.append(text, img, close); document.body.appendChild(box); close.focus();
  },

  async paint(trip) {
    const c = document.createElement("canvas"); c.width = this.W; c.height = this.H;
    const x = c.getContext("2d"), all = "모르는채로세곳을열었어요BLINDTRIP0123456789개척률%의외의곳말없이지나온" + trip.day + trip.places.map((p) => p.name + p.note).join("");
    if (document.fonts) await Promise.race([Promise.all([document.fonts.load("60px 'Do Hyeon'", all), document.fonts.load("500 32px 'IBM Plex Sans KR'", all)]).catch(() => {}), new Promise((ok) => setTimeout(ok, 2500))]);
    const photos = await Promise.all(trip.places.map((p) => (p.photo ? this.load(p.photo) : null)));
    x.fillStyle = this.FOG; x.fillRect(0, 0, this.W, this.H); x.textBaseline = "alphabetic";

    // 제목
    x.font = "44px 'Do Hyeon', sans-serif"; x.fillStyle = this.PEACH; x.fillText("BLIND", 72, 104);
    const w = x.measureText("BLIND ").width; x.fillStyle = "#fff"; x.fillText("TRIP", 72 + w, 104);
    x.textAlign = "right"; x.fillText(trip.day, this.W - 72, 104); x.textAlign = "left";
    x.font = "100px 'Do Hyeon', sans-serif"; x.fillText("모르는 채로", 72, 216); x.fillText("세 곳을 열었어요", 72, 318);
    this.map(x, 350, 424);

    // 장소 세 곳
    trip.places.forEach((p, i) => {
      const y = 806 + i * 160, img = photos[i], right = this.W - 72 - (img ? 164 : 0);
      if (i) { x.strokeStyle = "#7F98AA"; x.lineWidth = 3; x.setLineDash([3, 9]); x.beginPath(); x.moveTo(72, y - 11); x.lineTo(this.W - 72, y - 11); x.stroke(); x.setLineDash([]); }
      this.dot(x, 100, y + 38, i + 1, 28);
      x.textAlign = "left"; x.fillStyle = "#fff"; x.font = "46px 'Do Hyeon', sans-serif";
      const tagW = p.surprise ? 150 : 0, name = this.lines(x, p.name, right - 150 - tagW, 1)[0]; x.fillText(name, 150, y + 54);
      if (p.surprise) {
        const tx = 150 + x.measureText(name).width + 20; this.round(x, tx, y + 18, 130, 42, 21); x.fillStyle = this.MINT; x.fill();
        x.fillStyle = this.INK; x.font = "700 24px 'IBM Plex Sans KR', sans-serif"; x.textAlign = "center"; x.fillText("의외의 곳", tx + 65, y + 47); x.textAlign = "left";
      }
      x.fillStyle = "#fff"; x.font = "500 31px 'IBM Plex Sans KR', sans-serif";
      this.lines(x, (p.note || "").trim() || "말없이 지나온 곳", right - 150, 2).forEach((t, n) => x.fillText(t, 150, y + 98 + n * 41));
      if (img) {
        const s = Math.min(img.naturalWidth, img.naturalHeight); x.save(); this.round(x, this.W - 72 - 138, y, 138, 138, 22); x.clip();
        x.drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) / 2, s, s, this.W - 72 - 142, y, 142, 142); x.restore();
      }
    });
    x.fillStyle = this.PEACH; x.font = "700 30px 'IBM Plex Sans KR', sans-serif"; x.fillText("개척률 " + trip.rate + "%", 72, 1312);
    return c;
  },

  // 앱의 안개 지도(map.js)와 같은 그림
  map(x, top, height) {
    const k = this.W / 390, shift = -68, // 지도에서 장소 세 곳이 모두 보이는 높이
       layer = document.createElement("canvas"); layer.width = this.W; layer.height = height;
    const f = layer.getContext("2d"), P = (d) => new Path2D(d);
    const city = (g) => {
      g.fillStyle = this.MINT; g.fillRect(0, 0, 390, 300);
      g.fillStyle = "#7FBFE3"; g.fill(P("M-10 268C60 232 120 292 200 262S330 226 400 252V310H-10Z"));
      g.fillStyle = "#86BE8E"; [[86, 62, 96, 74], [288, 128, 84, 66], [214, 22, 60, 48]].forEach((r) => { this.round(g, ...r, 13); g.fill(); });
      g.strokeStyle = "#fff"; g.lineWidth = 11; g.stroke(P("M-10 156H400M200 -10V310")); g.lineWidth = 6; g.stroke(P("M52 -10V310M284 -10V310M-10 44H400M-10 214H400M112 156V310"));
    };
    x.save(); x.beginPath(); x.rect(0, top, this.W, height); x.clip(); x.translate(0, top); x.scale(k, k); x.translate(0, shift); city(x); x.restore();
    f.fillStyle = "rgba(24,52,74,.94)"; f.fillRect(0, 0, this.W, height); f.scale(k, k); f.translate(0, shift);
    f.globalCompositeOperation = "destination-out"; f.lineCap = "round"; f.lineJoin = "round"; f.strokeStyle = "rgba(0,0,0,.07)";
    for (let n = 92; n >= 44; n -= 1.2) { f.lineWidth = n; WALKS.forEach((d) => f.stroke(P(d))); }
    x.drawImage(layer, 0, top);
    x.save(); x.beginPath(); x.rect(0, top, this.W, height); x.clip(); x.translate(0, top); x.scale(k, k); x.translate(0, shift);
    x.strokeStyle = this.CORAL; x.lineWidth = 3; x.lineCap = "round"; x.setLineDash([.5, 9]); WALKS.forEach((d) => x.stroke(P(d))); x.setLineDash([]);
    SPOTS.forEach(([a, b], i) => { if (i) this.dot(x, a, b, i, 16); else { x.fillStyle = this.INK; x.beginPath(); x.arc(a, b, 7, 0, 7); x.fill(); } });
    x.restore();
  },
  dot(x, a, b, n, r) {
    x.fillStyle = this.CORAL; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill();
    x.fillStyle = this.INK; x.font = r * 1.3 + "px 'Do Hyeon', sans-serif"; x.textAlign = "center"; x.fillText(n, a, b + r * .45); x.textAlign = "left";
  },
  round(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); },
  load(src) { return new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; }); },
  // 띄어쓰기에서 줄을 바꾸고, 넘치면 말줄임표로 줄임
  lines(x, text, max, count) {
    const out = [""]; let cut = false;
    for (const word of text.split(/\s+/)) {
      const now = out[out.length - 1], next = now ? now + " " + word : word;
      if (x.measureText(next).width <= max) { out[out.length - 1] = next; continue; }
      if (now) out.push("");
      for (const ch of word) { if (out[out.length - 1] && x.measureText(out[out.length - 1] + ch).width > max) out.push(""); out[out.length - 1] += ch; }
    }
    if (out.length > count) { out.length = count; cut = true; }
    if (cut) { let t = out[count - 1]; while (t && x.measureText(t + "…").width > max) t = t.slice(0, -1); out[count - 1] = t + "…"; }
    return out;
  }
};
