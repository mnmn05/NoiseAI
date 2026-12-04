/* 가게 공개 혼잡 페이지
 * 주소: public.html?id=<가게 공개 ID>   (점주 정보 조회 시 받는 public_id)
 * 백엔드 GET /api/public/status/{public_id} 를 30초마다 다시 불러온다.
 */
(function () {
  "use strict";

  var REFRESH_MS = 30000;
  var publicId = new URLSearchParams(location.search).get("id");
  var $ = function (id) { return document.getElementById(id); };

  function hourText(h) {
    if (h === 0) return "자정";
    if (h < 12) return "오전 " + h + "시";
    if (h === 12) return "낮 12시";
    return "오후 " + (h - 12) + "시";
  }

  function waitText(min, free) {
    if (min === null || min === undefined) return "정보 없음";
    if (min === 0) return free ? "바로 입장" : "곧 입장";
    return "약 " + min + "분";
  }

  function render(d) {
    document.title = d.store_name + " · 지금 매장 상황";
    $("store-name").textContent = d.store_name;
    $("status-card").dataset.level = d.crowd_level;
    $("crowd-label").textContent = d.crowd_label;
    $("message").textContent = d.message;
    $("wait").textContent = waitText(d.expected_wait_min, d.free_seats);
    $("free").textContent = d.free_seats === null || d.free_seats === undefined ? "-" : d.free_seats + "석";
    $("noise").textContent = d.avg_db === null || d.avg_db === undefined ? "-" : Math.round(d.avg_db) + "dB";

    var ul = $("quiet-hours");
    ul.replaceChildren();
    if (!d.quiet_hours || !d.quiet_hours.length) {
      var li = document.createElement("li");
      li.className = "is-empty";
      li.textContent = "아직 기록이 부족해요";
      ul.appendChild(li);
    } else {
      d.quiet_hours
        .slice()
        .sort(function (a, b) { return a.hour - b.hour; })
        .forEach(function (q) {
          var li = document.createElement("li");
          li.textContent = hourText(q.hour);
          ul.appendChild(li);
        });
    }

    var t = new Date(d.updated_at);
    $("updated").textContent = t.toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" }) + " 기준 · 30초마다 갱신";
  }

  function showError(msg) {
    var main = document.querySelector(".pub");
    var box = document.createElement("div");
    box.className = "pub-error";
    box.textContent = msg;
    main.replaceChildren(box);
  }

  async function load() {
    try {
      render(await TO.api.publicStatus(publicId));
    } catch (e) {
      if (e.status === 404) { showError("가게를 찾을 수 없어요. 링크를 다시 확인해 주세요."); return false; }
      $("updated").textContent = "연결이 불안정해요. 잠시 후 다시 시도할게요";
    }
    return true;
  }

  if (!publicId) {
    showError("가게 링크가 올바르지 않아요. (주소 끝에 ?id=가게ID 가 필요해요)");
    return;
  }

  $("btn-refresh").addEventListener("click", load);
  load().then(function (ok) { if (ok) setInterval(load, REFRESH_MS); });
})();
