// [팀원 3 전용] 직접 쓴 말을 AI로 이해하기
// 다 만들면 ready를 true로 바꾸세요. API 키는 절대 이 파일에 쓰지 마세요. 서버에만 둡니다.
const AI = {
  ready: false,
  // "발 아프고 추워" → "비 와", "힘들어", "배고파" 중 하나. 해당하지 않으면 null.
  // 오류가 나거나 4초를 넘기면 앱이 알아서 기존 단어 찾기 방식으로 처리합니다.
  async understand(text) { return null; }
};
