# TableOrder — 테이블 오더 키오스크 + 가게 공개 혼잡 페이지

## 화면

| 파일 | 용도 |
| --- | --- |
| `index.html` | 테이블 오더 키오스크 (가로형 태블릿 1280×800 기준) |
| `public.html` | 가게 링크용 공개 페이지 (모바일) |

## 여는 방법

키오스크: `index.html?store=<매장 ID>`
- 매장 ID = 점주 계정의 `user_id`. 한 번 열면 저장되며, 화면 오른쪽 위 `설정`에서도 바꿀 수 있다.
- 서버 주소는 자동 선택 (`/app/` 아래에서 열면 같은 서버, 파일이나 localhost면 `http://localhost:8000`, 그 외는 배포 서버). 직접 지정하려면 `?api=https://...`.

공개 페이지: `public.html?id=<public_id>`
- `public_id`는 회원가입/점주 정보 조회 응답에 들어 있다.

## 동작 흐름

1. 테이블 선택 (10개, `js/config.js`의 `TABLE_COUNT`)
2. 메뉴 담기 → 주문하기 → 해당 테이블의 **첫 주문 완료 시 착석** `POST /api/seats/event {event: "occupy", seat_id: "T번호"}`
3. 주문내역 → `결제 완료 (임시)` → 주문내역 초기화 + **퇴석** `POST /api/seats/event {event: "release"}` → 테이블 선택 화면
4. 분위기 → 키워드 2~5개 선택 → `1곡 추가`(add_one) 또는 `전체 재구성`(rebuild) → `POST /api/feedback`
5. 직원호출은 화면만 있음 (서버 연동 없음)

좌석 이벤트는 네트워크가 끊겨도 `localStorage` 대기열에 쌓였다가 10초마다 재전송된다.
주문내역도 결제 연동 전까지 임시로 키오스크 브라우저 `localStorage`에 저장한다.

## 파일 구성

```
css/
  base.css          공통 변수, 리셋, 토스트
  table-select.css  테이블 선택 화면
  layout.css        왼쪽 사이드바 (카테고리, 분위기/직원호출/주문내역 버튼)
  menu.css          메뉴 카드
  cart.css          장바구니
  modal.css         모달 공통, 주문 확인/주문내역/직원호출/설정
  mood.css          분위기 선택
  public.css        공개 페이지
js/
  config.js         테이블 수, 매장 ID, 서버 주소
  api.js            백엔드 호출 (좌석, 분위기, 공개 상태)
  menu-data.js      메뉴 데이터 (img 경로를 넣으면 사진 표시)
  ui.js             토스트, 모달, 금액 표기
  order-store.js    테이블별 주문내역 저장
  seat.js           자리 선택·퇴석 이벤트 전송 모듈 (재전송 대기열 포함)
  table-select.js   테이블 선택 화면
  menu.js           카테고리/메뉴 목록
  cart.js           장바구니, 주문하기 (첫 주문 = 착석)
  order-history.js  주문내역, 결제 완료(임시) = 퇴석
  staff-call.js     직원호출
  mood.js           분위기 키워드 선택, 1곡 추가/전체 재구성
  settings.js       매장 ID/서버 주소 설정
  app.js            화면 전환, 시작
  public.js         공개 페이지
```

## 참고

- 점유율·예상 대기시간은 백엔드가 점주 계정의 `total_seats`(좌석 수)로 계산한다. 키오스크 테이블 수(10)와 맞추려면 매장 설정에서 좌석 수를 10으로 저장해야 한다.
- 글꼴은 Pretendard(CDN). 인터넷이 없으면 맑은 고딕으로 표시된다.
