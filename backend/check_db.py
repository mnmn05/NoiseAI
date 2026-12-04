import os
import sys

# backend 폴더를 패키지로 불러오기 위해 상위 폴더(NoiseAI)를 경로에 추가
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from sqlalchemy import inspect, text
from sqlalchemy.engine import Engine
from sqlalchemy.orm import sessionmaker
import backend.database as database


def find_engine(module):
    """database.py 안에서 변수 이름과 상관없이 SQLAlchemy 엔진을 찾는다."""
    for name, obj in vars(module).items():
        if isinstance(obj, Engine):
            return name, obj
    for name, obj in vars(module).items():
        if isinstance(obj, sessionmaker) and isinstance(obj.kw.get("bind"), Engine):
            return f"{name}(bind)", obj.kw["bind"]
    return None, None


name, engine = find_engine(database)
if engine is None:
    print("database.py에서 엔진을 찾지 못했습니다. 정의된 이름들:")
    print([n for n in vars(database) if not n.startswith("__")])
    sys.exit(1)

print(f"엔진 변수: {name}")
print("DB:", engine.url.render_as_string(hide_password=True))
insp = inspect(engine)
tables = insp.get_table_names()
if not tables:
    print("테이블이 없습니다. (DB가 비어 있거나 다른 DB에 연결됨)")
for table in tables:
    cols = [c["name"] for c in insp.get_columns(table)]
    with engine.connect() as conn:
        count = conn.execute(text(f'SELECT COUNT(*) FROM "{table}"')).scalar()
        rows = conn.execute(text(f'SELECT * FROM "{table}" ORDER BY 1 DESC LIMIT 5')).fetchall()
    print(f"\n== {table} ({count}행) ==")
    print(" | ".join(cols))
    for r in rows:
        print(" | ".join(str(v) for v in r))