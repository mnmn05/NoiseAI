/* 자리 선택 이벤트 전송 모듈
 * - 첫 주문 완료 = 착석(occupy), 결제 완료 = 퇴석(release) 을 백엔드 /api/seats/event 로 보낸다.
 * - 네트워크가 끊겨도 이벤트를 잃지 않도록 대기열(localStorage)에 넣고, 성공할 때까지 주기적으로 재전송한다.
 * - 서버의 현재 점유 좌석도 주기적으로 받아 온다.
 */
TO.seat = (function () {
  "use strict";

  var K_QUEUE = "tableorder-seat-queue";
  var occupied = {};          // seat_id -> { since, party_size }
  var listeners = [];
  var flushing = false;
  var lastSyncOk = null;
  var totalSeats = 0;         // 매장 설정(대시보드)의 좌석 수 = 키오스크 테이블 수

  function readQueue() {
    try { return JSON.parse(localStorage.getItem(K_QUEUE) || "[]"); } catch (e) { return []; }
  }
  function writeQueue(q) {
    try { localStorage.setItem(K_QUEUE, JSON.stringify(q)); } catch (e) { /* 무시 */ }
  }

  function notify() { listeners.forEach(function (fn) { fn(); }); }

  async function flush() {
    if (flushing) return;
    flushing = true;
    try {
      var q = readQueue();
      while (q.length) {
        var ev = q[0];
        try {
          await TO.api.seatEvent(ev.seat_id, ev.event);
        } catch (e) {
          // 서버/네트워크 오류면 다음 주기에 다시 시도, 잘못된 요청(4xx)이면 버린다
          if (e.status === 0 || e.status === -1 || e.status >= 500) break;
          console.warn("좌석 이벤트 폐기:", ev, e.message);
        }
        q.shift();
        writeQueue(q);
      }
    } finally {
      flushing = false;
    }
    return readQueue().length;
  }

  function push(tableNo, event) {
    var seatId = TO.config.seatId(tableNo);
    var q = readQueue();
    q.push({ seat_id: seatId, event: event, at: new Date().toISOString() });
    writeQueue(q);
    // 화면은 바로 반영
    if (event === "occupy") occupied[seatId] = { since: new Date().toISOString() };
    else delete occupied[seatId];
    notify();
    return flush();
  }

  async function refresh() {
    try {
      var res = await TO.api.seats();
      totalSeats = Number(res.total_seats) || 0;
      var next = {};
      (res.occupied || []).forEach(function (o) { next[o.seat_id] = o; });
      // 아직 못 보낸 이벤트는 로컬 상태를 우선
      readQueue().forEach(function (ev) {
        if (ev.event === "occupy") next[ev.seat_id] = next[ev.seat_id] || { since: ev.at };
        else delete next[ev.seat_id];
      });
      occupied = next;
      lastSyncOk = new Date();
    } catch (e) {
      lastSyncOk = null;
    }
    notify();
  }

  function start() {
    flush().then(refresh);
    setInterval(function () { flush().then(refresh); }, TO.config.SEAT_SYNC_MS);
    window.addEventListener("online", function () { flush().then(refresh); });
  }

  return {
    occupy: function (tableNo) { return push(tableNo, "occupy"); },
    release: function (tableNo) { return push(tableNo, "release"); },
    // 서버에 좌석 수가 있으면 그 값, 없으면(0 또는 연결 실패) config 의 기본값
    tableCount: function () { return totalSeats > 0 ? totalSeats : TO.config.TABLE_COUNT; },
    isOccupied: function (tableNo) { return !!occupied[TO.config.seatId(tableNo)]; },
    since: function (tableNo) { var o = occupied[TO.config.seatId(tableNo)]; return o ? o.since : null; },
    pending: function () { return readQueue().length; },
    lastSync: function () { return lastSyncOk; },
    onChange: function (fn) { listeners.push(fn); },
    refresh: refresh,
    start: start
  };
})();
