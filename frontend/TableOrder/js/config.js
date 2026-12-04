/* 키오스크 설정
 * - 매장 ID: 주소에 ?store=점주계정번호 로 한 번 열면 저장된다. (설정 버튼에서도 변경 가능)
 * - 서버 주소: ?api=https://... 로 바꿀 수 있다. 없으면 실행 위치에 맞게 자동 선택.
 */
window.TO = window.TO || {};

TO.config = (function () {
  "use strict";

  var TABLE_COUNT = 10;                 // 서버 좌석 수를 못 받을 때만 쓰는 기본 테이블 수
                                        // (평소에는 대시보드 매장 설정의 좌석 수만큼 테이블이 나옴)
  var DEPLOY_API = "https://noiseai.onrender.com";
  var LOCAL_API = "http://localhost:8000";
  var STORE_NAME = "";                  // 비워 두면 "매장 n번" 으로 표시

  var K_STORE = "tableorder-store-id";
  var K_API = "tableorder-api-base";
  var K_LOGIN_USER = "noiseai-user";    // 점주 로그인(frontend/로그인) 정보가 있으면 그 매장을 사용

  function read(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function write(k, v) {
    try { if (v === null || v === "") localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* 저장 불가 환경 */ }
  }

  // 주소창 파라미터를 먼저 저장해 둔다
  var params = new URLSearchParams(location.search);
  if (params.get("store")) write(K_STORE, params.get("store"));
  if (params.get("api")) write(K_API, params.get("api").replace(/\/+$/, ""));

  function storeId() {
    var saved = read(K_STORE);
    if (saved) return Number(saved);
    try {
      var u = JSON.parse(read(K_LOGIN_USER) || "null");
      if (u && u.id) return Number(u.id);
    } catch (e) { /* 무시 */ }
    return null;
  }

  function apiBase() {
    var saved = read(K_API);
    if (saved) return saved;
    if (location.pathname.indexOf("/app/") === 0) return "";          // 백엔드가 같이 서빙하는 경우
    if (location.protocol === "file:" || /^(localhost|127\.0\.0\.1)$/.test(location.hostname)) return LOCAL_API;
    return DEPLOY_API;
  }

  return {
    TABLE_COUNT: TABLE_COUNT,
    STORE_NAME: STORE_NAME,
    SEAT_SYNC_MS: 10000,       // 좌석 이벤트 재전송 / 좌석 현황 새로고침 간격
    storeId: storeId,
    setStoreId: function (id) { write(K_STORE, id ? String(id) : null); },
    apiBase: apiBase,
    setApiBase: function (u) { write(K_API, u ? String(u).replace(/\/+$/, "") : null); },
    seatId: function (tableNo) { return "T" + tableNo; }   // 백엔드로 보내는 좌석 ID
  };
})();
