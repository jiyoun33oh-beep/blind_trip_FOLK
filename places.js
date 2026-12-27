// [팀원 4 전용] 장소 데이터. 직접 확인한 곳은 checked를 true로 바꾸세요.
// lat/lng: 대략적인 위치(지도 앱에서 확인 후 수정), closed: 쉬는 요일(0=일, 1=월)
// 식당과 카페는 가게를 정하지 않고 골목만 알려줍니다. 가게를 고르는 것까지가 도전입니다.
const START = { name: "왕십리역", lat: 37.5613, lng: 127.0380 };
const PLACES = [
  { id: 1, name: "서울숲", lat: 37.5444, lng: 127.0374, hint: "도시 한가운데, 흙길이 있는 곳", mission: "지도를 끄고 마음에 드는 길로 10분 걸어보기", talk: "산책하는 사람에게 좋아하는 길 물어보기", cost: 0, minutes: 50, open: 0, close: 24, closed: [], indoor: false, rest: false, tags: ["자연", "사진"], avoid: ["야외", "오래 걷기"], checked: false },
  { id: 2, name: "뚝섬한강공원", lat: 37.5300, lng: 127.0680, hint: "도시에서 가장 넓은 빈자리", mission: "처음 보는 풍경 하나를 글로 남기기", talk: "사진 찍는 사람에게 한 장 부탁하기", cost: 0, minutes: 40, open: 0, close: 24, closed: [], indoor: false, rest: true, tags: ["자연", "사진"], avoid: ["야외"], checked: false },
  { id: 3, name: "살곶이다리", lat: 37.5557, lng: 127.0466, hint: "아주 오래전부터 사람들이 건너던 곳", mission: "가장 닳은 돌을 찾아 그 위에 서보기", talk: "지나가는 사람에게 다리 이름 아는지 묻기", cost: 0, minutes: 30, open: 0, close: 24, closed: [], indoor: false, rest: false, tags: ["사진", "오래된 골목"], avoid: ["야외"], checked: false },
  { id: 4, name: "응봉산 팔각정", lat: 37.5484, lng: 127.0297, hint: "지나온 길이 작아지는 곳", mission: "오늘 걸은 길을 눈으로 찾아보기", talk: "옆 사람에게 저 건물이 뭔지 묻기", cost: 0, minutes: 40, open: 0, close: 24, closed: [], indoor: false, rest: true, tags: ["자연", "사진"], avoid: ["야외", "높은 곳", "오래 걷기"], checked: false },
  { id: 5, name: "청계천박물관", lat: 37.5706, lng: 127.0341, hint: "물길의 옛날이야기가 있는 곳", mission: "설명을 읽기 전에 전시물에 제목 붙여보기", talk: "안내하는 분에게 좋아하는 전시 묻기", cost: 0, minutes: 50, open: 9, close: 18, closed: [1], indoor: true, rest: true, tags: ["책과 전시"], avoid: [], checked: false },
  { id: 6, name: "성동책마루", lat: 37.5634, lng: 127.0369, hint: "책이 천장까지 닿는 곳", mission: "제목만 보고 한 권 골라 첫 장 읽기", talk: "직원에게 자리 잘 보이는 곳 추천받기", cost: 0, minutes: 40, open: 9, close: 21, closed: [], indoor: true, rest: true, tags: ["책과 전시"], avoid: [], checked: false },
  { id: 7, name: "서울새활용플라자", lat: 37.5588, lng: 127.0598, hint: "버려진 것이 다시 태어나는 곳", mission: "원래 무엇이었는지 맞혀볼 물건 하나 고르기", talk: "직원에게 가장 신기한 물건 묻기", cost: 0, minutes: 50, open: 10, close: 18, closed: [0, 6], indoor: true, rest: true, tags: ["손으로 체험", "책과 전시"], avoid: [], checked: false },
  { id: 8, name: "성수 연무장길 카페", lat: 37.5424, lng: 127.0561, hint: "공장이 있던 길, 이제는 의자가 많은 곳", mission: "검색하지 않고 처음 끌린 카페에 들어가기", talk: "직원에게 가장 특이한 메뉴 묻기", cost: 7000, minutes: 40, open: 11, close: 21, closed: [], indoor: true, rest: true, tags: ["먹거리", "오래된 골목"], avoid: ["사람 많은 곳"], checked: false },
  { id: 9, name: "뚝도시장", lat: 37.5385, lng: 127.0548, hint: "가장 시끄러운 골목", mission: "이름 모르는 음식 하나 사보기", talk: "상인에게 제철 음식 묻기", cost: 10000, minutes: 40, open: 10, close: 20, closed: [], indoor: false, rest: false, tags: ["먹거리", "오래된 골목"], avoid: ["사람 많은 곳", "야외"], checked: false },
  { id: 10, name: "한양대 앞 먹자골목", lat: 37.5587, lng: 127.0405, hint: "문을 열면 따뜻한 김이 나는 곳", mission: "간판만 보고 들어가 안 먹어본 메뉴 고르기", talk: "사장님에게 추천 메뉴 묻기", cost: 10000, minutes: 40, open: 11, close: 21, closed: [], indoor: true, rest: true, tags: ["먹거리"], avoid: [], checked: false },
  { id: 11, name: "한양대학교박물관", lat: 37.5575, lng: 127.0429, hint: "한 층 올라갈 때마다 시간이 거꾸로 가는 곳", mission: "지금 우리 집에도 있을 법한 물건 하나 찾기", talk: "안내하는 분에게 가장 오래된 물건 묻기", cost: 0, minutes: 40, open: 10, close: 17, closed: [0], indoor: true, rest: true, tags: ["책과 전시"], avoid: [], checked: false },
  { id: 12, name: "수도박물관", lat: 37.5400, lng: 127.0440, hint: "매일 만나지만 고향은 몰랐던 것의 고향", mission: "가장 오래돼 보이는 벽돌 찾아보기", talk: "안내하는 분에게 이 건물의 나이 묻기", cost: 0, minutes: 40, open: 9, close: 18, closed: [1], indoor: true, rest: true, tags: ["책과 전시", "사진"], avoid: [], checked: false },
  { id: 13, name: "서울숲 곤충식물원", lat: 37.5455, lng: 127.0385, hint: "겨울에도 여름 냄새가 나는 곳", mission: "처음 보는 잎 하나를 골라 이름 지어주기", talk: "옆 사람에게 가장 신기한 생물 묻기", cost: 0, minutes: 40, open: 11, close: 16, closed: [1], indoor: true, rest: true, tags: ["자연", "사진"], avoid: [], checked: false },
  { id: 14, name: "청계천 판잣집 테마존", lat: 37.5701, lng: 127.0349, hint: "나무 조각을 이어 하루를 살던 곳", mission: "밖에서 본 모습과 안의 모습이 가장 다른 점 찾기", talk: "안내하는 분에게 예전 이 동네 모습 묻기", cost: 0, minutes: 30, open: 10, close: 18, closed: [1], indoor: true, rest: false, tags: ["책과 전시", "오래된 골목"], avoid: [], checked: false },
  { id: 15, name: "답십리 고미술상가", lat: 37.5672, lng: 127.0545, hint: "누군가의 옛날이 새 주인을 기다리는 곳", mission: "쓰임새를 모르는 물건 하나 찾아 맞혀보기", talk: "상인에게 이 물건은 어디에 썼는지 묻기", cost: 0, minutes: 50, open: 10, close: 18, closed: [0], indoor: true, rest: false, tags: ["오래된 골목", "사진"], avoid: [], checked: false },
  { id: 16, name: "송정제방길", lat: 37.5515, lng: 127.0475, hint: "물과 동네 사이로 난 긴 길", mission: "의자 하나를 골라 5분 동안 소리만 듣기", talk: "산책하는 사람에게 좋아하는 계절 묻기", cost: 0, minutes: 40, open: 0, close: 24, closed: [], indoor: false, rest: true, tags: ["자연", "사진"], avoid: ["야외", "오래 걷기"], checked: false },
  { id: 17, name: "마장동 먹자골목", lat: 37.5705, lng: 127.0400, hint: "붉은 불빛 아래 저녁이 익어가는 곳", mission: "이름을 처음 듣는 부위 하나 골라보기", talk: "사장님에게 가장 자신 있는 메뉴 묻기", cost: 20000, minutes: 60, open: 11, close: 21, closed: [], indoor: true, rest: true, tags: ["먹거리", "오래된 골목"], avoid: [], checked: false },
  { id: 18, name: "성수 구두테마공원", lat: 37.5432, lng: 127.0560, hint: "발을 위해 평생 손을 쓴 사람들의 동네", mission: "공원 안에서 신발 모양을 모두 찾아보기", talk: "옆 사람에게 가장 오래 신은 신발 묻기", cost: 0, minutes: 30, open: 0, close: 24, closed: [], indoor: false, rest: true, tags: ["오래된 골목", "사진"], avoid: ["야외"], checked: false },
  { id: 19, name: "뚝섬 자벌레 한강플플", lat: 37.5305, lng: 127.0668, hint: "기어가는 벌레의 뱃속에서 노는 곳", mission: "창밖 풍경이 가장 좋은 자리 찾기", talk: "직원에게 가장 인기 있는 놀이 묻기", cost: 0, minutes: 50, open: 10, close: 19, closed: [1], indoor: true, rest: true, tags: ["손으로 체험", "사진"], avoid: [], checked: false },
  { id: 20, name: "성수동 공방 골목", lat: 37.5440, lng: 127.0525, hint: "빈손으로 들어가 하나를 들고 나오는 곳", mission: "해본 적 없는 만들기 하나 골라보기", talk: "공방 주인에게 첫 작품 이야기 묻기", cost: 25000, minutes: 70, open: 12, close: 19, closed: [], indoor: true, rest: true, tags: ["손으로 체험"], avoid: [], checked: false }
];
// 새 구역에 처음 들어가면 나오는 미션. 여행 중에는 구역 이름을 숨깁니다(목적지 힌트가 되므로).
const ZONES = [
  { id: "wang", name: "왕십리", lat: 37.5613, lng: 127.0380, mission: "이 동네에서 가장 오래된 간판 찾기" },
  { id: "salgoji", name: "살곶이", lat: 37.5557, lng: 127.0475, mission: "물소리가 가장 크게 들리는 자리 찾기" },
  { id: "eungbong", name: "응봉", lat: 37.5490, lng: 127.0300, mission: "가장 가파른 계단 찾기" },
  { id: "forest", name: "서울숲", lat: 37.5444, lng: 127.0385, mission: "나무 이름표 하나 읽어보기" },
  { id: "seongsu", name: "성수", lat: 37.5430, lng: 127.0560, mission: "빨간 벽돌 건물 하나 찾기" },
  { id: "ttukseom", name: "뚝섬", lat: 37.5315, lng: 127.0670, mission: "강 건너 가장 높은 건물 찾기" },
  { id: "majang", name: "마장", lat: 37.5690, lng: 127.0375, mission: "이름이 재미있는 가게 찾기" },
  { id: "yongdap", name: "용답", lat: 37.5600, lng: 127.0580, mission: "골목에서 가장 큰 화분 찾기" }
];
const ZONE_RADIUS = 450; // m
