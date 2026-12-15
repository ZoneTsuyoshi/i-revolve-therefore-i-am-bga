// 文字なしの面に、画面で文字・アイコンを重ねる領域（仕様書 012 §13.4）。
// 生成物: `npm run build:card-faces`（scripts/build-card-regions.mjs）が scripts/card-faces/data/ の定数から書く。手で編集しない。
// 領域は {x, y, w, h}（カードの幅・高さに対する %。CSS の left・top・width・height にそのまま使える）。
// floorSlot: 部屋の想い出カードの置き場（床の面に印刷された扉の台座。床の幅 W に対する比 left・width・bottom。bottom は床の上端から台座の下端まで。015 §1）。iconCenters: 結晶・塊の本体の重心（015 §3）。
// memory: frame 額 / art 絵の窓 / paper 紙の面（無地）/ name 名前 / text 効果文（効果のあるカードだけ）/ recall 想起効果の列 /
//   energy・score 塊・結晶 / energyNum・scoreNum その本体の重心を中心にした数字の箱（015 §3）/ keys 鍵の置き場（鍵の本数だけ）/ level（I・II）/ no（No.N）。
// floor: panel 下のパネル / name 部屋名 / actions アイコンと数字の列 / bonus 周遊ボーナスの欄（レベル 2 のみ）。
// ego・enhanced: name / text / figure。objective: conditionTitle・scoreTitle（見出し CONDITION・SCORE の位置。字は面に焼かず画面で重ねる）/ condition / conditionFigure / x（X の式）/ thresholds（しきい値の行）/ crystals（結晶の行）。
// spirit: title（Tier N）/ costTitle・costBody / bonusTitle・bonusBody（欄の見出しの行と中身の行。第三の強化自我の札は icons の tile_enhanced_ego）。erev: name。
export const CARD_REGIONS = {
 version: 1,
 memoryVariant: 'A',
 iconCenters: {
  energy: [
   0.488,
   0.506
  ],
  score: [
   0.438,
   0.393
  ]
 },
 floorSlot: {
  bottom: 0.3178,
  left: 0.143,
  px: [
   144,
   865,
   320,
   1007
  ],
  width: 0.716
 },
 cards: {
  M001: {
   kind: 'memory',
   level: 1,
   effect: false,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 58.13, w: 72, h: 38.85 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 }
   }
  },
  M002: {
   kind: 'memory',
   level: 1,
   effect: false,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 58.13, w: 72, h: 38.85 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 }
   }
  },
  M003: {
   kind: 'memory',
   level: 1,
   effect: false,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 58.13, w: 72, h: 38.85 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 }
   }
  },
  M004: {
   kind: 'memory',
   level: 1,
   effect: false,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 58.13, w: 72, h: 38.85 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 }
   }
  },
  M005: {
   kind: 'memory',
   level: 1,
   effect: false,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 58.13, w: 72, h: 38.85 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 }
   }
  },
  M006: {
   kind: 'memory',
   level: 1,
   effect: false,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 58.13, w: 72, h: 38.85 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 }
   }
  },
  M007: {
   kind: 'memory',
   level: 1,
   effect: false,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 58.13, w: 72, h: 38.85 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 }
   }
  },
  M008: {
   kind: 'memory',
   level: 1,
   effect: false,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 58.13, w: 72, h: 38.85 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 }
   }
  },
  M009: {
   kind: 'memory',
   level: 1,
   effect: false,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 58.13, w: 72, h: 38.85 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 }
   }
  },
  M010: {
   kind: 'memory',
   level: 1,
   effect: false,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 58.13, w: 72, h: 38.85 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 }
   }
  },
  M011: {
   kind: 'memory',
   level: 1,
   effect: false,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 58.13, w: 72, h: 38.85 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 }
   }
  },
  M012: {
   kind: 'memory',
   level: 1,
   effect: false,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 58.13, w: 72, h: 38.85 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 }
   }
  },
  M013: {
   kind: 'memory',
   level: 1,
   effect: false,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 58.13, w: 72, h: 38.85 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 }
   }
  },
  M014: {
   kind: 'memory',
   level: 1,
   effect: false,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 58.13, w: 72, h: 38.85 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 }
   }
  },
  M015: {
   kind: 'memory',
   level: 1,
   effect: false,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 58.13, w: 72, h: 38.85 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 }
   }
  },
  M016: {
   kind: 'memory',
   level: 1,
   effect: false,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 58.13, w: 72, h: 38.85 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 }
   }
  },
  M017: {
   kind: 'memory',
   level: 1,
   effect: false,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 58.13, w: 72, h: 38.85 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 }
   }
  },
  M018: {
   kind: 'memory',
   level: 1,
   effect: false,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 58.13, w: 72, h: 38.85 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 }
   }
  },
  M019: {
   kind: 'memory',
   level: 1,
   effect: false,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 58.13, w: 72, h: 38.85 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 }
   }
  },
  M020: {
   kind: 'memory',
   level: 1,
   effect: false,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 58.13, w: 72, h: 38.85 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 }
   }
  },
  M021: {
   kind: 'memory',
   level: 1,
   effect: false,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 58.13, w: 72, h: 38.85 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 }
   }
  },
  M022: {
   kind: 'memory',
   level: 1,
   effect: false,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 58.13, w: 72, h: 38.85 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 }
   }
  },
  M023: {
   kind: 'memory',
   level: 1,
   effect: false,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 58.13, w: 72, h: 38.85 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 }
   }
  },
  M024: {
   kind: 'memory',
   level: 1,
   effect: false,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 58.13, w: 72, h: 38.85 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 }
   }
  },
  M025: {
   kind: 'memory',
   level: 1,
   effect: false,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 58.13, w: 72, h: 38.85 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 }
   }
  },
  M026: {
   kind: 'memory',
   level: 1,
   effect: false,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 58.13, w: 72, h: 38.85 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 }
   }
  },
  M027: {
   kind: 'memory',
   level: 1,
   effect: false,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 58.13, w: 72, h: 38.85 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 }
   }
  },
  M028: {
   kind: 'memory',
   level: 1,
   effect: false,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 58.13, w: 72, h: 38.85 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 }
   }
  },
  M029: {
   kind: 'memory',
   level: 1,
   effect: false,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 58.13, w: 72, h: 38.85 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 }
   }
  },
  M030: {
   kind: 'memory',
   level: 1,
   effect: false,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 58.13, w: 72, h: 38.85 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 }
   }
  },
  M031: {
   kind: 'memory',
   level: 1,
   effect: false,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 58.13, w: 72, h: 38.85 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 }
   }
  },
  M032: {
   kind: 'memory',
   level: 1,
   effect: false,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 58.13, w: 72, h: 38.85 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 }
   }
  },
  M033: {
   kind: 'memory',
   level: 1,
   effect: false,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 58.13, w: 72, h: 38.85 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 }
   }
  },
  M034: {
   kind: 'memory',
   level: 1,
   effect: false,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 58.13, w: 72, h: 38.85 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 }
   }
  },
  M035: {
   kind: 'memory',
   level: 1,
   effect: false,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 58.13, w: 72, h: 38.85 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 }
   }
  },
  M036: {
   kind: 'memory',
   level: 1,
   effect: false,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 58.13, w: 72, h: 38.85 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 }
   }
  },
  M037: {
   kind: 'memory',
   level: 1,
   effect: false,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 58.13, w: 72, h: 38.85 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 }
   }
  },
  M038: {
   kind: 'memory',
   level: 1,
   effect: false,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 58.13, w: 72, h: 38.85 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 }
   }
  },
  M039: {
   kind: 'memory',
   level: 1,
   effect: false,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 58.13, w: 72, h: 38.85 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 }
   }
  },
  M040: {
   kind: 'memory',
   level: 1,
   effect: false,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 58.13, w: 72, h: 38.85 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 }
   }
  },
  M041: {
   kind: 'memory',
   level: 1,
   effect: false,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 58.13, w: 72, h: 38.85 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 }
   }
  },
  M042: {
   kind: 'memory',
   level: 1,
   effect: false,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 58.13, w: 72, h: 38.85 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 }
   }
  },
  M043: {
   kind: 'memory',
   level: 1,
   effect: false,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 58.13, w: 72, h: 38.85 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 }
   }
  },
  M044: {
   kind: 'memory',
   level: 1,
   effect: false,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 58.13, w: 72, h: 38.85 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 }
   }
  },
  M045: {
   kind: 'memory',
   level: 1,
   effect: false,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 58.13, w: 72, h: 38.85 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 }
   }
  },
  M046: {
   kind: 'memory',
   level: 1,
   effect: false,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 58.13, w: 72, h: 38.85 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 }
   }
  },
  M047: {
   kind: 'memory',
   level: 1,
   effect: false,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 58.13, w: 72, h: 38.85 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 }
   }
  },
  M048: {
   kind: 'memory',
   level: 1,
   effect: false,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 58.13, w: 72, h: 38.85 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 }
   }
  },
  M049: {
   kind: 'memory',
   level: 1,
   effect: false,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 58.13, w: 72, h: 38.85 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 }
   }
  },
  M050: {
   kind: 'memory',
   level: 1,
   effect: false,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 58.13, w: 72, h: 38.85 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 }
   }
  },
  M051: {
   kind: 'memory',
   level: 1,
   effect: false,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 58.13, w: 72, h: 38.85 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 }
   }
  },
  M052: {
   kind: 'memory',
   level: 1,
   effect: true,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 85.86, w: 72, h: 11.12 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 },
    text: { x: 6.4, y: 58.13, w: 67.2, h: 27.73 }
   }
  },
  M053: {
   kind: 'memory',
   level: 1,
   effect: true,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 85.86, w: 72, h: 11.12 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 },
    text: { x: 6.4, y: 58.13, w: 67.2, h: 27.73 }
   }
  },
  M054: {
   kind: 'memory',
   level: 1,
   effect: true,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 85.86, w: 72, h: 11.12 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 },
    text: { x: 6.4, y: 58.13, w: 67.2, h: 27.73 }
   }
  },
  M055: {
   kind: 'memory',
   level: 1,
   effect: true,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 85.86, w: 72, h: 11.12 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 },
    text: { x: 6.4, y: 58.13, w: 67.2, h: 27.73 }
   }
  },
  M056: {
   kind: 'memory',
   level: 1,
   effect: true,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 85.86, w: 72, h: 11.12 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 },
    text: { x: 6.4, y: 58.13, w: 67.2, h: 27.73 }
   }
  },
  M057: {
   kind: 'memory',
   level: 1,
   effect: true,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 85.86, w: 72, h: 11.12 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 },
    text: { x: 6.4, y: 58.13, w: 67.2, h: 27.73 }
   }
  },
  M058: {
   kind: 'memory',
   level: 1,
   effect: true,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 85.86, w: 72, h: 11.12 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 },
    text: { x: 6.4, y: 58.13, w: 67.2, h: 27.73 }
   }
  },
  M059: {
   kind: 'memory',
   level: 1,
   effect: true,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 85.86, w: 72, h: 11.12 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 },
    text: { x: 6.4, y: 58.13, w: 67.2, h: 27.73 }
   }
  },
  M060: {
   kind: 'memory',
   level: 1,
   effect: true,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 85.86, w: 72, h: 11.12 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 },
    text: { x: 6.4, y: 58.13, w: 67.2, h: 27.73 }
   }
  },
  M061: {
   kind: 'memory',
   level: 1,
   effect: true,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 85.86, w: 72, h: 11.12 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 },
    text: { x: 6.4, y: 58.13, w: 67.2, h: 27.73 }
   }
  },
  M062: {
   kind: 'memory',
   level: 1,
   effect: true,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 85.86, w: 72, h: 11.12 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 },
    text: { x: 6.4, y: 58.13, w: 67.2, h: 27.73 }
   }
  },
  M063: {
   kind: 'memory',
   level: 1,
   effect: true,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 85.86, w: 72, h: 11.12 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 },
    text: { x: 6.4, y: 58.13, w: 67.2, h: 27.73 }
   }
  },
  M064: {
   kind: 'memory',
   level: 1,
   effect: true,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 85.86, w: 72, h: 11.12 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 },
    text: { x: 6.4, y: 58.13, w: 67.2, h: 27.73 }
   }
  },
  M065: {
   kind: 'memory',
   level: 1,
   effect: true,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 85.86, w: 72, h: 11.12 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 },
    text: { x: 6.4, y: 58.13, w: 67.2, h: 27.73 }
   }
  },
  M066: {
   kind: 'memory',
   level: 1,
   effect: true,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 85.86, w: 72, h: 11.12 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 },
    text: { x: 6.4, y: 58.13, w: 67.2, h: 27.73 }
   }
  },
  M067: {
   kind: 'memory',
   level: 1,
   effect: true,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 85.86, w: 72, h: 11.12 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 },
    text: { x: 6.4, y: 58.13, w: 67.2, h: 27.73 }
   }
  },
  M068: {
   kind: 'memory',
   level: 1,
   effect: true,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 85.86, w: 72, h: 11.12 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 },
    text: { x: 6.4, y: 58.13, w: 67.2, h: 27.73 }
   }
  },
  M069: {
   kind: 'memory',
   level: 1,
   effect: true,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 85.86, w: 72, h: 11.12 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 },
    text: { x: 6.4, y: 58.13, w: 67.2, h: 27.73 }
   }
  },
  M070: {
   kind: 'memory',
   level: 1,
   effect: true,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 85.86, w: 72, h: 11.12 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 },
    text: { x: 6.4, y: 58.13, w: 67.2, h: 27.73 }
   }
  },
  M071: {
   kind: 'memory',
   level: 1,
   effect: true,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 85.86, w: 72, h: 11.12 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 },
    text: { x: 6.4, y: 58.13, w: 67.2, h: 27.73 }
   }
  },
  M072: {
   kind: 'memory',
   level: 1,
   effect: true,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 85.86, w: 72, h: 11.12 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 },
    text: { x: 6.4, y: 58.13, w: 67.2, h: 27.73 }
   }
  },
  M073: {
   kind: 'memory',
   level: 1,
   effect: true,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 85.86, w: 72, h: 11.12 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 },
    text: { x: 6.4, y: 58.13, w: 67.2, h: 27.73 }
   }
  },
  M074: {
   kind: 'memory',
   level: 1,
   effect: true,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 85.86, w: 72, h: 11.12 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 },
    text: { x: 6.4, y: 58.13, w: 67.2, h: 27.73 }
   }
  },
  M075: {
   kind: 'memory',
   level: 1,
   effect: true,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 85.86, w: 72, h: 11.12 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 },
    text: { x: 6.4, y: 58.13, w: 67.2, h: 27.73 }
   }
  },
  M076: {
   kind: 'memory',
   level: 1,
   effect: true,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 85.86, w: 72, h: 11.12 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 },
    text: { x: 6.4, y: 58.13, w: 67.2, h: 27.73 }
   }
  },
  M077: {
   kind: 'memory',
   level: 1,
   effect: true,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 85.86, w: 72, h: 11.12 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 },
    text: { x: 6.4, y: 58.13, w: 67.2, h: 27.73 }
   }
  },
  M078: {
   kind: 'memory',
   level: 1,
   effect: true,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 85.86, w: 72, h: 11.12 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 },
    text: { x: 6.4, y: 58.13, w: 67.2, h: 27.73 }
   }
  },
  M079: {
   kind: 'memory',
   level: 1,
   effect: true,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 85.86, w: 72, h: 11.12 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 },
    text: { x: 6.4, y: 58.13, w: 67.2, h: 27.73 }
   }
  },
  M080: {
   kind: 'memory',
   level: 1,
   effect: true,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 85.86, w: 72, h: 11.12 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 },
    text: { x: 6.4, y: 58.13, w: 67.2, h: 27.73 }
   }
  },
  M081: {
   kind: 'memory',
   level: 1,
   effect: true,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 85.86, w: 72, h: 11.12 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 },
    text: { x: 6.4, y: 58.13, w: 67.2, h: 27.73 }
   }
  },
  M082: {
   kind: 'memory',
   level: 1,
   effect: false,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 58.13, w: 72, h: 38.85 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 },
     { x: 79, y: 47.37, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 }
   }
  },
  M083: {
   kind: 'memory',
   level: 1,
   effect: false,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 58.13, w: 72, h: 38.85 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 },
     { x: 79, y: 47.37, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 }
   }
  },
  M084: {
   kind: 'memory',
   level: 1,
   effect: false,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 58.13, w: 72, h: 38.85 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 },
     { x: 79, y: 47.37, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 }
   }
  },
  M085: {
   kind: 'memory',
   level: 2,
   effect: true,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 85.86, w: 72, h: 11.12 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 },
     { x: 79, y: 47.37, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 },
    text: { x: 6.4, y: 58.13, w: 67.2, h: 27.73 }
   }
  },
  M086: {
   kind: 'memory',
   level: 2,
   effect: true,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 85.86, w: 72, h: 11.12 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 },
     { x: 79, y: 47.37, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 },
    text: { x: 6.4, y: 58.13, w: 67.2, h: 27.73 }
   }
  },
  M087: {
   kind: 'memory',
   level: 2,
   effect: true,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 85.86, w: 72, h: 11.12 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 },
     { x: 79, y: 47.37, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 },
    text: { x: 6.4, y: 58.13, w: 67.2, h: 27.73 }
   }
  },
  M088: {
   kind: 'memory',
   level: 2,
   effect: true,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 85.86, w: 72, h: 11.12 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 },
     { x: 79, y: 47.37, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 },
    text: { x: 6.4, y: 58.13, w: 67.2, h: 27.73 }
   }
  },
  M089: {
   kind: 'memory',
   level: 2,
   effect: true,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 85.86, w: 72, h: 11.12 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 },
     { x: 79, y: 47.37, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 },
    text: { x: 6.4, y: 58.13, w: 67.2, h: 27.73 }
   }
  },
  M090: {
   kind: 'memory',
   level: 2,
   effect: true,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 85.86, w: 72, h: 11.12 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 },
     { x: 79, y: 47.37, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 },
    text: { x: 6.4, y: 58.13, w: 67.2, h: 27.73 }
   }
  },
  M091: {
   kind: 'memory',
   level: 2,
   effect: false,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 58.13, w: 72, h: 38.85 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 },
     { x: 79, y: 47.37, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 }
   }
  },
  M092: {
   kind: 'memory',
   level: 2,
   effect: false,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 58.13, w: 72, h: 38.85 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 },
     { x: 79, y: 47.37, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 }
   }
  },
  M093: {
   kind: 'memory',
   level: 2,
   effect: false,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 58.13, w: 72, h: 38.85 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 },
     { x: 79, y: 47.37, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 }
   }
  },
  M094: {
   kind: 'memory',
   level: 2,
   effect: true,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 85.86, w: 72, h: 11.12 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 },
     { x: 79, y: 47.37, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 },
    text: { x: 6.4, y: 58.13, w: 67.2, h: 27.73 }
   }
  },
  M095: {
   kind: 'memory',
   level: 2,
   effect: true,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 85.86, w: 72, h: 11.12 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 },
     { x: 79, y: 47.37, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 },
    text: { x: 6.4, y: 58.13, w: 67.2, h: 27.73 }
   }
  },
  M096: {
   kind: 'memory',
   level: 2,
   effect: true,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 85.86, w: 72, h: 11.12 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 },
     { x: 79, y: 47.37, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 },
    text: { x: 6.4, y: 58.13, w: 67.2, h: 27.73 }
   }
  },
  M097: {
   kind: 'memory',
   level: 2,
   effect: true,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 85.86, w: 72, h: 11.12 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 },
     { x: 79, y: 47.37, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 },
    text: { x: 6.4, y: 58.13, w: 67.2, h: 27.73 }
   }
  },
  M098: {
   kind: 'memory',
   level: 2,
   effect: true,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 85.86, w: 72, h: 11.12 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 },
     { x: 79, y: 47.37, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 },
    text: { x: 6.4, y: 58.13, w: 67.2, h: 27.73 }
   }
  },
  M099: {
   kind: 'memory',
   level: 2,
   effect: true,
   regions: {
    frame: { x: 4, y: 2.87, w: 72, h: 40.19 },
    art: { x: 14.89, y: 9.74, w: 47.99, h: 26.59 },
    paper: { x: 4, y: 44.5, w: 72, h: 53.35 },
    name: { x: 4, y: 44.5, w: 72, h: 13.64 },
    recall: { x: 4, y: 85.86, w: 72, h: 11.12 },
    energy: { x: 1, y: 0.72, w: 21.05, h: 16.2 },
    score: { x: 78.96, y: 1.44, w: 19.04, h: 19.98 },
    keys: [
     { x: 79, y: 22.97, w: 19, h: 23.68 },
     { x: 79, y: 47.37, w: 19, h: 23.68 }
    ],
    level: { x: 83, y: 84.21, w: 14, h: 8.61 },
    no: { x: 75, y: 92.82, w: 22, h: 5.02 },
    energyNum: { x: 0.87, y: 4.09, w: 21.05, h: 9.72 },
    scoreNum: { x: 77.89, y: 3.18, w: 19.04, h: 11.99 },
    text: { x: 6.4, y: 58.13, w: 67.2, h: 27.73 }
   }
  },
  F01: {
   kind: 'floor',
   level: 2,
   regions: {
    panel: { x: 1.2, y: 49.3, w: 75.8, h: 49.03 },
    name: { x: 1.2, y: 50.97, w: 75.8, h: 13.93 },
    actions: { x: 1.2, y: 64.9, w: 75.8, h: 33.43 },
    bonus: { x: 77, y: 49.3, w: 21.8, h: 49.03 }
   }
  },
  F02: {
   kind: 'floor',
   level: 1,
   regions: {
    panel: { x: 1.2, y: 49.3, w: 97.6, h: 49.03 },
    name: { x: 1.2, y: 50.97, w: 97.6, h: 13.93 },
    actions: { x: 1.2, y: 64.9, w: 97.6, h: 33.43 }
   }
  },
  F03: {
   kind: 'floor',
   level: 1,
   regions: {
    panel: { x: 1.2, y: 49.3, w: 97.6, h: 49.03 },
    name: { x: 1.2, y: 50.97, w: 97.6, h: 13.93 },
    actions: { x: 1.2, y: 64.9, w: 97.6, h: 33.43 }
   }
  },
  F04: {
   kind: 'floor',
   level: 2,
   regions: {
    panel: { x: 1.2, y: 49.3, w: 75.8, h: 49.03 },
    name: { x: 1.2, y: 50.97, w: 75.8, h: 13.93 },
    actions: { x: 1.2, y: 64.9, w: 75.8, h: 33.43 },
    bonus: { x: 77, y: 49.3, w: 21.8, h: 49.03 }
   }
  },
  F05: {
   kind: 'floor',
   level: 1,
   regions: {
    panel: { x: 1.2, y: 49.3, w: 97.6, h: 49.03 },
    name: { x: 1.2, y: 50.97, w: 97.6, h: 13.93 },
    actions: { x: 1.2, y: 64.9, w: 97.6, h: 33.43 }
   }
  },
  F06: {
   kind: 'floor',
   level: 1,
   regions: {
    panel: { x: 1.2, y: 49.3, w: 97.6, h: 49.03 },
    name: { x: 1.2, y: 50.97, w: 97.6, h: 13.93 },
    actions: { x: 1.2, y: 64.9, w: 97.6, h: 33.43 }
   }
  },
  F07: {
   kind: 'floor',
   level: 2,
   regions: {
    panel: { x: 1.2, y: 49.3, w: 75.8, h: 49.03 },
    name: { x: 1.2, y: 50.97, w: 75.8, h: 13.93 },
    actions: { x: 1.2, y: 64.9, w: 75.8, h: 33.43 },
    bonus: { x: 77, y: 49.3, w: 21.8, h: 49.03 }
   }
  },
  F08: {
   kind: 'floor',
   level: 1,
   regions: {
    panel: { x: 1.2, y: 49.3, w: 97.6, h: 49.03 },
    name: { x: 1.2, y: 50.97, w: 97.6, h: 13.93 },
    actions: { x: 1.2, y: 64.9, w: 97.6, h: 33.43 }
   }
  },
  F09: {
   kind: 'floor',
   level: 1,
   regions: {
    panel: { x: 1.2, y: 49.3, w: 97.6, h: 49.03 },
    name: { x: 1.2, y: 50.97, w: 97.6, h: 13.93 },
    actions: { x: 1.2, y: 64.9, w: 97.6, h: 33.43 }
   }
  },
  F10: {
   kind: 'floor',
   level: 2,
   regions: {
    panel: { x: 1.2, y: 49.3, w: 75.8, h: 49.03 },
    name: { x: 1.2, y: 50.97, w: 75.8, h: 13.93 },
    actions: { x: 1.2, y: 64.9, w: 75.8, h: 33.43 },
    bonus: { x: 77, y: 49.3, w: 21.8, h: 49.03 }
   }
  },
  F11: {
   kind: 'floor',
   level: 1,
   regions: {
    panel: { x: 1.2, y: 49.3, w: 97.6, h: 49.03 },
    name: { x: 1.2, y: 50.97, w: 97.6, h: 13.93 },
    actions: { x: 1.2, y: 64.9, w: 97.6, h: 33.43 }
   }
  },
  F12: {
   kind: 'floor',
   level: 1,
   regions: {
    panel: { x: 1.2, y: 49.3, w: 97.6, h: 49.03 },
    name: { x: 1.2, y: 50.97, w: 97.6, h: 13.93 },
    actions: { x: 1.2, y: 64.9, w: 97.6, h: 33.43 }
   }
  },
  I01: {
   kind: 'ego',
   regions: {
    name: { x: 48.16, y: 5.26, w: 40.71, h: 10.37 },
    text: { x: 45.18, y: 20.19, w: 50.65, h: 20.19 },
    figure: { x: 45.18, y: 42.05, w: 50.65, h: 53.39 }
   }
  },
  I02: {
   kind: 'ego',
   regions: {
    name: { x: 48.16, y: 5.26, w: 40.71, h: 10.37 },
    text: { x: 45.18, y: 20.19, w: 50.65, h: 15.49 },
    figure: { x: 45.18, y: 37.34, w: 50.65, h: 58.09 }
   }
  },
  I03: {
   kind: 'ego',
   regions: {
    name: { x: 48.16, y: 5.26, w: 40.71, h: 10.37 },
    text: { x: 45.18, y: 20.19, w: 50.65, h: 32.09 },
    figure: { x: 45.18, y: 53.94, w: 50.65, h: 41.49 }
   }
  },
  I04: {
   kind: 'ego',
   regions: {
    name: { x: 48.16, y: 5.26, w: 40.71, h: 10.37 },
    text: { x: 45.18, y: 20.19, w: 50.65, h: 33.75 },
    figure: { x: 45.18, y: 55.6, w: 50.65, h: 39.83 }
   }
  },
  I05: {
   kind: 'ego',
   regions: {
    name: { x: 48.16, y: 5.26, w: 40.71, h: 10.37 },
    text: { x: 45.18, y: 20.19, w: 50.65, h: 18.67 },
    figure: { x: 45.18, y: 40.53, w: 50.65, h: 54.91 }
   }
  },
  I06: {
   kind: 'ego',
   regions: {
    name: { x: 48.16, y: 5.26, w: 40.71, h: 10.37 },
    text: { x: 45.18, y: 20.19, w: 50.65, h: 21.72 },
    figure: { x: 45.18, y: 43.57, w: 50.65, h: 51.87 }
   }
  },
  I07: {
   kind: 'ego',
   regions: {
    name: { x: 48.16, y: 5.26, w: 40.71, h: 10.37 },
    text: { x: 45.18, y: 20.19, w: 50.65, h: 33.33 },
    figure: { x: 45.18, y: 55.19, w: 50.65, h: 40.25 }
   }
  },
  I08: {
   kind: 'ego',
   regions: {
    name: { x: 48.16, y: 5.26, w: 40.71, h: 10.37 },
    text: { x: 45.18, y: 20.19, w: 50.65, h: 29.46 },
    figure: { x: 45.18, y: 51.31, w: 50.65, h: 44.12 }
   }
  },
  E01: {
   kind: 'enhanced',
   regions: {
    name: { x: 48.16, y: 79.94, w: 40.71, h: 11.34 },
    text: { x: 45.18, y: 20.19, w: 50.65, h: 14.66 },
    figure: { x: 45.18, y: 35.68, w: 50.65, h: 39 }
   }
  },
  E02: {
   kind: 'enhanced',
   regions: {
    name: { x: 48.16, y: 79.94, w: 40.71, h: 11.34 },
    text: { x: 45.18, y: 20.19, w: 50.65, h: 14.66 },
    figure: { x: 45.18, y: 35.68, w: 50.65, h: 39 }
   }
  },
  E03: {
   kind: 'enhanced',
   regions: {
    name: { x: 48.16, y: 79.94, w: 40.71, h: 11.34 },
    text: { x: 45.18, y: 20.19, w: 50.65, h: 14.66 },
    figure: { x: 45.18, y: 35.68, w: 50.65, h: 39 }
   }
  },
  E04: {
   kind: 'enhanced',
   regions: {
    name: { x: 48.16, y: 79.94, w: 40.71, h: 11.34 },
    text: { x: 45.18, y: 20.19, w: 50.65, h: 14.66 },
    figure: { x: 45.18, y: 35.68, w: 50.65, h: 39 }
   }
  },
  E05: {
   kind: 'enhanced',
   regions: {
    name: { x: 48.16, y: 79.94, w: 40.71, h: 11.34 },
    text: { x: 45.18, y: 20.19, w: 50.65, h: 14.66 },
    figure: { x: 45.18, y: 35.68, w: 50.65, h: 39 }
   }
  },
  O001: {
   kind: 'objective',
   regions: {
    conditionTitle: { x: 10.92, y: 12.17, w: 27.31, h: 7.19 },
    condition: { x: 9.14, y: 33.89, w: 30.78, h: 26.97 },
    conditionFigure: { x: 9.14, y: 60.86, w: 30.78, h: 27.11 },
    scoreTitle: { x: 68.02, y: 12.17, w: 17.38, h: 7.19 },
    x: { x: 50.05, y: 25.17, w: 49.65, h: 21.16 },
    thresholds: { x: 50.05, y: 47.72, w: 49.65, h: 13.14 },
    crystals: { x: 50.05, y: 60.86, w: 49.65, h: 28.77 }
   }
  },
  O002: {
   kind: 'objective',
   regions: {
    conditionTitle: { x: 10.92, y: 12.17, w: 27.31, h: 7.19 },
    condition: { x: 9.14, y: 33.89, w: 30.78, h: 26.97 },
    conditionFigure: { x: 9.14, y: 60.86, w: 30.78, h: 27.11 },
    scoreTitle: { x: 68.02, y: 12.17, w: 17.38, h: 7.19 },
    x: { x: 50.05, y: 25.17, w: 49.65, h: 21.16 },
    thresholds: { x: 50.05, y: 47.72, w: 49.65, h: 13.14 },
    crystals: { x: 50.05, y: 60.86, w: 49.65, h: 28.77 }
   }
  },
  O003: {
   kind: 'objective',
   regions: {
    conditionTitle: { x: 10.92, y: 12.17, w: 27.31, h: 7.19 },
    condition: { x: 9.14, y: 33.89, w: 30.78, h: 26.97 },
    conditionFigure: { x: 9.14, y: 60.86, w: 30.78, h: 27.11 },
    scoreTitle: { x: 68.02, y: 12.17, w: 17.38, h: 7.19 },
    x: { x: 50.05, y: 25.17, w: 49.65, h: 21.16 },
    thresholds: { x: 50.05, y: 47.72, w: 49.65, h: 13.14 },
    crystals: { x: 50.05, y: 60.86, w: 49.65, h: 28.77 }
   }
  },
  O004: {
   kind: 'objective',
   regions: {
    conditionTitle: { x: 10.92, y: 12.17, w: 27.31, h: 7.19 },
    condition: { x: 9.14, y: 33.89, w: 30.78, h: 26.97 },
    conditionFigure: { x: 9.14, y: 60.86, w: 30.78, h: 27.11 },
    scoreTitle: { x: 68.02, y: 12.17, w: 17.38, h: 7.19 },
    x: { x: 50.05, y: 25.17, w: 49.65, h: 21.16 },
    thresholds: { x: 50.05, y: 47.72, w: 49.65, h: 13.14 },
    crystals: { x: 50.05, y: 60.86, w: 49.65, h: 28.77 }
   }
  },
  O005: {
   kind: 'objective',
   regions: {
    conditionTitle: { x: 10.92, y: 12.17, w: 27.31, h: 7.19 },
    condition: { x: 9.14, y: 33.89, w: 30.78, h: 26.97 },
    conditionFigure: { x: 9.14, y: 60.86, w: 30.78, h: 27.11 },
    scoreTitle: { x: 68.02, y: 12.17, w: 17.38, h: 7.19 },
    x: { x: 50.05, y: 25.17, w: 49.65, h: 21.16 },
    thresholds: { x: 50.05, y: 47.72, w: 49.65, h: 13.14 },
    crystals: { x: 50.05, y: 60.86, w: 49.65, h: 28.77 }
   }
  },
  O006: {
   kind: 'objective',
   regions: {
    conditionTitle: { x: 10.92, y: 12.17, w: 27.31, h: 7.19 },
    condition: { x: 9.14, y: 33.89, w: 30.78, h: 26.97 },
    conditionFigure: { x: 9.14, y: 60.86, w: 30.78, h: 27.11 },
    scoreTitle: { x: 68.02, y: 12.17, w: 17.38, h: 7.19 },
    x: { x: 50.05, y: 25.17, w: 49.65, h: 21.16 },
    thresholds: { x: 50.05, y: 47.72, w: 49.65, h: 13.14 },
    crystals: { x: 50.05, y: 60.86, w: 49.65, h: 28.77 }
   }
  },
  O007: {
   kind: 'objective',
   regions: {
    conditionTitle: { x: 10.92, y: 12.17, w: 27.31, h: 7.19 },
    condition: { x: 9.14, y: 33.89, w: 30.78, h: 26.97 },
    conditionFigure: { x: 9.14, y: 60.86, w: 30.78, h: 27.11 },
    scoreTitle: { x: 68.02, y: 12.17, w: 17.38, h: 7.19 },
    x: { x: 50.05, y: 25.17, w: 49.65, h: 21.16 },
    thresholds: { x: 50.05, y: 47.72, w: 49.65, h: 13.14 },
    crystals: { x: 50.05, y: 60.86, w: 49.65, h: 28.77 }
   }
  },
  R1A: {
   kind: 'spirit',
   regions: {
    title: { x: 41.21, y: 4.15, w: 17.38, h: 8.02 },
    costTitle: { x: 1.99, y: 48.96, w: 50.05, h: 9.6 },
    costBody: { x: 1.99, y: 58.56, w: 50.05, h: 38.4 },
    bonusTitle: { x: 54.02, y: 48.96, w: 43.99, h: 9.6 },
    bonusBody: { x: 54.02, y: 58.56, w: 43.99, h: 38.4 }
   }
  },
  R1B: {
   kind: 'spirit',
   regions: {
    title: { x: 41.21, y: 4.15, w: 17.38, h: 8.02 },
    costTitle: { x: 1.99, y: 48.96, w: 50.05, h: 9.6 },
    costBody: { x: 1.99, y: 58.56, w: 50.05, h: 38.4 },
    bonusTitle: { x: 54.02, y: 48.96, w: 43.99, h: 9.6 },
    bonusBody: { x: 54.02, y: 58.56, w: 43.99, h: 38.4 }
   }
  },
  R1C: {
   kind: 'spirit',
   regions: {
    title: { x: 41.21, y: 4.15, w: 17.38, h: 8.02 },
    costTitle: { x: 1.99, y: 48.96, w: 50.05, h: 9.6 },
    costBody: { x: 1.99, y: 58.56, w: 50.05, h: 38.4 },
    bonusTitle: { x: 54.02, y: 48.96, w: 43.99, h: 9.6 },
    bonusBody: { x: 54.02, y: 58.56, w: 43.99, h: 38.4 }
   }
  },
  R2: {
   kind: 'spirit',
   regions: {
    title: { x: 41.21, y: 4.15, w: 17.38, h: 8.02 },
    costTitle: { x: 1.99, y: 48.96, w: 50.05, h: 9.6 },
    costBody: { x: 1.99, y: 58.56, w: 50.05, h: 38.4 },
    bonusTitle: { x: 54.02, y: 48.96, w: 43.99, h: 9.6 },
    bonusBody: { x: 54.02, y: 58.56, w: 43.99, h: 38.4 }
   }
  },
  R3A: {
   kind: 'spirit',
   regions: {
    title: { x: 41.21, y: 4.15, w: 17.38, h: 8.02 },
    costTitle: { x: 1.99, y: 48.96, w: 50.05, h: 9.6 },
    costBody: { x: 1.99, y: 58.56, w: 50.05, h: 38.4 },
    bonusTitle: { x: 54.02, y: 48.96, w: 43.99, h: 9.6 },
    bonusBody: { x: 54.02, y: 58.56, w: 43.99, h: 38.4 }
   }
  },
  R3B: {
   kind: 'spirit',
   regions: {
    title: { x: 41.21, y: 4.15, w: 17.38, h: 8.02 },
    costTitle: { x: 1.99, y: 48.96, w: 50.05, h: 9.6 },
    costBody: { x: 1.99, y: 58.56, w: 50.05, h: 38.4 },
    bonusTitle: { x: 54.02, y: 48.96, w: 43.99, h: 9.6 },
    bonusBody: { x: 54.02, y: 58.56, w: 43.99, h: 38.4 }
   }
  },
  R3C: {
   kind: 'spirit',
   regions: {
    title: { x: 41.21, y: 4.15, w: 17.38, h: 8.02 },
    costTitle: { x: 1.99, y: 48.96, w: 50.05, h: 9.6 },
    costBody: { x: 1.99, y: 58.56, w: 50.05, h: 38.4 },
    bonusTitle: { x: 54.02, y: 48.96, w: 43.99, h: 9.6 },
    bonusBody: { x: 54.02, y: 58.56, w: 43.99, h: 38.4 }
   }
  },
  R4: {
   kind: 'spirit',
   regions: {
    title: { x: 5.96, y: 3.87, w: 17.38, h: 7.75 },
    costTitle: { x: 1.99, y: 48.96, w: 50.05, h: 9.6 },
    costBody: { x: 1.99, y: 58.56, w: 50.05, h: 38.4 },
    bonusTitle: { x: 54.02, y: 48.96, w: 43.99, h: 9.6 },
    bonusBody: { x: 54.02, y: 58.56, w: 43.99, h: 38.4 }
   }
  },
  R5: {
   kind: 'spirit',
   regions: {
    title: { x: 5.96, y: 3.87, w: 17.38, h: 7.75 },
    costTitle: { x: 1.99, y: 48.96, w: 50.05, h: 9.6 },
    costBody: { x: 1.99, y: 58.56, w: 50.05, h: 38.4 },
    bonusTitle: { x: 54.02, y: 48.96, w: 43.99, h: 9.6 },
    bonusBody: { x: 54.02, y: 58.56, w: 43.99, h: 38.4 }
   }
  },
  Erev: {
   kind: 'erev',
   regions: {
    name: { x: 7.94, y: 37.34, w: 83.91, h: 25.73 }
   }
  }
 }
};
