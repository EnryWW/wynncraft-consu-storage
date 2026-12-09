// ==========================================================
//  DỮ LIỆU CONSU (consumable)
//  Sửa trực tiếp file này, hoặc dùng nút "Xuất data.js" trên web
//  rồi chép file tải về đè lên file này.
//
//  materials:   materials CỐ ĐỊNH theo loại — mọi consu cùng loại dùng chung
//                 (tier = số sao 1-3)
//  consumables: danh sách consu đã lưu
//    - effects: min/max giống bảng trên WynnBuilder; stat dạng % ghi luôn trong tên ("Fire Damage %")
//    - duration: tính bằng giây, dạng "min-max"
// ==========================================================
window.WYNN_DATA = {
  materials: {
    food: [
      { name: "Mahseer Meat", qty: 14, tier: 1 },
      { name: "Heather Grains", qty: 7, tier: 1 }
    ],
    potion: [
      { name: "Mahseer Oil", qty: 7, tier: 1 },
      { name: "Heather Grains", qty: 14, tier: 1 }
    ],
    scroll: [
      { name: "Mahseer Oil", qty: 7, tier: 1 },
      { name: "Redwood Paper", qty: 7, tier: 1 }
    ]
  },

  consumables: [
    {
      id: "def-agi",
      name: "Def/Agi",
      type: "potion",
      level: "117-119",
      ingredients: [
        { name: "Rock-Hard Beak", qty: 5 },
        { name: "Oddly Untouched Marshmallow", qty: 1 }
      ],
      effects: [
        { stat: "Defense", min: 10, max: 30 },
        { stat: "Agility", min: 10, max: 30 }
      ],
      charges: 3,
      duration: "810-816",
      hash: "CR-4aKaKaKawaKaKig00",
      note: ""
    }
  ]
};
