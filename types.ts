export type Language = 'TH' | 'EN';

export enum EntityType {
  FOOD = 'FOOD',
  PARTICLE = 'PARTICLE'
}

export type FoodCategory = 'MEAT' | 'VEG' | 'FRUIT' | 'CARB' | 'SPICE';

export interface FoodItem {
  name: string;
  emoji: string;
  category: FoodCategory;
  color: string;
}

export interface Vector2 {
  x: number;
  y: number;
}

export interface Entity {
  id: string;
  type: EntityType;
  x: number;
  y: number;
  vx: number; // Velocity X
  vy: number; // Velocity Y
  rotation: number;
  rotationSpeed: number;
  radius: number;
  emoji: string;
  name: string;
  life: number; // For particles (time to live)
  scale: number;
  color: string; // For particle effects
  isTarget?: boolean; // Helper to identify if this is the current target
  isCaught?: boolean; // Is currently held by chopsticks
  opacity?: number; // Transparency for fading out
}

export interface SlicePoint {
  x: number;
  y: number;
  life: number;
}

export interface GenerationResult {
  title: string;
  description: string;
  items: string[];
}

export interface HighScore {
  score: number;
  date: string;
}