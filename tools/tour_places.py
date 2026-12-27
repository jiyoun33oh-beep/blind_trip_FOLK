# [팀원 4 전용] 관광공사 TourAPI에서 도시 하나의 장소 후보와 이용시간, 쉬는 날, 요금 원문을 받습니다.
# 실행: python tools/tour_places.py gangneung 저장할폴더   (키: blind_trip/.env의 TOUR_API_KEY, 개발용 한도 하루 1,000건)
# 폴더에 raw.json이 있으면 API를 다시 부르지 않습니다. open, close, closed는 참고용 해석이므로 원문과 꼭 비교하세요.
# places.js는 고치지 않습니다. 결과를 보고 사람이 골라 넣습니다.
import concurrent.futures as cf, html, json, math, pathlib, re, sys, time, urllib.parse, urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
BASE = "https://apis.data.go.kr/B551011/KorService2/"
# 종류: (이름, 이용시간, 쉬는 날, 요금). 특정 가게를 넣지 않으므로 음식점(39)은 받지 않음
TYPES = {"12": ("관광지", "usetime", "restdate", ""), "14": ("문화시설", "usetimeculture", "restdateculture", "usefee"),
         "28": ("레포츠", "usetimeleports", "restdateleports", "usefeeleports"), "38": ("쇼핑", "opentime", "restdateshopping", "")}
RADIUS = 7000  # 기존 장소들의 한가운데에서 거리(m)
SKIP = r"화장실|주차장|터미널|휴게소|면세|올리브영|다이소|골프|호텔|리조트|캠핑|camp|체육|볼링|스쿼시|빙상|인라인|축구|하키|복지관|노인회|농산물|사우나|교육문화관|문화원$|키즈"
DAYS = "일월화수목금토"
T = r"(\d{1,2}):(\d{2})"
RANGE = T + r"\s*[~\-–∼～]\s*" + T


def call(key, name, **params):
    q = urllib.parse.urlencode({"serviceKey": key, "MobileOS": "ETC", "MobileApp": "BlindTrip", "_type": "json", **params})
    why = ""
    for attempt in range(3):
        try:
            with urllib.request.urlopen(BASE + name + "?" + q, timeout=15) as r:
                res = json.loads(r.read().decode("utf-8"))["response"]
            if res["header"]["resultCode"] != "0000":
                raise ValueError(res["header"]["resultMsg"])
            return res["body"]["items"]["item"] if res["body"].get("items") else []
        except (OSError, ValueError, KeyError) as e:
            if getattr(e, "code", 0) == 429:
                sys.exit("하루 1,000건 한도에 닿았습니다. 내일 같은 명령을 다시 실행하면 이어서 받습니다.")
            why = type(e).__name__ + " " + str(getattr(e, "code", ""))  # 주소에는 키가 있으므로 출력하지 않음
            time.sleep(1 + attempt)
    raise RuntimeError(name + " 실패: " + why)


def clean(t):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", t or ""))).strip()


num = lambda h, m: int(h) + int(m) / 60


# 이용시간 문장 → {open, close, last(마지막 입장·주문), breaks}. 요일·계절별로 다르면 모두 겹치는 시간만. 애매하면 None
def hours(t):
    t = re.sub(r"※.*?(?=(?:\s-\s|\[)|$)", " ", t)
    if not re.search(T, t):
        return {"open": 0, "close": 24} if re.search(r"상시|24시간|종일", t) else None
    if any(not re.search(r"월|요일|평일|주말|절기|공휴일|매일|운영|이용|영업|관람", b) for b in re.findall(r"\[([^\]]+)\]", t)):
        return None  # 시설마다 시간이 다름
    breaks = []

    def rest(m):
        x = list(map(int, re.search(RANGE, m[0]).groups()))
        breaks.append([num(*x[:2]), num(*x[2:])])
        return " "
    word = r"(?:브레이크\s*타임|준비\s*시간|휴게\s*시간|휴식\s*시간|점심\s*시간)"
    t = re.sub(word + r"\s*:?\s*" + RANGE, rest, t)
    t = re.sub(RANGE + r"\s*" + word, rest, t)
    last = []
    for m in re.finditer(r"(?:마감|마지막\s*(?:주문|입장)|라스트\s*오더|주문\s*마감)[^\d]{0,6}((?:" + T + r"[\s,/]*)+)", t):
        last += [num(*x) for x in re.findall(T, m[1])][-1:]
    t = re.sub(r"(?:입장|매표|발권|식사|주문|배달|접수)?\s*(?:마감|마지막\s*(?:주문|입장)|라스트\s*오더)[^\d]{0,6}(?:" + T + r"[\s,/]*)+", " ", t)
    spans = re.findall(RANGE, t)
    if not spans or len(re.findall(T, t)) != 2 * len(spans):
        return None
    a = max(num(x[0], x[1]) for x in spans)
    b = min(num(x[2], x[3]) if num(x[2], x[3]) > num(x[0], x[1]) else 24 for x in spans)
    if b - a < 3 or b > 24:
        return None  # 오타이거나 겹치는 시간이 너무 짧음
    out = {"open": round(a, 2), "close": round(b, 2)}
    if last and a < min(last) < b:
        out["last"] = round(min(last), 2)
    if breaks:
        out["breaks"] = sorted({tuple(round(v, 2) for v in x) for x in breaks})
    return out


# 쉬는 날 문장 → 쉬는 요일. "둘째 월요일"처럼 가끔 쉬어도 그 요일은 모두 쉬는 것으로 봄. 공휴일은 다루지 않음
def closed(t, hours_text):
    t = re.sub(r"[(※].*?(?:\)|$)", " ", t).strip()
    if not t:
        return [] if "매일" in hours_text else None
    out = set()
    for a, b in re.findall(r"([일월화수목금토])요일\s*~\s*([일월화수목금토])요일", t):
        i, j = DAYS.index(a), DAYS.index(b)
        out |= {(i + n) % 7 for n in range((j - i) % 7 + 1)}
    out |= {DAYS.index(d) for d in re.findall(r"([일월화수목금토])요일", t)}
    if "주말" in t:
        out |= {0, 6}
    if out:
        return sorted(out)
    left = re.sub(r"연중\s*무휴|무휴|없음|\d+월\s*\d+일|설날?|추석|신정|명절|당일|연휴|법정|공휴일|개교기념일|휴무|휴관|전날|[\s/·,.및~]", "", t)
    return [] if not left else None


def km(a, b):
    x = math.radians(a[1] - b[1]) * math.cos(math.radians((a[0] + b[0]) / 2))
    return 6371 * math.hypot(x, math.radians(a[0] - b[0]))


def fetch(city, cache):
    env = (ROOT / ".env").read_text("utf-8-sig").splitlines()
    key = next((l.split("=", 1)[1].strip() for l in env if l.startswith("TOUR_API_KEY=")), "")
    if not key:
        sys.exit(".env에 TOUR_API_KEY가 없습니다.")
    src = (ROOT / "places.js").read_text("utf-8")
    # 새로 넣은 곳(id 200 이상)은 빼고, 원래 있던 장소를 기준으로 거리를 잼
    old = [(float(a), float(b)) for i, a, b in re.findall(r'region: "%s", id: (\d+), name: "[^"]+", lat: ([\d.]+), lng: ([\d.]+)' % re.escape(city), src) if int(i) < 200]
    if not old:
        sys.exit("places.js에 없는 도시입니다: " + city)
    lat, lng = (sum(p[i] for p in old) / len(old) for i in (0, 1))
    cache.mkdir(exist_ok=True)
    picks = []
    for t in TYPES:
        for p in call(key, "locationBasedList2", mapX=lng, mapY=lat, radius=RADIUS, contentTypeId=t, numOfRows=1000, pageNo=1, arrange="A"):
            if not re.search(SKIP, p["title"]) and (t != "38" or re.search(r"시장|거리|골목|책|공방", p["title"])):
                picks.append((t, p))
    print("상세 조회", len(picks), "곳")

    def detail(x):
        t, p = x
        saved = cache / (p["contentid"] + ".json")  # 중간에 끊겨도 받은 곳은 다시 받지 않음
        if saved.exists():
            return json.loads(saved.read_text("utf-8"))
        d = (call(key, "detailIntro2", contentId=p["contentid"], contentTypeId=t) or [{}])[0]
        info = call(key, "detailInfo2", contentId=p["contentid"], contentTypeId=t)
        text = (call(key, "detailCommon2", contentId=p["contentid"]) or [{}])[0].get("overview")
        at = (float(p["mapy"]), float(p["mapx"]))
        row = {"type": TYPES[t][0], "cid": p["contentid"], "name": p["title"], "lat": round(at[0], 5), "lng": round(at[1], 5), "near": round(min(km(at, o) for o in old), 1),
                "addr": p["addr1"], "modified": p["modifiedtime"][:8], "hours": clean(d.get(TYPES[t][1])), "rest": clean(d.get(TYPES[t][2])), "fee": clean(d.get(TYPES[t][3])),
                "info": {clean(i.get("infoname")): clean(i.get("infotext")) for i in info if i.get("infoname")}, "about": clean(text)}
        saved.write_text(json.dumps(row, ensure_ascii=False), "utf-8")
        return row
    with cf.ThreadPoolExecutor(4) as ex:
        return list(ex.map(detail, picks))


def main():
    if len(sys.argv) < 3:
        sys.exit("도시와 저장할 폴더를 적어주세요. 예: python tools/tour_places.py gangneung 폴더")
    out = pathlib.Path(sys.argv[2])
    out.mkdir(parents=True, exist_ok=True)
    raw = out / "raw.json"
    if not raw.exists():
        raw.write_text(json.dumps(fetch(sys.argv[1], out / "items"), ensure_ascii=False, indent=1), "utf-8")
    rows = [{**x, **(hours(x["hours"]) or {}), "closed": closed(x["rest"], x["hours"])} for x in json.loads(raw.read_text("utf-8"))]
    (out / "candidates.json").write_text(json.dumps(rows, ensure_ascii=False, indent=1), "utf-8")
    print("전체", len(rows), "/ 시간과 쉬는 날이 모두 해석된 곳", sum("open" in x and x["closed"] is not None for x in rows))


if __name__ == "__main__":
    main()
