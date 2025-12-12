export type Language = 'TH' | 'EN';

export enum EntityType {
  VEGETABLE = 'VEGETABLE',
  BOMB = 'BOMB',
  PARTICLE = 'PARTICLE'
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
  name: string; // For the recipe
  life: number; // For particles (time to live)
  scale: number;
  color: string; // For particle effects
  isBonus?: boolean; // New flag for Rainbow Fruit
}

export interface SlicePoint {
  x: number;
  y: number;
  life: number;
}

export interface GameConfig {
  gravity: number;
  spawnRate: number;
  minSpeed: number;
  maxSpeed: number;
}

export interface RecipeResult {
  dishName: string;
  description: string;
  ingredientsUsed: string[];
}