/* 공통 UI: 토스트, 모달, 금액 표기, 요소 생성 */
TO.ui = (function () {
  "use strict";

  var toastTimer = null;
  var modal = document.getElementById("modal");
  var modalBox = modal.querySelector(".modal");
  var modalTitle = document.getElementById("modal-title");
  var modalBody = document.getElementById("modal-body");
  var modalFoot = document.getElementById("modal-foot");
  var onClose = null;

  function won(n) { return Number(n || 0).toLocaleString("ko-KR") + "원"; }

  // el("button", { class: "a", onclick: fn }, "텍스트", 자식요소...)
  function el(tag, attrs) {
    var node = document.createElement(tag);
    attrs = attrs || {};
    Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v === null || v === undefined || v === false) return;
      if (k === "class") node.className = v;
      else if (k.indexOf("on") === 0) node.addEventListener(k.slice(2), v);
      else if (v === true) node.setAttribute(k, "");
      else node.setAttribute(k, v);
    });
    for (var i = 2; i < arguments.length; i++) {
      var c = arguments[i];
      if (c === null || c === undefined || c === false) continue;
      node.appendChild(typeof c === "string" || typeof c === "number" ? document.createTextNode(String(c)) : c);
    }
    return node;
  }

  function toast(msg, isError) {
    var t = document.getElementById("toast");
    t.textContent = msg;
    t.classList.toggle("is-error", !!isError);
    t.classList.add("is-show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove("is-show"); }, 2400);
  }

  // openModal({ title, body: Node, buttons: [{ text, kind, onClick, id }], wide, onClose })
  function openModal(opt) {
    modalTitle.textContent = opt.title || "";
    modalBody.replaceChildren(opt.body || "");
    modalFoot.replaceChildren();
    (opt.buttons || []).forEach(function (b) {
      modalFoot.appendChild(el("button", {
        class: "btn" + (b.kind ? " btn-" + b.kind : ""),
        type: "button",
        id: b.id,
        disabled: b.disabled,
        onclick: b.onClick
      }, b.text));
    });
    modalBox.classList.toggle("is-wide", !!opt.wide);
    onClose = opt.onClose || null;
    modal.hidden = false;
  }

  function closeModal() {
    modal.hidden = true;
    modalBody.replaceChildren();
    if (onClose) { var f = onClose; onClose = null; f(); }
  }

  // 간단 확인창 -> Promise<boolean>
  function confirm(title, message, okText) {
    return new Promise(function (resolve) {
      var answered = false;
      function done(v) { answered = true; closeModal(); resolve(v); }
      openModal({
        title: title,
        body: el("p", { class: "modal-desc" }, message),
        buttons: [
          { text: "취소", onClick: function () { done(false); } },
          { text: okText || "확인", kind: "primary", onClick: function () { done(true); } }
        ],
        onClose: function () { if (!answered) resolve(false); }
      });
    });
  }

  document.getElementById("modal-close").addEventListener("click", closeModal);
  modal.addEventListener("click", function (e) { if (e.target === modal) closeModal(); });

  return { won: won, el: el, toast: toast, openModal: openModal, closeModal: closeModal, confirm: confirm };
})();
