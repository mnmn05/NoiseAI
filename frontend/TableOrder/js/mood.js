/* 분위기 선택 UI
 * 1) 키워드 2개 이상(최대 5개) 선택
 * 2) '1곡 추가'(지금 곡 다음에 1곡 끼워 넣기, 기존 대기열 유지)
 *    또는 '전체 재구성'(지금 곡만 두고 대기열을 비운 뒤 새 분위기로 다시 채우기) 선택
 * 3) 백엔드 POST /api/feedback { keywords, mode: add_one | rebuild }
 */
TO.mood = (function () {
  "use strict";

  var el = TO.ui.el;
  var FALLBACK = {
    keywords: ["잔잔한", "편안한", "신나는", "경쾌한", "재즈", "어쿠스틱", "피아노", "로파이", "시티팝",
      "빈티지", "따뜻한", "몽환적인", "그루브"],
    min_select: 2,
    max_select: 5
  };
  var MODES = [
    { id: "add_one", title: "1곡 추가", desc: "지금 곡 다음 순서로 1곡을 넣어요" },
    { id: "rebuild", title: "전체 재구성", desc: "대기 중인 곡을 모두 이 분위기로 바꿔요" }
  ];
  var options = null;
  var sending = false;

  async function loadOptions() {
    if (options) return options;
    try { options = await TO.api.feedbackOptions(); }
    catch (e) { options = FALLBACK; }
    return options;
  }

  async function open() {
    var opt = await loadOptions();
    var min = opt.min_select || 2;
    var max = opt.max_select || 5;
    var selected = [];
    var mode = null;

    var countText = el("span", { class: "mood-count" });
    var chips = el("div", { class: "mood-chips" });
    var modeBox = el("div", { class: "mood-modes" });

    function update() {
      chips.querySelectorAll(".mood-chip").forEach(function (c) {
        var on = selected.indexOf(c.dataset.kw) >= 0;
        c.classList.toggle("is-selected", on);
        c.disabled = !on && selected.length >= max;
      });
      countText.textContent = selected.length + " / " + max + "개 선택";
      var ready = selected.length >= min;
      modeBox.querySelectorAll(".mood-mode").forEach(function (b) {
        b.disabled = !ready;
        b.classList.toggle("is-selected", ready && b.dataset.mode === mode);
      });
      var send = document.getElementById("mood-send");
      if (send) {
        send.disabled = !(ready && mode);
        send.textContent = !ready ? "키워드를 " + min + "개 이상 골라 주세요"
          : (!mode ? "방식을 선택해 주세요" : "이 분위기로 신청하기");
      }
    }

    opt.keywords.forEach(function (kw) {
      chips.appendChild(el("button", {
        class: "mood-chip", type: "button", "data-kw": kw,
        onclick: function () {
          var i = selected.indexOf(kw);
          if (i >= 0) selected.splice(i, 1);
          else if (selected.length < max) selected.push(kw);
          update();
        }
      }, kw));
    });

    MODES.forEach(function (m) {
      modeBox.appendChild(el("button", {
        class: "mood-mode", type: "button", "data-mode": m.id,
        onclick: function () { mode = m.id; update(); }
      }, el("strong", null, m.title), el("span", null, m.desc)));
    });

    TO.ui.openModal({
      title: "지금 듣고 싶은 분위기",
      wide: true,
      body: el("div", null,
        el("p", { class: "modal-desc" }, "고른 분위기로 매장 음악이 만들어져요. 다른 테이블과 함께 듣는 음악이에요."),
        el("p", { class: "mood-step" }, "1. 분위기 고르기", countText),
        chips,
        el("p", { class: "mood-step" }, "2. 반영 방식"),
        modeBox
      ),
      buttons: [
        { text: "취소", onClick: TO.ui.closeModal },
        { text: "", kind: "primary", id: "mood-send", disabled: true, onClick: function () { submit(selected.slice(), mode); } }
      ]
    });
    update();
  }

  async function submit(keywords, mode) {
    if (sending) return;
    sending = true;
    var btn = document.getElementById("mood-send");
    if (btn) { btn.disabled = true; btn.textContent = "보내는 중..."; }
    try {
      await TO.api.sendMood(keywords, mode);
      TO.ui.closeModal();
      TO.ui.toast(mode === "add_one"
        ? "다음 곡으로 '" + keywords.join(", ") + "' 분위기를 준비할게요"
        : "'" + keywords.join(", ") + "' 분위기로 플레이리스트를 다시 만들게요");
    } catch (e) {
      TO.ui.toast(e.message, true);
      if (btn) { btn.disabled = false; btn.textContent = "이 분위기로 신청하기"; }
    } finally {
      sending = false;
    }
  }

  document.getElementById("btn-mood").addEventListener("click", open);

  return { open: open };
})();
