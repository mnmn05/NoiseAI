/* 메뉴 데이터 (임시)
 * img 에 이미지 경로를 넣으면 사진이 나온다. 예) img: "img/kimchi-jjigae.jpg"
 * tag: "BEST" | "NEW" 등, soldout: true 면 품절 처리
 */
TO.menuData = {
  categories: [
    { id: "soup", name: "국물" },
    { id: "stirfry", name: "볶음" },
    { id: "side", name: "사이드" },
    { id: "drink", name: "음료" },
    { id: "alcohol", name: "주류" },
    { id: "dessert", name: "디저트" }
  ],
  items: [
    { id: "s1", cat: "soup", name: "김치찌개", price: 9000, desc: "돼지고기 듬뿍, 묵은지", tag: "BEST" },
    { id: "s2", cat: "soup", name: "부대찌개", price: 22000, desc: "2인분, 라면사리 포함" },
    { id: "s3", cat: "soup", name: "어묵탕", price: 16000, desc: "모둠어묵, 시원한 국물" },
    { id: "s4", cat: "soup", name: "짬뽕탕", price: 19000, desc: "해물 가득, 얼큰한 맛", tag: "NEW" },
    { id: "s5", cat: "soup", name: "알탕", price: 20000, desc: "명란, 곤이, 미나리" },

    { id: "f1", cat: "stirfry", name: "제육볶음", price: 15000, desc: "불향 가득 매콤 제육", tag: "BEST" },
    { id: "f2", cat: "stirfry", name: "오징어볶음", price: 17000, desc: "통통한 오징어, 야채" },
    { id: "f3", cat: "stirfry", name: "닭갈비", price: 18000, desc: "춘천식, 치즈 추가 가능" },
    { id: "f4", cat: "stirfry", name: "쭈꾸미볶음", price: 19000, desc: "매운맛 선택 가능" },
    { id: "f5", cat: "stirfry", name: "소세지야채볶음", price: 14000, desc: "케첩 소스, 양파, 피망" },

    { id: "d1", cat: "side", name: "계란말이", price: 9000, desc: "대파, 당근 넣은 두툼한" },
    { id: "d2", cat: "side", name: "감자튀김", price: 7000, desc: "케이준 시즈닝" },
    { id: "d3", cat: "side", name: "치즈볼", price: 6000, desc: "5개" },
    { id: "d4", cat: "side", name: "공기밥", price: 1000, desc: "" },
    { id: "d5", cat: "side", name: "라면사리", price: 2000, desc: "", soldout: true },

    { id: "b1", cat: "drink", name: "콜라", price: 2000, desc: "355ml" },
    { id: "b2", cat: "drink", name: "제로콜라", price: 2000, desc: "355ml" },
    { id: "b3", cat: "drink", name: "사이다", price: 2000, desc: "355ml" },
    { id: "b4", cat: "drink", name: "아이스티", price: 3000, desc: "복숭아" },

    { id: "a1", cat: "alcohol", name: "참이슬", price: 5000, desc: "360ml" },
    { id: "a2", cat: "alcohol", name: "처음처럼", price: 5000, desc: "360ml" },
    { id: "a3", cat: "alcohol", name: "카스", price: 5000, desc: "500ml" },
    { id: "a4", cat: "alcohol", name: "테라", price: 5000, desc: "500ml" },
    { id: "a5", cat: "alcohol", name: "생맥주 500", price: 4500, desc: "", tag: "BEST" },
    { id: "a6", cat: "alcohol", name: "막걸리", price: 5000, desc: "장수 생막걸리" },

    { id: "e1", cat: "dessert", name: "아이스크림", price: 3000, desc: "바닐라" },
    { id: "e2", cat: "dessert", name: "식혜", price: 3000, desc: "살얼음 동동" },
    { id: "e3", cat: "dessert", name: "과일 화채", price: 12000, desc: "제철 과일" }
  ]
};
