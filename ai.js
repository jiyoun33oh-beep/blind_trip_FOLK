// [팀원 3 전용] 직접 쓴 말을 AI로 이해하기
// 다 만들면 ready를 true로 바꾸세요. API 키는 절대 이 파일에 쓰지 마세요. 서버에만 둡니다.
const AI = {
  ready: false,
  url: "", // Vercel 배포 주소. 예: https://내프로젝트.vercel.app/api/understand
  // "발 아프고 추워" → "비 와", "힘들어", "배고파" 중 하나. 해당하지 않으면 null.
  // 오류가 나거나 4초를 넘기면 앱이 알아서 기존 단어 찾기 방식으로 처리합니다.
  async understand(text) {
    if (!this.url) throw new Error("AI 서버 주소가 없습니다.");
    const res = await fetch(this.url, { method: "POST", body: JSON.stringify({ text: text.trim().slice(0, 100) }), signal: AbortSignal.timeout(4000) });
    if (!res.ok) throw new Error("AI 서버 오류 " + res.status);
    const { mood } = await res.json();
    return ["비 와", "힘들어", "배고파"].includes(mood) ? mood : null;
  }
};
