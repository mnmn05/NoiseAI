/* 주문내역 + 결제 완료(임시)
 * 결제 연동 전이라 '결제 완료' 버튼으로 대신한다: 누르면 주문내역 초기화 + 퇴석(release) 전송.
 */
TO.orderHistory = (function () {
  "use strict";

  var el = TO.ui.el;
  var won = TO.ui.won;

  function time(iso) {
    return new Date(iso).toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" });
  }

  function body(tableNo) {
    var orders = TO.orderStore.orders(tableNo);
    if (!orders.length) return el("div", { class: "empty-box" }, "아직 주문한 메뉴가 없어요");

    var wrap = el("div");
    orders.forEach(function (o, i) {
      var ul = el("ul", { class: "line-list" });
      o.items.forEach(function (it) {
        ul.appendChild(el("li", null, el("span", null, it.name + " × " + it.qty), el("span", null, won(it.price * it.qty))));
      });
      wrap.appendChild(el("div", { class: "order-round" },
        el("div", { class: "order-round-head" }, el("b", null, (i + 1) + "차 주문"), el("span", null, time(o.at))),
        ul
      ));
    });
    wrap.appendChild(el("div", { class: "line-total" },
      el("span", null, "총 " + TO.orderStore.totalQty(tableNo) + "개"),
      el("strong", null, won(TO.orderStore.totalPrice(tableNo)))
    ));
    return wrap;
  }

  async function pay(tableNo) {
    var ok = await TO.ui.confirm("결제 완료",
      tableNo + "번 테이블 결제를 완료 처리할까요? 주문내역이 초기화되고 빈 테이블로 바뀌어요.", "결제 완료");
    if (!ok) return;
    TO.orderStore.clear(tableNo);
    TO.cart.clear();
    var left = await TO.seat.release(tableNo);
    TO.ui.toast(left ? "결제 완료. 좌석 정보는 연결되면 전송돼요" : "결제가 완료되었어요. 감사합니다");
    TO.app.goTables();
  }

  function open() {
    var tableNo = TO.app.table();
    var has = TO.orderStore.hasOrders(tableNo);
    TO.ui.openModal({
      title: tableNo + "번 테이블 주문내역",
      body: body(tableNo),
      buttons: [
        { text: "닫기", onClick: TO.ui.closeModal },
        { text: "결제 완료 (임시)", kind: "dark", disabled: !has, onClick: function () { pay(tableNo); } }
      ]
    });
  }

  document.getElementById("btn-history").addEventListener("click", open);

  return { open: open };
})();
