import { FoodItem, Language } from './types';

export const GRAVITY = 0.15;
export const BLADE_COLOR = '#e11d48'; 
export const BLADE_WIDTH = 6;
export const MAX_LIVES = 5;
export const MIN_SWIPE_DISTANCE = 10;
export const CHOPSTICK_REACH = 35; // Smaller radius for precision picking
export const STORAGE_KEY = 'master_picker_high_scores';

// Food Definitions
export const FOOD_ITEMS: FoodItem[] = [
  { name: 'Steak', emoji: '🥩', category: 'MEAT', color: '#b91c1c' },
  { name: 'Chicken', emoji: '🍗', category: 'MEAT', color: '#d97706' },
  { name: 'Shrimp', emoji: '🍤', category: 'MEAT', color: '#f97316' },
  { name: 'Corn', emoji: '🌽', category: 'VEG', color: '#eab308' },
  { name: 'Broccoli', emoji: '🥦', category: 'VEG', color: '#16a34a' },
  { name: 'Mushroom', emoji: '🍄', category: 'VEG', color: '#78350f' },
  { name: 'Apple', emoji: '🍎', category: 'FRUIT', color: '#ef4444' },
  { name: 'Pineapple', emoji: '🍍', category: 'FRUIT', color: '#facc15' },
  { name: 'Bread', emoji: '🍞', category: 'CARB', color: '#ca8a04' },
  { name: 'Chili', emoji: '🌶️', category: 'SPICE', color: '#dc2626' },
];

export const SOUNDS = {
  slice: [440, 880], 
  wrong: [150, 100], 
  throw: [200, 300],
  complete: [880, 1760] 
};

export const TRANSLATIONS = {
  TH: {
    title: "ยอดเชฟ",
    subtitle: "นักคีบ",
    description: "ใช้ตะเกียบคีบอาหารให้ตรงตามออเดอร์ด้านล่าง!",
    avoidBombs: "ห้ามคีบผิดตัว",
    comboBonus: "ทำตามลำดับ",
    startGame: "เปิดร้าน",
    autoPilotHint: "กด F4 ให้ผู้ช่วยทำงาน",
    autoPilotActive: "ผู้ช่วยกำลังคีบ",
    swipeToSlice: "เลื่อนตะเกียบเพื่อคีบ",
    score: "ออเดอร์ที่ทำได้",
    bonus: "ถูกต้อง!",
    gameOver: "ร้านปิดแล้ว",
    chefsCreation: "เมนูวันนี้",
    ingredientsHarvested: "วัตถุดิบที่คีบได้",
    more: "และอื่นๆ",
    playAgain: "เปิดร้านใหม่",
    loadingRecipe: "กำลังคิดสูตรเมนูเด็ด...",
    errorRecipe: "ไฟดับ (Error)",
    emptyPlate: "จานเปล่า",
    emptyDesc: "ไม่ได้คีบอะไรเลย",
    mysteryStew: "ชาบูรวมมิตร",
    mysteryDesc: "สูตรลับจากก้นหม้อ",
    topScores: "5 อันดับสูงสุด",
    rank: "อันดับ",
    date: "วันที่",
    noScores: "ยังไม่มีสถิติ",
    close: "ปิด"
  },
  EN: {
    title: "Master",
    subtitle: "Picker",
    description: "Use chopsticks to pick items matching the order cards!",
    avoidBombs: "Don't pick wrong items",
    comboBonus: "Follow Order",
    startGame: "Start Cooking",
    autoPilotHint: "Press F4 for Assistant",
    autoPilotActive: "AUTO PICKING",
    swipeToSlice: "Move chopsticks to pick!",
    score: "Orders",
    bonus: "Correct!",
    gameOver: "Kitchen Closed",
    chefsCreation: "Today's Menu",
    ingredientsHarvested: "Ingredients Picked",
    more: "more",
    playAgain: "Cook Again",
    loadingRecipe: "Creating recipe...",
    errorRecipe: "Oven broke.",
    emptyPlate: "Empty Plate",
    emptyDesc: "You didn't pick anything!",
    mysteryStew: "Mystery Pot",
    mysteryDesc: "Chef's secret mix.",
    topScores: "Top 5 High Scores",
    rank: "Rank",
    date: "Date",
    noScores: "No scores yet",
    close: "Close"
  }
};