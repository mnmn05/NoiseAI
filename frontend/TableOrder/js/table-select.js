/* 테이블 선택 화면 */
TO.tableSelect = (function () {
  "use strict";

  var el = TO.ui.el;
  var grid = document.getElementById("table-grid");
  var syncText = document.getElementById("ts-sync");

  function elapsed(iso) {
    if (!iso) return "";
    var min = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
    if (min < 1) return "방금 착석";
    if (min < 60) return min + "분째 이용 중";
    return Math.floor(min / 60) + "시간 " + (min % 60) + "분째 이용 중";
  }

  function render() {
    grid.replaceChildren();
    for (var n = 1; n <= TO.seat.tableCount(); n++) {
      var used = TO.seat.isOccupied(n) || TO.orderStore.hasOrders(n);
      var since = TO.seat.since(n) || TO.orderStore.firstOrderAt(n);
      grid.appendChild(el("button", {
        class: "ts-table" + (used ? " is-used" : ""),
        type: "button",
        "data-table": n,
        onclick: (function (no) { return function () { TO.app.openTable(no); }; })(n)
      },
        el("span", { class: "ts-table-no" }, String(n), el("small", null, "번")),
        el("span", null,
          el("span", { class: "ts-table-state" }, used ? "이용 중" : "빈 테이블"),
          used ? el("span", { class: "ts-table-time", style: "display:block" }, elapsed(since)) : null
        )
      ));
    }

    var pending = TO.seat.pending();
    var last = TO.seat.lastSync();
    if (pending) syncText.textContent = "서버 전송 대기 " + pending + "건";
    else if (last) syncText.textContent = "좌석 현황 " + last.toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" }) + " 기준";
    else syncText.textContent = "서버 연결 안 됨";
  }

  TO.seat.onChange(render);

  return { render: render };
})();
