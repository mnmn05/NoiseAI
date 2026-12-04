"""
기본 BGM 풀 (T2) — 로직

읽는 파일
  backend/data/bgm_metadata.json     곡별 메타데이터 (파일명, 구간, 태그, 프롬프트 ...)
  backend/data/bgm_tag_mapping.json  업종 / 분위기 / 연령대 -> 음악 스타일 키워드
  backend/assets/bgm/*.mp3           오디오 파일

DB 는 쓰지 않고 JSON 파일이 원본이다. (곡이 6개뿐이고 거의 안 바뀌어서)

(신규) 곡마다
  strategies      이 곡이 어울리는 소음 대응 전략 (stable=안정형 / lively=활기형)
  guest_keywords  손님이 키오스크에서 고르는 키워드(한글) 중 이 곡에 해당하는 것
"""
import json
from pathlib import Path

from .prompt_engine import AGE_ALIASES, CATEGORY_ALIASES, GUEST_KEYWORDS, MOOD_ALIASES, _norm, normalize_strategy
from .settings import settings

DATA_DIR = Path(__file__).parent / "data"
AUDIO_DIR = Path(__file__).parent / "assets" / "bgm"


def load_metadata() -> list[dict]:
    return json.loads((DATA_DIR / "bgm_metadata.json").read_text(encoding="utf-8"))


def load_tag_mapping() -> dict:
    return json.loads((DATA_DIR / "bgm_tag_mapping.json").read_text(encoding="utf-8"))


def bgm_url(filename: str) -> str:
    # PUBLIC_BASE_URL 이 있으면 절대주소, 없으면 /bgm/... 상대경로
    return f"{settings.public_base_url}/bgm/{filename}"


def _wanted_keywords(category=None, mood=None, age_group=None) -> set[str]:
    """매장 설정(업종/분위기/연령대)을 매핑표로 바꿔 키워드 집합으로 만든다."""
    m = load_tag_mapping()
    cat = _norm(category, CATEGORY_ALIASES)
    mo = _norm(mood, MOOD_ALIASES)
    age = _norm(age_group, AGE_ALIASES)
    return (set(m["categories"].get(cat, {}).get("keywords", []))
            | set(m["moods"].get(mo, {}).get("keywords", []))
            | set(m["age_groups"].get(age, {}).get("keywords", [])))


def guest_keyword_list() -> list[dict]:
    """손님용 키워드 목록 (키오스크 버튼 순서 그대로) + 각 키워드에 해당하는 기본곡"""
    meta = load_metadata()
    return [{"ko": ko, "en": en, "kind": kind,
             "tracks": [m["filename"] for m in meta if ko in m.get("guest_keywords", [])]}
            for ko, (en, kind) in GUEST_KEYWORDS.items()]


def _to_ko_keywords(keywords) -> set[str]:
    """손님 키워드를 한글 버튼 이름으로 통일 ('재즈' 또는 'jazz' 모두 '재즈')"""
    by_en = {en: ko for ko, (en, _) in GUEST_KEYWORDS.items()}
    out = set()
    for k in keywords or []:
        k = str(k).strip()
        if k in GUEST_KEYWORDS:
            out.add(k)
        elif k in by_en:
            out.add(by_en[k])
    return out


def default_playlist(crowd_level=None, category=None, mood=None, age_group=None,
                     strategy=None, guest_keywords=None) -> list[dict]:
    """초기 큐(기본곡 재생 순서)를 만든다.

    정렬 기준 (앞에 있는 기준이 우선):
      0) (신규) 손님 키워드가 있으면, 겹치는 키워드가 많은 곡
      1) (신규) 매장 전략(안정형/활기형)에 맞으면서 지금 혼잡도 구간인 곡
      2) (신규) 매장 전략에 맞는 곡
      3) 지금 혼잡도와 같은 구간의 곡
      4) 매장 키워드와 태그가 많이 겹치는 곡
      5) metadata.json 에 적힌 순서
    전략/손님 키워드를 주지 않으면 예전과 같은 순서 (3 -> 4 -> 5).
    """
    want = _wanted_keywords(category, mood, age_group)
    strat = normalize_strategy(strategy, default=None) if strategy else None
    guest = _to_ko_keywords(guest_keywords)
    items = load_metadata()

    def key(i):
        m = items[i]
        same_level = m["crowd_level"] == crowd_level
        fits = strat is None or strat in m.get("strategies", [])
        return (
            -len(guest & set(m.get("guest_keywords", []))),   # 0)
            not (fits and same_level),                          # 1)
            not fits,                                           # 2)
            not same_level,                                     # 3)
            -len(want & set(m["tags"])),                        # 4)
            i,                                                  # 5)
        )

    order = sorted(range(len(items)), key=key)
    return [
        {
            "filename": items[i]["filename"],
            "title": items[i]["title"],
            "crowd_level": items[i]["crowd_level"],
            "tags": items[i]["tags"],
            "strategies": items[i].get("strategies", []),
            "guest_keywords": items[i].get("guest_keywords", []),
            "bpm": items[i].get("bpm"),
            "duration_sec": items[i].get("duration_sec"),
            "url": bgm_url(items[i]["filename"]),
            "available": (AUDIO_DIR / items[i]["filename"]).exists(),   # mp3 가 아직 없으면 False
        }
        for i in order
    ]
