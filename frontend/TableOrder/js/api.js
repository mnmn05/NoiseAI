/* 백엔드 API 호출 */
TO.api = (function () {
  "use strict";

  function errorText(status, body) {
    var d = body && body.detail;
    if (typeof d === "string") return d;
    if (Array.isArray(d) && d.length) return d.map(function (e) { return e.msg; }).join(" / ");
    if (status === 0) return "서버에 연결할 수 없어요";
    return "요청이 실패했어요 (" + status + ")";
  }

  async function request(method, path, json) {
    var opts = { method: method, headers: {} };
    if (json !== undefined) {
      opts.headers["Content-Type"] = "application/json";
      opts.body = JSON.stringify(json);
    }
    var res;
    try {
      res = await fetch(TO.config.apiBase() + path, opts);
    } catch (e) {
      var ne = new Error(errorText(0)); ne.status = 0; throw ne;
    }
    var text = await res.text();
    var data = null;
    if (text) { try { data = JSON.parse(text); } catch (e) { data = text; } }
    if (!res.ok) {
      var err = new Error(errorText(res.status, data)); err.status = res.status; throw err;
    }
    return data;
  }

  function needStore() {
    var id = TO.config.storeId();
    if (!id) { var e = new Error("매장 ID가 설정되지 않았어요"); e.status = -1; throw e; }
    return id;
  }

  return {
    // 좌석: event = "occupy" | "release"
    seatEvent: function (seatId, event, partySize) {
      return request("POST", "/api/seats/event",
        { user_id: needStore(), seat_id: seatId, event: event, party_size: partySize || null });
    },
    seats: function () {
      return request("GET", "/api/seats?user_id=" + encodeURIComponent(needStore()));
    },
    // 분위기: mode = "add_one" | "rebuild"
    feedbackOptions: function () { return request("GET", "/api/feedback/options"); },
    sendMood: function (keywords, mode) {
      return request("POST", "/api/feedback", { user_id: needStore(), keywords: keywords, mode: mode });
    },
    publicStatus: function (publicId) {
      return request("GET", "/api/public/status/" + encodeURIComponent(publicId));
    }
  };
})();
