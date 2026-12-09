// ==========================================================
//  DỮ LIỆU CONSUMABLES
//  Sửa trực tiếp file này, hoặc dùng nút "Xuất data.js" trên web
//  rồi chép file tải về đè lên file này.
//
//  materialPresets: materials mặc định theo level + loại
//                   (dùng để tự điền khi thêm consumable mới)
//  consumables:     danh sách consumable đã lưu
//    - tier: số sao của material (1-3)
//    - effects: min/max giống bảng trên WynnBuilder, unit tuỳ chọn ("%", "/3s"...)
// ==========================================================
window.WYNN_DATA = {
  materialPresets: {
    "117-119": {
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
    }
  },

  consumables: [
    {
      id: "def-agi",
      name: "Def/Agi",
      type: "potion",
      level: "117-119",
      materials: [
        { name: "Mahseer Oil", qty: 7, tier: 1 },
        { name: "Heather Grains", qty: 14, tier: 1 }
      ],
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
