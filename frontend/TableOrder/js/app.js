/* 화면 전환과 시작 */
TO.app = (function () {
  "use strict";

  var currentTable = null;
  var screenTable = document.getElementById("screen-table");
  var screenOrder = document.getElementById("screen-order");
  var badge = document.getElementById("history-badge");

  function show(screen) {
    screenTable.classList.toggle("is-active", screen === "table");
    screenOrder.classList.toggle("is-active", screen === "order");
  }

  function storeLabel() {
    document.getElementById("ts-store-name").textContent =
      TO.config.STORE_NAME || (TO.config.storeId() ? "매장 " + TO.config.storeId() + "번" : "매장 미설정");
  }

  function updateHistoryBadge() {
    var n = currentTable ? TO.orderStore.totalQty(currentTable) : 0;
    badge.hidden = n === 0;
    badge.textContent = String(n);
  }

  function openTable(no) {
    if (!TO.config.storeId()) { TO.settings.open(true); return; }
    currentTable = no;
    document.getElementById("side-table-no").textContent = no + "번 테이블";
    TO.cart.clear();
    TO.menu.reset();
    updateHistoryBadge();
    show("order");
  }

  async function goTables() {
    currentTable = null;
    TO.cart.clear();
    show("table");
    TO.tableSelect.render();
    TO.seat.refresh();
  }

  document.getElementById("btn-change-table").addEventListener("click", async function () {
    if (TO.cart.count()) {
      var ok = await TO.ui.confirm("테이블 변경", "장바구니에 담은 메뉴가 비워져요. 테이블 선택 화면으로 갈까요?", "이동");
      if (!ok) return;
    }
    goTables();
  });

  function reloadStore() {
    storeLabel();
    TO.tableSelect.render();
    TO.seat.refresh();
  }

  function start() {
    storeLabel();
    TO.menu.render();
    TO.cart.render();
    TO.tableSelect.render();
    TO.seat.start();
    if (!TO.config.storeId()) TO.settings.open(true);
  }

  return {
    table: function () { return currentTable; },
    openTable: openTable,
    goTables: goTables,
    updateHistoryBadge: updateHistoryBadge,
    reloadStore: reloadStore,
    start: start
  };
})();

TO.app.start();
