/* 직원호출 (화면만, 서버 연동 없음) */
TO.staffCall = (function () {
  "use strict";

  var el = TO.ui.el;
  var ITEMS = ["물", "물티슈", "앞접시", "수저 세트", "휴지", "직원만 호출"];

  function open() {
    var picked = {};
    var grid = el("div", { class: "call-grid" });
    ITEMS.forEach(function (name) {
      var b = el("button", { class: "call-item", type: "button" }, name);
      b.addEventListener("click", function () {
        picked[name] = !picked[name];
        b.classList.toggle("is-selected", picked[name]);
      });
      grid.appendChild(b);
    });

    TO.ui.openModal({
      title: "직원호출",
      body: el("div", null, el("p", { class: "modal-desc" }, "필요한 것을 골라 주세요. 여러 개 고를 수 있어요."), grid),
      buttons: [
        { text: "취소", onClick: TO.ui.closeModal },
        {
          text: "호출하기", kind: "primary", onClick: function () {
            var list = Object.keys(picked).filter(function (k) { return picked[k]; });
            TO.ui.closeModal();
            TO.ui.toast(list.length ? list.join(", ") + " 요청을 전달했어요" : "직원을 호출했어요");
          }
        }
      ]
    });
  }

  document.getElementById("btn-staff").addEventListener("click", open);

  return { open: open };
})();
