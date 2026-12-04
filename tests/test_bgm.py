"""기본 BGM (T2) 테스트. 사용법 (프로젝트 루트에서): python tests/test_bgm.py"""
import sys, tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from fastapi.testclient import TestClient

tmp = Path(tempfile.mkdtemp())
import backend.db as dbmod
dbmod.configure(f"sqlite:///{(tmp / 'bgm.db').as_posix()}")
from backend.settings import settings
settings.media_dir = tmp / "media"
settings.public_base_url = ""

import backend.bgm_pool as bgm
from fastapi import FastAPI
from backend.routers import bgm as bgm_router, users as users_router
from backend import config
from backend.prompt_engine import (AGE_KEYWORDS, CATEGORY_KEYWORDS, MOOD_KEYWORDS, StoreProfile,
                                   build_prompt_detail, CATEGORY_ALIASES, MOOD_ALIASES, AGE_ALIASES)

ok = 0
def check(cond, msg):
    global ok
    assert cond, "FAIL: " + msg
    ok += 1
    print("  ok -", msg)

meta, mapping = bgm.load_metadata(), bgm.load_tag_mapping()

# ---- 데이터 파일 정합성
pool = {f for v in config.PLAYLIST_POOL.values() for f in v["tracks"]}
check({m["filename"] for m in meta} == pool, "메타데이터 파일명 == config.PLAYLIST_POOL (누락/초과 없음)")
check(all(m["crowd_level"] == lvl for lvl, v in config.PLAYLIST_POOL.items() for m in meta if m["filename"] in v["tracks"]), "곡의 구간이 PLAYLIST_POOL 과 일치")
check(5 <= len(meta) <= 10, "기본곡 5~10곡")
check(all(all(t in m["prompt"] for t in m["tags"]) for m in meta), "tags 는 모두 prompt 에 들어 있음")
check(all(m["prompt"].startswith("Instrumental background music") and m["prompt"].endswith("No vocals.") for m in meta), "프롬프트 형식")

# ---- 매핑표가 prompt_engine 과 같은지 (드리프트 방지)
for name, src in (("categories", CATEGORY_KEYWORDS), ("moods", MOOD_KEYWORDS), ("age_groups", AGE_KEYWORDS)):
    check(set(mapping[name]) == set(src), f"{name} 키 == prompt_engine")
    check(all(mapping[name][k]["keywords"] == [w for w, _ in src[k]] for k in src), f"{name} 키워드 == prompt_engine")
check(set(CATEGORY_ALIASES.values()) == set(mapping["categories"]), "가입 화면 업종 값이 모두 매핑표에 있음")
check(set(MOOD_ALIASES.values()) == set(mapping["moods"]), "가입 화면 분위기 값이 모두 매핑표에 있음")
check(set(AGE_ALIASES.values()) == set(mapping["age_groups"]), "가입 화면 연령대 값이 모두 매핑표에 있음")

# ---- (신규) 전략 태그 / 손님 키워드 매핑
from backend.prompt_engine import GUEST_KEYWORDS, HIGH_ENERGY, STRATEGY_RULES
check(set(mapping["strategies"]) == set(STRATEGY_RULES), "strategies 키 == prompt_engine.STRATEGY_RULES")
check(all(mapping["strategies"][s]["noise_rules"][b] == [w for w, _ in r["genres"] + r["keywords"]]
          for s, rules in STRATEGY_RULES.items() for b, r in rules.items()), "전략별 소음 규칙 == prompt_engine")
check([g["ko"] for g in mapping["guest_keywords"]] == list(GUEST_KEYWORDS), "손님 키워드 목록/순서 == prompt_engine.GUEST_KEYWORDS")
check(all(GUEST_KEYWORDS[g["ko"]] == (g["en"], g["kind"]) for g in mapping["guest_keywords"]), "손님 키워드 영문/종류 == prompt_engine")
check(all(m.get("strategies") and set(m["strategies"]) <= set(STRATEGY_RULES) for m in meta), "모든 곡에 전략 태그 (stable/lively)")
check({s for m in meta for s in m["strategies"]} == {"stable", "lively"}, "두 전략 모두 해당 곡이 있음")
check(all(not (set(m["tags"]) & HIGH_ENERGY) for m in meta if "stable" in m["strategies"]), "안정형 곡에는 빠른 계열 태그 없음")
check(all(not ({"slow tempo", "calm", "relaxing"} & set(m["tags"])) for m in meta if "lively" in m["strategies"]), "활기형 곡에는 느린 계열 태그 없음")
check(all(m.get("guest_keywords") and set(m["guest_keywords"]) <= set(GUEST_KEYWORDS) for m in meta), "모든 곡에 손님 키워드 (목록 안의 값만)")
check(all(not (set(m["guest_keywords"]) & {"잔잔한", "편안한"}) for m in meta if set(m["tags"]) & HIGH_ENERGY), "빠른 곡에 잔잔한/편안한 키워드 없음")

# ---- 프롬프트가 정말 이 조합에서 나오는지 (docs/BGM.md 예시 신뢰성)
r = build_prompt_detail(60, StoreProfile("bar", "20s", None, None))
check(r.keywords == ["EDM", "heavy bass", "trendy", "modern", "upbeat"], "20대 주점(보통 소음) 키워드 == 문서 예시")
check(build_prompt_detail(60, StoreProfile("bar", "20s", "여성", None)).prompt == build_prompt_detail(60, StoreProfile("bar", "20s", "남성", None)).prompt, "성별은 프롬프트에 영향 없음")

# ---- 초기 큐
pl = bgm.default_playlist()
check(len(pl) == len(meta) and len({t["filename"] for t in pl}) == len(meta), "큐에 전곡이 한 번씩")
check(bgm.default_playlist("quiet")[0]["crowd_level"] == "quiet", "지금 구간 곡이 먼저")
check(all(t["crowd_level"] == "busy" for t in bgm.default_playlist("busy")[:2]), "busy 구간 2곡이 앞에")
first = bgm.default_playlist("normal", "restaurant", "elegant", "30대")[0]
check(first["filename"] == "standard_bgm_02.mp3", "normal + 음식점/고급스러운 -> standard_bgm_02 가 먼저")
first = bgm.default_playlist("quiet", "카페", "활기찬")[0]
check(first["filename"] == "lounge_upbeat_02.mp3", "quiet + 카페/활기찬 -> lounge_upbeat_02 가 먼저")
check(bgm.default_playlist("???", "???", "???", "???")[0]["filename"] == meta[0]["filename"], "알 수 없는 값은 파일 순서")
# (신규) 전략
check(bgm.default_playlist("busy", strategy="안정형")[0]["filename"].startswith("calm_ambient"), "혼잡 + 안정형 -> 차분한 곡 먼저")
check(bgm.default_playlist("busy", "주점", strategy="활기형")[0]["filename"] == "lounge_upbeat_01.mp3", "혼잡 + 활기형 주점 -> EDM 업비트 먼저")
check(all("lively" in t["strategies"] for t in bgm.default_playlist("busy", strategy="lively")[:4]), "활기형이면 활기형 곡 4개가 앞에")
check(bgm.default_playlist("quiet", strategy="stable")[0]["strategies"] and "stable" in bgm.default_playlist("quiet", strategy="stable")[0]["strategies"], "한산 + 안정형 -> 안정형 곡 먼저")
check([t["filename"] for t in bgm.default_playlist("normal", strategy="???")] == [t["filename"] for t in bgm.default_playlist("normal")], "모르는 전략 값은 무시")
# (신규) 손님 키워드
check(bgm.default_playlist("quiet", guest_keywords=["재즈", "잔잔한"])[0]["filename"] == "calm_ambient_02.mp3", "재즈+잔잔한 -> calm_ambient_02 먼저 (혼잡도보다 우선)")
check(bgm.default_playlist("busy", guest_keywords=["jazz", "calm"])[0]["filename"] == "calm_ambient_02.mp3", "영문 키워드도 인식")
check(bgm.default_playlist("busy", guest_keywords=["신나는", "그루브"])[0]["filename"] == "lounge_upbeat_01.mp3", "신나는+그루브 -> lounge_upbeat_01 먼저")
kw = {k["ko"]: k for k in bgm.guest_keyword_list()}
check(list(kw) == list(GUEST_KEYWORDS) and kw["재즈"]["tracks"] == ["calm_ambient_02.mp3", "standard_bgm_02.mp3"], "키워드 목록 + 키워드별 곡")

# ---- 엔드포인트 + 정적 파일
dbmod.init_db()
app = FastAPI()                      # main.py 를 건드리지 않으므로, install() 만 붙인 작은 앱으로 시험
app.include_router(users_router.router)
bgm_router.install(app)
(bgm.AUDIO_DIR / "standard_bgm_01.mp3").write_bytes(b"ID3test")
try:
    with TestClient(app) as c:
        r = c.get("/api/bgm/playlist"); j = r.json()
        check(r.status_code == 200 and len(j["tracks"]) == len(meta), "GET /api/bgm/playlist 200")
        check(j["crowd_level"] in {"quiet", "normal", "busy"}, "현재 혼잡도 포함")
        by = {t["filename"]: t for t in j["tracks"]}
        check(by["standard_bgm_01.mp3"]["available"] is True and by["calm_ambient_01.mp3"]["available"] is False, "파일 유무가 available 에 반영")
        check(by["standard_bgm_01.mp3"]["url"] == "/bgm/standard_bgm_01.mp3", "url 은 PUBLIC_BASE_URL 이 없으면 상대경로")
        settings.public_base_url = "https://x.onrender.com"
        check(c.get("/api/bgm/playlist").json()["tracks"][0]["url"].startswith("https://x.onrender.com/bgm/"), "PUBLIC_BASE_URL 이 있으면 절대주소")
        settings.public_base_url = ""
        check(c.get("/bgm/standard_bgm_01.mp3").content == b"ID3test", "/bgm/<파일> 정적 제공")
        u = c.post("/api/users", json={"email": "a@b.co", "password": "password1", "category": "주점", "mood": "활기찬", "age_group": "20대"}).json()
        r = c.get(f"/api/bgm/playlist?user_id={u['id']}")
        check(r.status_code == 200, "user_id 로 조회")
        check(c.get("/api/bgm/playlist?user_id=9999").status_code == 404, "없는 user_id -> 404")
        j = r.json()
        check(j["strategy"] == "stable" and "strategies" in j["tracks"][0] and "guest_keywords" in j["tracks"][0], "(신규) 응답에 전략(가입 시 미선택=안정형)/곡별 태그 포함")
        s = c.post("/api/users", json={"email": "s@b.co", "password": "password1", "noise_strategy": "활기형"}).json()
        check(c.get(f"/api/bgm/playlist?user_id={s['id']}").json()["strategy"] == "lively", "(신규) 활기형 매장 -> strategy=lively")
        j = c.get("/api/bgm/playlist?keywords=재즈,잔잔한").json()
        check(j["tracks"][0]["filename"] == "calm_ambient_02.mp3", "(신규) ?keywords= 로 손님 키워드 반영")
        j = c.get("/api/bgm/keywords").json()
        check(len(j["keywords"]) == len(GUEST_KEYWORDS) and j["keywords"][0]["ko"] == "잔잔한", "(신규) GET /api/bgm/keywords")
finally:
    (bgm.AUDIO_DIR / "standard_bgm_01.mp3").unlink(missing_ok=True)

print(f"\nALL PASSED ({ok} checks)")
