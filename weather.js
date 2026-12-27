// [현희님 담당] 첫 티켓 추첨 시 여행 시간대의 비·눈 예보를 반영한다.
const Weather = {
  ready: false,

  async request(params) {
    const url = new URL("https://api.open-meteo.com/v1/forecast");
    url.search = new URLSearchParams({ ...params, timezone: "Asia/Seoul" });
    const response = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!response.ok) throw new Error("Open-Meteo 요청 실패");
    return response.json();
  },

  // 도시 ID별 한국 시각 예보. 1박 2일이면 endDate에 다음 날을 전달한다.
  // rain, showers는 mm, snowfall은 cm, probability는 % 단위다.
  async forecast(regions, date, endDate = date) {
    if (!Array.isArray(regions) || !regions.length ||
        ![date, endDate].every(day => /^\d{4}-\d{2}-\d{2}$/.test(day)) || endDate < date) return null;
    const stations = regions.map(region => region.station);
    if (stations.some(p => !p || !Number.isFinite(p.lat) || !Number.isFinite(p.lng))) return null;
    try {
      const data = await this.request({
        latitude: stations.map(p => p.lat).join(","),
        longitude: stations.map(p => p.lng).join(","),
        hourly: "rain,showers,snowfall,precipitation_probability",
        start_date: date, end_date: endDate
      });
      const results = Array.isArray(data) ? data : [data];
      if (results.length !== regions.length) return null;
      const forecasts = {};
      for (const [index, region] of regions.entries()) {
        const hourly = results[index].hourly;
        if (!hourly?.time?.length) return null;
        forecasts[region.id] = hourly.time.map((time, i) => {
          const rain = hourly.rain[i], showers = hourly.showers[i], snowfall = hourly.snowfall[i];
          const probability = hourly.precipitation_probability?.[i] ?? null;
          if (![rain, showers, snowfall].every(Number.isFinite)) throw new Error("예보 누락");
          return { time, rain, showers, snowfall, probability, wet: rain + showers > 0 || snowfall > 0 };
        });
      }
      return forecasts;
    } catch {
      return null;
    }
  },

  // 여행 중 자동 조회는 사용하지 않는다. 기존 호출 규약은 유지한다.
  async raining(pos, demo) {
    return demo === true;
  },

  // 한국 시각의 시간별 예보를 여행 시작일부터 분 단위로 읽는다.
  // legs()의 도착 시각과 이동 시간을 사용해 숙박 중인 시간은 제외한다.
  exposure(c, route, hours) {
    let outdoor = 0, travelMinutes = 0;
    const wetMinutes = (start, end) => {
      let total = 0;
      for (let minute = start; minute < end;) {
        const hour = Math.floor(minute / 60);
        const until = Math.min(end, (hour + 1) * 60);
        if (hours[hour].wet) total += until - minute;
        minute = until;
      }
      return total;
    };
    const startDate = Date.parse(c.date + "T00:00Z");
    for (const move of legs(c, route).moves) {
      // when은 한국 현지 시각 문자열이므로 날짜 간 차이만 UTC 기준으로 계산한다.
      const at = (Date.parse(move.when + "Z") - startDate) / 60000;
      travelMinutes += wetMinutes(at - move.min, at);
      const place = route.find(p => p.lat === move.to.lat && p.lng === move.to.lng && p.name === move.to.name);
      if (place && !place.indoor) outdoor += wetMinutes(at, at + stay(place, c));
    }
    return { outdoor, travelMinutes };
  },

  // cities는 draw.js에서 예산·영업시간·휴무일 조건을 통과한 도시별 코스 목록이다.
  // 예보 누락이나 강수가 없는 경우 기존 추첨을 그대로 사용하도록 원본을 돌려준다.
  async plan(c, cities) {
    const eligible = cities.filter(routes => routes.length);
    if (!eligible.length) return cities;
    const regions = eligible.map(routes => regionOf(routes[0]));
    const overnight = c.time === "1박 2일";
    const end = overnight
      ? new Date(Date.parse(c.date + "T00:00:00Z") + 86400000).toISOString().slice(0, 10)
      : c.date;
    const forecasts = await this.forecast(regions, c.date, end);
    const count = overnight ? 48 : 24;
    if (!forecasts || regions.some(region => forecasts[region.id]?.length !== count)) return cities;
    let minimum = Infinity, hasRain = false;
    const best = eligible.map(() => []);
    for (const [index, routes] of eligible.entries()) {
      const hours = forecasts[regions[index].id];
      for (const route of routes) {
        const { outdoor, travelMinutes } = this.exposure(c, route, hours);
        const score = outdoor + travelMinutes;
        if (score > 0) hasRain = true;
        if (score < minimum) {
          minimum = score;
          for (const matches of best) matches.length = 0;
        }
        if (score === minimum) best[index].push(route);
      }
    }
    return hasRain ? best.filter(routes => routes.length) : cities;
  }
};
