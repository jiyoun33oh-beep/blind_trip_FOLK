// [팀원 5 전용] 친구와 같은 여행 하기
// 다 만들면 ready를 true로 바꾸세요. 티켓 화면에 버튼이 자동으로 나타납니다.
const Together = {
  ready: false,
  // trip = { ids: [1, 5, 8], c: { date, start, time, budget, pace } }
  // trip을 담은 링크를 만들어 공유하거나 복사하고, 안내 문장을 돌려주세요. 장소 이름은 링크에 넣지 마세요.
  async send(trip) { return "아직 만드는 중이에요."; },
  // 지금 열린 주소에 여행이 담겨 있으면 send와 같은 모양의 trip을, 없으면 null을 돌려주세요.
  read() { return null; }
};
