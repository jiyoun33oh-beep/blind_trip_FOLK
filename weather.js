// [팀원 5 전용] 비가 오는지 확인
// 다 만들면 ready를 true로 바꾸세요. 비가 오고 다음 장소가 야외이면 앱이 실내로 바꾸자고 제안합니다.
const Weather = {
  ready: false,
  // pos = { lat, lng }, demo = 시연 모드이면 true. 비가 오면 true, 아니면 false를 돌려주세요.
  async raining(pos, demo) { return false; }
};
