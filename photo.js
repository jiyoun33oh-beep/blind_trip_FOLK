// [팀원 2 전용] 도전 사진 인증
// 사진은 이 브라우저 안에서만 쓰고 어디에도 올리지 않습니다. 새로고침하면 사라집니다.
const Photo = {
  ready: true,
  // 사진을 찍거나 고르면 가로 800px 이하 JPEG data URL을, 취소하면 null을 돌려줌
  pick() {
    return new Promise((done) => {
      const input = document.createElement("input");
      input.type = "file"; input.accept = "image/*"; input.hidden = true;
      const end = (v) => { input.remove(); done(v); };
      input.addEventListener("cancel", () => end(null));
      input.addEventListener("change", async () => {
        const file = input.files[0];
        try { end(file ? await Photo.shrink(file) : null); }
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
