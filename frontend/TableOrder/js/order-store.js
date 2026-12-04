/* 테이블별 주문내역 저장 (결제 정보 연동 전 임시: 키오스크 브라우저 localStorage)
 * 구조: { orders: [ { at: ISO시간, items: [{ id, name, price, qty }] } ] }
 */
TO.orderStore = (function () {
  "use strict";

  function key(tableNo) { return "tableorder-orders-" + (TO.config.storeId() || "x") + "-" + tableNo; }

  function load(tableNo) {
    try { return JSON.parse(localStorage.getItem(key(tableNo)) || "null") || { orders: [] }; }
    catch (e) { return { orders: [] }; }
  }
  function save(tableNo, data) {
    try { localStorage.setItem(key(tableNo), JSON.stringify(data)); } catch (e) { /* 저장 불가 */ }
  }

  return {
    orders: function (tableNo) { return load(tableNo).orders; },
    hasOrders: function (tableNo) { return load(tableNo).orders.length > 0; },
    firstOrderAt: function (tableNo) {
      var o = load(tableNo).orders;
      return o.length ? o[0].at : null;
    },
    addOrder: function (tableNo, items) {
      var data = load(tableNo);
      data.orders.push({ at: new Date().toISOString(), items: items });
      save(tableNo, data);
    },
    totalQty: function (tableNo) {
      return load(tableNo).orders.reduce(function (s, o) {
        return s + o.items.reduce(function (a, i) { return a + i.qty; }, 0);
      }, 0);
    },
    totalPrice: function (tableNo) {
      return load(tableNo).orders.reduce(function (s, o) {
        return s + o.items.reduce(function (a, i) { return a + i.qty * i.price; }, 0);
      }, 0);
    },
    clear: function (tableNo) {
      try { localStorage.removeItem(key(tableNo)); } catch (e) { /* 무시 */ }
    }
  };
})();
