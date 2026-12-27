// [팀원 1 전용] 안개 지도. 실제 지도가 아니라 그림이며, 장소 위치도 연출용입니다.
const SPOTS = [[52, 236], [138, 116], [252, 200], [322, 88]]; // 출발점, 1, 2, 3번째 장소
const WALKS = ["M52 236C50 170 90 130 138 116", "M138 116C190 100 200 190 252 200", "M252 200C310 205 280 110 322 88"];
const CITY = `<rect width="390" height="300" fill="#CFE6D2"/>
  <path d="M-10 268C60 232 120 292 200 262S330 226 400 252V310H-10Z" fill="#7FBFE3"/>
  <g fill="#86BE8E"><rect x="86" y="62" width="96" height="74" rx="14"/><rect x="288" y="128" width="84" height="66" rx="14"/><rect x="214" y="22" width="60" height="48" rx="12"/></g>
  <g stroke="#fff" fill="none" stroke-linecap="round"><path stroke-width="11" d="M-10 156H400M200 -10V310"/><path stroke-width="6" d="M52 -10V310M284 -10V310M-10 44H400M-10 214H400M112 156V310"/></g>`;

// at: 지금까지 도착한 장소 수(0~3), moving: 방금 도착했으면 true, open: 전부 공개("all"이면 안개 없음)
function fogMap(at, moving, open) {
  const seen = open ? 3 : at;
  const last = (i) => (moving && i === seen - 1 ? " fresh" : "");
  const holes = SPOTS.slice(0, seen + 1).map(([x, y], i) => `<circle class="hole${last(i - 1)}" cx="${x}" cy="${y}" r="54"/>`).join("")
    + WALKS.slice(0, seen).map((d, i) => `<path class="path${last(i)}" pathLength="1" d="${d}"/>`).join("");
  const marks = SPOTS.map(([x, y], i) => {
    if (i === at) return `<circle class="me" cx="${x}" cy="${y}" r="12"/>`;
    if (i === 0) return `<circle cx="${x}" cy="${y}" r="7" fill="#18344A"/>`;
    const known = i <= seen;
    return `<g class="${known ? "known" : "hidden"}"><circle cx="${x}" cy="${y}" r="19"/><text x="${x}" y="${y + 8}">${known ? i : "?"}</text></g>`;
  }).join("");
  const fog = open === "all" ? "" : `<rect width="390" height="300" fill="#18344A" opacity=".93"/><g mask="url(#clear)">${CITY}</g>`;
  return `<svg class="map" viewBox="0 0 390 300" preserveAspectRatio="xMidYMid slice" role="img" aria-label="세 곳 중 ${seen}곳이 공개된 지도">
    <defs><filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="9"/></filter>
    <mask id="clear" maskUnits="userSpaceOnUse" x="0" y="0" width="390" height="300"><g filter="url(#soft)">${holes}</g></mask></defs>
    ${CITY}${fog}
    <g class="route">${WALKS.map((d) => `<path d="${d}"/>`).join("")}</g>${marks}</svg>`;
}

// 첫 화면 표지: 안개 낀 등고선 지도 위를 둥근 빛이 돌아다님. 실제 지형이 아니라 연출용 그림입니다.
let coverCache = "";
function coverArt() {
  if (!coverCache) {
    // 산 하나의 등고선을 바깥에서 안쪽으로 그림
    const hill = (cx, cy, size, turn) => Array.from({ length: 11 }, (_, k) => {
      const r = size * (1 - k / 11.5);
      return "M" + Array.from({ length: 72 }, (_, i) => {
        const a = i / 72 * Math.PI * 2, w = r * (1 + .16 * Math.sin(2 * a + turn + k * .08) + .08 * Math.sin(3 * a - turn) + .035 * Math.sin(7 * a + k * .3));
        return (cx + Math.cos(a) * w).toFixed(1) + " " + (cy + Math.sin(a) * w * .82).toFixed(1);
      }).join("L") + "Z";
    }).join("");
    const land = `<path class="land" d="${hill(130, 150, 190, .6)}${hill(306, 262, 170, 2.4)}${hill(40, 372, 120, 4)}${hill(352, 40, 110, 1.2)}"/>`;
    const river = `<path d="M-20 318C70 262 118 330 196 286S330 186 440 214" fill="none" stroke="#7FBFE3" stroke-width="16" stroke-linecap="round"/>`;
    const spots = [[158, 148], [232, 214], [288, 126]];
    coverCache = `<defs><radialGradient id="glow"><stop offset=".62" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
      <mask id="lamp" maskUnits="userSpaceOnUse" x="-100" y="-100" width="600" height="600"><circle class="lamp" r="66" fill="url(#glow)"/></mask></defs>
      <rect x="-100" y="-100" width="600" height="600" fill="#0F2233"/>${land}
      <g class="open" mask="url(#lamp)"><rect x="-100" y="-100" width="600" height="600" fill="#CFE6D2"/>${river}${land}</g>
      <path class="trail" d="M112 238C108 196 124 160 158 148S196 216 232 214 262 140 288 126"/><circle cx="112" cy="238" r="6" fill="#FF7A59" stroke="#F6F0E2" stroke-width="2.5"/>
      ${spots.map(([x, y]) => `<g class="spot"><circle cx="${x}" cy="${y}" r="13"/><text x="${x}" y="${y + 5.5}">?</text></g>`).join("")}`;
  }
  // 버튼을 눌러 화면을 다시 그려도 빛의 위치가 이어지게 함
  return `<svg class="cover-art" style="--t:-${(performance.now() / 1000 % 18).toFixed(2)}s" viewBox="0 72 360 330" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${coverCache}</svg>`;
}
