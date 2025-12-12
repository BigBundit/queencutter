import { EntityType, Language } from './types';

export const GRAVITY = 0.15;
export const BLADE_COLOR = '#FFD700'; // Gold Color
export const BLADE_WIDTH = 8;
export const MAX_LIVES = 5;
export const MIN_SWIPE_DISTANCE = 10;

// Bonus Mechanics
export const BONUS_MULTIPLIER = 3;
export const BONUS_DURATION_MS = 10000; // 10 Seconds
export const COMBO_THRESHOLD = 5; // Cuts needed to spawn rainbow fruit
export const COMBO_TIMEOUT_MS = 800; // Max time between cuts to keep combo

export const VEGETABLES = [
  { emoji: '🥦', name: 'Broccoli', color: '#4ade80' },
  { emoji: '🥕', name: 'Carrot', color: '#fb923c' },
  { emoji: '🌽', name: 'Corn', color: '#facc15' },
  { emoji: '🍆', name: 'Eggplant', color: '#a78bfa' },
  { emoji: '🍅', name: 'Tomato', color: '#f87171' },
  { emoji: '🥒', name: 'Cucumber', color: '#22c55e' },
  { emoji: '🥔', name: 'Potato', color: '#d6d3d1' },
  { emoji: '🧅', name: 'Onion', color: '#fdba74' },
  { emoji: '🧄', name: 'Garlic', color: '#f5f5f4' },
  { emoji: '🌶️', name: 'Chili', color: '#ef4444' },
];

export const BOMB = { emoji: '💣', name: 'Bomb', color: '#1f2937' };
export const RAINBOW_FRUIT = { emoji: '🌈', name: 'Rainbow Fruit', color: '#ff00ff', isBonus: true };

export const SOUNDS = {
  slice: [440, 880], // Simple frequency sweep range
  bomb: [100, 50],
  throw: [200, 300],
  bonus: [880, 1760] // High pitch for bonus
};

export const TRANSLATIONS = {
  TH: {
    title: "ควีน",
    subtitle: "คัตเตอร์",
    description: "บรรจงหั่นวัตถุดิบด้วยความสง่างาม",
    avoidBombs: "หลบระเบิด",
    comboBonus: "โบนัสคอมโบ",
    startGame: "เริ่มงานเลี้ยง",
    autoPilotHint: "กด F4 เพื่อเปิดระบบเล่นอัตโนมัติ",
    autoPilotActive: "ระบบเล่นอัตโนมัติ",
    swipeToSlice: "ปาดนิ้วเพื่อหั่น",
    score: "คะแนน",
    bonus: "โบนัส x3",
    gameOver: "สิ้นชีพ",
    chefsCreation: "เมนูจากเชฟหลวง",
    ingredientsHarvested: "วัตถุดิบที่รวบรวมได้",
    more: "และอื่นๆ",
    playAgain: "เล่นอีกครั้ง",
    loadingRecipe: "กำลังรังสรรค์เมนูจากสวรรค์...",
    errorRecipe: "ห้องเครื่องปิดปรับปรุง (เกิดข้อผิดพลาด)",
    emptyPlate: "จานว่างเปล่า",
    emptyDesc: "ท่านไม่ได้หั่นผักเลย ลองใหม่อีกครั้งเถิด",
    mysteryStew: "สตูว์ปริศนา",
    mysteryDesc: "เชฟหลวงกำลังงีบหลับ (เชื่อมต่อไม่ได้)"
  },
  EN: {
    title: "Queen",
    subtitle: "Cutter",
    description: "Slice the harvest with elegance.",
    avoidBombs: "Avoid Bombs",
    comboBonus: "Combo Bonus",
    startGame: "Begin Feast",
    autoPilotHint: "Press F4 for Auto-Pilot",
    autoPilotActive: "AUTO PILOT ACTIVE",
    swipeToSlice: "Swipe to slice",
    score: "Score",
    bonus: "x3 BONUS",
    gameOver: "Perished",
    chefsCreation: "Royal Chef's Creation",
    ingredientsHarvested: "Ingredients Harvested",
    more: "more",
    playAgain: "Play Again",
    loadingRecipe: "Divining a recipe from the stars...",
    errorRecipe: "The kitchen is closed (Error).",
    emptyPlate: "Empty Plate",
    emptyDesc: "You didn't slice any vegetables! Try again.",
    mysteryStew: "Mystery Stew",
    mysteryDesc: "The AI chef is taking a nap."
  }
};