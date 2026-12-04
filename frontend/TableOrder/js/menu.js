/* 왼쪽 카테고리 + 메뉴 목록 */
TO.menu = (function () {
  "use strict";

  var el = TO.ui.el;
  var data = TO.menuData;
  var catList = document.getElementById("category-list");
  var grid = document.getElementById("menu-grid");
  var title = document.getElementById("menu-title");
  var count = document.getElementById("menu-count");
  var current = data.categories[0].id;

  function renderCategories() {
    catList.replaceChildren();
    data.categories.forEach(function (c) {
      catList.appendChild(el("button", {
        class: "side-cat" + (c.id === current ? " is-active" : ""),
        type: "button",
        onclick: function () { select(c.id); }
      }, c.name));
    });
  }

  function card(item) {
    var inCart = TO.cart.qtyOf(item.id);
    var thumb = el("div", { class: "menu-thumb" },
      item.img ? el("img", { src: item.img, alt: item.name }) : "이미지 준비중",
      item.soldout ? el("span", { class: "menu-tag is-soldout" }, "품절")
        : (item.tag ? el("span", { class: "menu-tag" }, item.tag) : null),
      inCart ? el("span", { class: "menu-in-cart" }, String(inCart)) : null
    );
    return el("button", {
      class: "menu-card" + (item.soldout ? " is-soldout" : ""),
      type: "button",
      disabled: !!item.soldout,
      onclick: function () { TO.cart.add(item); }
    },
      thumb,
      el("div", { class: "menu-info" },
        el("p", { class: "menu-name" }, item.name),
        item.desc ? el("p", { class: "menu-desc" }, item.desc) : null,
        el("p", { class: "menu-price" }, TO.ui.won(item.price))
      )
    );
  }

  function renderItems() {
    var cat = data.categories.filter(function (c) { return c.id === current; })[0];
    var items = data.items.filter(function (i) { return i.cat === current; });
    title.textContent = cat.name;
    count.textContent = items.length + "개";
    grid.replaceChildren.apply(grid, items.map(card));
  }

  function select(catId) {
    current = catId;
    renderCategories();
    renderItems();
    grid.scrollTop = 0;
  }

  function reset() { select(data.categories[0].id); }

  return { render: function () { renderCategories(); renderItems(); }, refreshItems: renderItems, reset: reset };
})();
