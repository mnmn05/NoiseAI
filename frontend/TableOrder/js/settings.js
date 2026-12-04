/* 매장 ID / 서버 주소 설정 (점주용) */
TO.settings = (function () {
  "use strict";

  var el = TO.ui.el;

  function open(firstRun) {
    var idInput = el("input", { type: "number", min: "1", inputmode: "numeric", value: TO.config.storeId() || "" });
    var apiInput = el("input", { type: "url", placeholder: "비워 두면 자동", value: localStorage.getItem("tableorder-api-base") || "" });

    TO.ui.openModal({
      title: firstRun ? "키오스크 처음 설정" : "키오스크 설정",
      body: el("div", null,
        firstRun ? el("p", { class: "modal-desc" }, "이 키오스크를 사용할 매장을 먼저 지정해 주세요.") : null,
        el("label", { class: "field" }, el("span", null, "매장 ID (점주 계정 번호)"), idInput,
          el("small", null, "회원가입 후 받은 user_id 입니다. 주소 뒤에 ?store=번호 를 붙여 열어도 돼요.")),
        el("label", { class: "field" }, el("span", null, "서버 주소"), apiInput,
          el("small", null, "현재: " + (TO.config.apiBase() || location.origin)))
      ),
      buttons: [
        { text: "닫기", onClick: TO.ui.closeModal },
        {
          text: "저장", kind: "primary", onClick: function () {
            var id = parseInt(idInput.value, 10);
            if (!id || id < 1) { TO.ui.toast("매장 ID를 입력해 주세요", true); return; }
            TO.config.setStoreId(id);
            TO.config.setApiBase(apiInput.value.trim());
            TO.ui.closeModal();
            TO.ui.toast("저장했어요");
            TO.app.reloadStore();
          }
        }
      ]
    });
  }

  document.getElementById("btn-setting").addEventListener("click", function () { open(false); });

  return { open: open };
})();
