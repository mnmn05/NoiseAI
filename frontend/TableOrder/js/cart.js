/* 장바구니 + 주문하기
 * 테이블의 첫 주문이 완료되는 순간 착석(occupy) 이벤트를 보낸다.
 */
TO.cart = (function () {
  "use strict";

  var el = TO.ui.el;
  var won = TO.ui.won;
  var lines = [];       // [{ id, name, price, qty }]

  var list = document.getElementById("cart-list");
  var empty = document.getElementById("cart-empty");
  var total = document.getElementById("cart-total");
  var orderBtn = document.getElementById("btn-order");

  function sum() { return lines.reduce(function (s, l) { return s + l.price * l.qty; }, 0); }
  function find(id) { return lines.filter(function (l) { return l.id === id; })[0]; }

  function render() {
    list.replaceChildren.apply(list, lines.map(function (l) {
      return el("li", { class: "cart-item" },
        el("div", { class: "cart-item-top" },
          el("span", null, l.name),
          el("button", { class: "cart-item-remove", type: "button", onclick: function () { remove(l.id); } }, "삭제")
        ),
        el("div", { class: "cart-item-bottom" },
          el("span", { class: "qty" },
            el("button", { type: "button", "aria-label": "빼기", onclick: function () { change(l.id, -1); } }, "−"),
            el("span", null, String(l.qty)),
            el("button", { type: "button", "aria-label": "더하기", onclick: function () { change(l.id, 1); } }, "+")
          ),
          el("span", { class: "cart-item-price" }, won(l.price * l.qty))
        )
      );
    }));
    empty.style.display = lines.length ? "none" : "";
    list.style.display = lines.length ? "" : "none";
    total.textContent = won(sum());
    orderBtn.disabled = lines.length === 0;
    TO.menu.refreshItems();
  }

  function add(item) {
    var l = find(item.id);
    if (l) l.qty += 1;
    else lines.push({ id: item.id, name: item.name, price: item.price, qty: 1 });
    render();
  }

  function change(id, d) {
    var l = find(id);
    if (!l) return;
    l.qty += d;
    if (l.qty <= 0) lines = lines.filter(function (x) { return x.id !== id; });
    render();
  }

  function remove(id) {
    lines = lines.filter(function (x) { return x.id !== id; });
    render();
  }

  function clear() { lines = []; render(); }

  function confirmOrder() {
    var tableNo = TO.app.table();
    var body = el("div", null,
      el("p", { class: "modal-desc" }, tableNo + "번 테이블로 아래 메뉴를 주문할까요?"),
      el("ul", { class: "line-list" }, lines.map(function (l) {
        return el("li", null, el("span", null, l.name + " × " + l.qty), el("span", null, won(l.price * l.qty)));
      }).reduce(function (frag, li) { frag.appendChild(li); return frag; }, document.createDocumentFragment())),
      el("div", { class: "line-total" }, el("span", null, "총 주문금액"), el("strong", null, won(sum())))
    );
    TO.ui.openModal({
      title: "주문 확인",
      body: body,
      buttons: [
        { text: "취소", onClick: TO.ui.closeModal },
        { text: "주문하기", kind: "primary", onClick: submit }
      ]
    });
  }

  function submit() {
    var tableNo = TO.app.table();
    var first = !TO.orderStore.hasOrders(tableNo);
    TO.orderStore.addOrder(tableNo, lines.map(function (l) { return Object.assign({}, l); }));
    clear();
    TO.ui.closeModal();
    TO.app.updateHistoryBadge();
    TO.ui.toast("주문이 접수되었어요. 잠시만 기다려 주세요");

    // 첫 주문 = 착석. 이미 서버에 착석으로 잡혀 있으면 다시 보내지 않는다.
    if (first && !TO.seat.isOccupied(tableNo)) {
      TO.seat.occupy(tableNo).then(function (left) {
        if (left) TO.ui.toast("좌석 정보는 연결되면 자동으로 전송돼요", true);
      });
    }
  }

  document.getElementById("btn-cart-clear").addEventListener("click", function () { if (lines.length) clear(); });
  orderBtn.addEventListener("click", function () { if (lines.length) confirmOrder(); });

  return {
    add: add,
    clear: clear,
    count: function () { return lines.length; },
    qtyOf: function (id) { var l = find(id); return l ? l.qty : 0; },
    render: render
  };
})();
