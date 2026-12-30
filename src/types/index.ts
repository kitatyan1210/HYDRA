export type SlotType =
  | 'head'
  | 'chest'
  | 'rightArm'
  | 'leftArm'
  | 'rightLeg'
  | 'leftLeg'
  | 'engine';

export const SLOTS: SlotType[] = [
  'head',
  'chest',
  'rightArm',
  'leftArm',
  'rightLeg',
  'leftLeg',
  'engine',
];

export const SLOT_LABELS: Record<SlotType, string> = {
  head: '頭部',
  chest: '胸部',
  rightArm: '右腕',
  leftArm: '左腕',
  rightLeg: '右脚',
  leftLeg: '左脚',
  engine: 'エンジン',
};

export type Rarity = 'N' | 'R' | 'SR' | 'SSR' | 'UR';

export const RARITY_COLORS: Record<Rarity, string> = {
  N: '#ffffff',
  R: var(--cyan),
  SR: var(--purple),
  SSR: var(--gold),
  UR: var(--red),
};

export type PartCondition = 'NORMAL' | 'DAMAGED' | 'BROKEN';

export interface PartStats {
  hp: number;
  weight: number;
  score: number;
  [key: string]: number | string;
}

export interface PartMaster {
  id: string;
  code: string;
  name: string;
  slotType: SlotType;
  rarity: Rarity;
  weightKg: number;
  loadCost: number;
  requiredRank: number;
  stats: PartStats;
  abilityKey: string | null;
  modelAssetKey: string | null;
  version: number;
  active: boolean;
}

export interface PartInstance {
  id: string;
  ownerId: string;
  masterId: string;
  level: number;
  condition: PartCondition;
  acquiredAt: string;
  lockType: 'NONE' | 'BATTLE' | 'MARKET' | 'TRADE';
  lockRef: string | null;
}

export interface EquippedPart extends PartInstance {
  master: PartMaster;
}

export interface Mech {
  id: string;
  playerId: string;
  name: string;
  paintJson: Record<string, string>;
  emissiveJson: Record<string, string>;
  isActive: boolean;
  slots: Record<SlotType, EquippedPart | null>;
}

export interface Player {
  id: string;
  displayName: string;
  emblemJson: Record<string, unknown> | null;
  xp: number;
  rank: number;
  skillPoints: number;
  state: string;
  createdAt: string;
}

export interface WalletBalance {
  coin: number;
  stone: number;
}

export interface MaterialInventoryItem {
  materialId: string;
  name: string;
  rarity: Rarity;
  category: string;
  quantity: number;
  iconAssetKey: string | null;
}

export type ViewId =
  | 'hangar'
  | 'customize'
  | 'paint'
  | 'sortie'
  | 'story'
  | 'lobby'
  | 'combat'
  | 'result'
  | 'inventory'
  | 'gacha'
  | 'manufacture'
  | 'enhance'
  | 'repair'
  | 'market'
  | 'codex'
  | 'missions'
  | 'rankings'
  | 'social'
  | 'settings'
  | 'admin'
  | 'training'
  | 'title'
  | 'auth'
  | 'register';

export type GameMode = 'story' | 'coop' | 'pvp_rank' | 'pvp_friend' | 'training';

export interface CombatEvent {
  eventId: string;
  target: string;
  part: SlotType | null;
  damage: number;
  effectId: string | null;
  timestamp: number;
}

export interface BattleSnapshot {
  serverTick: number;
  playerHp: number;
  playerMaxHp: number;
  playerEnergy: number;
  playerMaxEnergy: number;
  enemyHp: number;
  enemyMaxHp: number;
  enemyName: string;
  remainingTime: number;
  partConditions: Record<SlotType, PartCondition>;
  warnings: string[];
}

export type ThemeMode = 'dark' | 'industrial';

export interface AppTheme {
  bg: string;
  surface: string;
  text: string;
  accent: string;
}
