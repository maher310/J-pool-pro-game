import type {AiDifficulty} from '../strategyTypes';
import type {FeltThemeId} from './poolCosmetics';
import {safeLocalStorage} from '../../../utils/safeStorage';

export type ArenaId =
  | 'imperial_jade'
  | 'athens'
  | 'al_andalus'
  | 'mayan_sun'
  | 'damascus_shield'
  | 'pharaohs_crown';
export type VictoryBoxTier = 'bronze' | 'silver' | 'gold' | 'royal';
export type CueStatKey = 'force' | 'aim' | 'spin';

export interface ArenaDef {
  id: ArenaId;
  order: number;
  nameAr: string;
  nameEn: string;
  trophyAr: string;
  trophyEn: string;
  subtitleAr: string;
  subtitleEn: string;
  entryFee: number;
  prizePot: number; // Trophy grand reward
  requiredWins: number; // Wins needed inside this arena to win its trophy & unlock the next
  minWins: number; // Backward-compat display alias
  aiDifficulty: AiDifficulty;
  recommendedTheme: FeltThemeId;
  boxTier: VictoryBoxTier;
  accentColor: string;
  badgeBg: string;
  cityEmoji: string;
}

export const POOL_ARENAS: ArenaDef[] = [
  {
    id: 'imperial_jade',
    order: 0,
    nameAr: 'تنين الصين',
    nameEn: 'Imperial Jade',
    trophyAr: 'كأس اليشم الأخضر',
    trophyEn: 'Green Jade Trophy',
    subtitleAr: 'مفتوحة · صعوبة سهلة · 3 انتصارات',
    subtitleEn: 'Unlocked · Easy AI · 3 wins for trophy',
    entryFee: 0,
    prizePot: 200,
    requiredWins: 3,
    minWins: 0,
    aiDifficulty: 'easy',
    recommendedTheme: 'emerald',
    boxTier: 'bronze',
    accentColor: '#10B981',
    badgeBg: 'from-emerald-500/20 to-slate-900/90 border-emerald-400/40',
    cityEmoji: '🐉',
  },
  {
    id: 'athens',
    order: 1,
    nameAr: 'إكليل أثينا',
    nameEn: 'Athens',
    trophyAr: 'إكليل الغار الذهبي',
    trophyEn: 'Golden Laurel Wreath',
    subtitleAr: 'تُفتح بعد تنين الصين · 5 انتصارات',
    subtitleEn: 'After Imperial Jade · 5 wins for trophy',
    entryFee: 0,
    prizePot: 1000,
    requiredWins: 5,
    minWins: 3,
    aiDifficulty: 'easy',
    recommendedTheme: 'royal_blue',
    boxTier: 'silver',
    accentColor: '#FBBF24',
    badgeBg: 'from-amber-500/20 to-slate-900/90 border-amber-400/40',
    cityEmoji: '🏛️',
  },
  {
    id: 'al_andalus',
    order: 2,
    nameAr: 'نجمة الأندلس',
    nameEn: 'Al-Andalus',
    trophyAr: 'النجمة الأندلسية بالزمرد والذهب',
    trophyEn: 'Emerald & Gold Star',
    subtitleAr: 'تُفتح بعد أثينا · متوسط · 7 انتصارات',
    subtitleEn: 'After Athens · Medium AI · 7 wins',
    entryFee: 0,
    prizePot: 5000,
    requiredWins: 7,
    minWins: 5,
    aiDifficulty: 'medium',
    recommendedTheme: 'emerald',
    boxTier: 'silver',
    accentColor: '#34D399',
    badgeBg: 'from-emerald-500/20 to-slate-900/90 border-amber-400/40',
    cityEmoji: '✨',
  },
  {
    id: 'mayan_sun',
    order: 3,
    nameAr: 'شمس المايا',
    nameEn: 'Mayan Sun',
    trophyAr: 'قرص الشمس الذهبي المنقوش',
    trophyEn: 'Carved Golden Sun Disc',
    subtitleAr: 'تُفتح بعد الأندلس · متوسط · 10 انتصارات',
    subtitleEn: 'After Al-Andalus · Medium AI · 10 wins',
    entryFee: 0,
    prizePot: 15000,
    requiredWins: 10,
    minWins: 7,
    aiDifficulty: 'medium',
    recommendedTheme: 'crimson_gold',
    boxTier: 'gold',
    accentColor: '#F59E0B',
    badgeBg: 'from-amber-500/25 to-slate-900/90 border-amber-400/45',
    cityEmoji: '☀️',
  },
  {
    id: 'damascus_shield',
    order: 4,
    nameAr: 'درع دمشق',
    nameEn: 'Damascus Shield',
    trophyAr: 'الدرع الفولاذي الدمشقي الملكي',
    trophyEn: 'Damascus Steel Shield',
    subtitleAr: 'للمحترفين · صعب · 15 انتصاراً',
    subtitleEn: 'Pro Tier · Hard AI · 15 wins',
    entryFee: 0,
    prizePot: 30000,
    requiredWins: 15,
    minWins: 10,
    aiDifficulty: 'hard',
    recommendedTheme: 'midnight_neon',
    boxTier: 'gold',
    accentColor: '#38BDF8',
    badgeBg: 'from-sky-500/20 to-slate-900/90 border-sky-400/45',
    cityEmoji: '🛡️',
  },
  {
    id: 'pharaohs_crown',
    order: 5,
    nameAr: 'تاج الفراعنة',
    nameEn: "Pharaoh's Crown",
    trophyAr: 'تاج الفراعنة الذهبي والأزرق الملكي',
    trophyEn: "Royal Gold & Sapphire Crown",
    subtitleAr: 'البطولة الكبرى · محترف · 20 انتصاراً',
    subtitleEn: 'Grand Championship · Pro AI · 20 wins',
    entryFee: 0,
    prizePot: 60000,
    requiredWins: 20,
    minWins: 15,
    aiDifficulty: 'hard',
    recommendedTheme: 'royal_blue',
    boxTier: 'royal',
    accentColor: '#FDE047',
    badgeBg: 'from-amber-500/25 via-blue-900/30 to-slate-950/90 border-amber-400/60',
    cityEmoji: '👑',
  },
];

export const VALID_ARENA_IDS: ArenaId[] = POOL_ARENAS.map((a) => a.id);

export function getArenaById(id: string): ArenaDef {
  return POOL_ARENAS.find((a) => a.id === id) ?? POOL_ARENAS[0];
}

export function isTrophyEarned(arenaId: ArenaId, arenaWins: Partial<Record<ArenaId, number>>): boolean {
  const arena = getArenaById(arenaId);
  return (arenaWins[arenaId] ?? 0) >= arena.requiredWins;
}

export function isArenaUnlocked(arenaId: ArenaId, arenaWins: Partial<Record<ArenaId, number>>): boolean {
  const idx = POOL_ARENAS.findIndex((a) => a.id === arenaId);
  if (idx <= 0) return true; // Imperial Jade is always open
  const prev = POOL_ARENAS[idx - 1];
  return (arenaWins[prev.id] ?? 0) >= prev.requiredWins;
}

export function getDifficultyLabel(diff: AiDifficulty, isAr: boolean): string {
  if (diff === 'easy') return isAr ? 'سهل' : 'Easy';
  if (diff === 'medium') return isAr ? 'متوسط' : 'Medium';
  return isAr ? 'محترف' : 'Pro';
}

export interface VictoryBox {
  id: string;
  tier: VictoryBoxTier;
  earnedAt: number;
  sourceAr: string;
  sourceEn: string;
}

export interface VictoryBoxMeta {
  tier: VictoryBoxTier;
  nameAr: string;
  nameEn: string;
  color: string;
  glow: string;
  minCoins: number;
  maxCoins: number;
  shardMin: number;
  shardMax: number;
}

export const VICTORY_BOX_META: Record<VictoryBoxTier, VictoryBoxMeta> = {
  bronze: {
    tier: 'bronze',
    nameAr: 'صندوق برونزي',
    nameEn: 'Bronze Box',
    color: '#D97706',
    glow: 'rgba(217,119,6,0.35)',
    minCoins: 30,
    maxCoins: 65,
    shardMin: 1,
    shardMax: 2,
  },
  silver: {
    tier: 'silver',
    nameAr: 'صندوق فضي',
    nameEn: 'Silver Box',
    color: '#94A3B8',
    glow: 'rgba(148,163,184,0.38)',
    minCoins: 75,
    maxCoins: 140,
    shardMin: 2,
    shardMax: 3,
  },
  gold: {
    tier: 'gold',
    nameAr: 'صندوق ذهبي',
    nameEn: 'Golden Box',
    color: '#FBBF24',
    glow: 'rgba(251,191,36,0.45)',
    minCoins: 160,
    maxCoins: 280,
    shardMin: 3,
    shardMax: 4,
  },
  royal: {
    tier: 'royal',
    nameAr: 'صندوق ملكي نادر',
    nameEn: 'Royal Diamond Box',
    color: '#38BDF8',
    glow: 'rgba(56,189,248,0.48)',
    minCoins: 320,
    maxCoins: 550,
    shardMin: 4,
    shardMax: 6,
  },
};

export interface CueStats {
  force: number; // Level 1..10
  aim: number; // Level 1..10
  spin: number; // Level 1..10
}

export interface CueShards {
  force: number;
  aim: number;
  spin: number;
}

export const MAX_CUE_STAT_LEVEL = 10;

export function getUpgradeShardCost(currentLevel: number): number {
  return 2 + Math.max(0, currentLevel - 1) * 2;
}

export function getUpgradeCoinCost(currentLevel: number): number {
  return 40 + Math.max(0, currentLevel - 1) * 45;
}

export const CUE_STAT_META: Record<
  CueStatKey,
  {labelAr: string; labelEn: string; descAr: string; descEn: string; color: string}
> = {
  force: {
    labelAr: 'قوة العصا',
    labelEn: 'Force',
    descAr: 'سرعة ضرب أعلى وكسر أقوى للكرات',
    descEn: 'Higher max speed & explosive breaks',
    color: '#F97316',
  },
  aim: {
    labelAr: 'دقة التصويب',
    labelEn: 'Aim',
    descAr: 'خط تصويب ليزري أطول وتوجيه أدق',
    descEn: 'Extended laser guideline & trajectory',
    color: '#38BDF8',
  },
  spin: {
    labelAr: 'التحكم بالدوران',
    labelEn: 'Spin',
    descAr: 'تأثير أقوى للدوران الأمامي والخلفي والجانبي',
    descEn: 'Stronger follow, draw & side English',
    color: '#34D399',
  },
};

export interface BoxLootReward {
  tier: VictoryBoxTier;
  coins: number;
  shards: Partial<Record<CueStatKey, number>>;
}

export function rollVictoryBoxLoot(tier: VictoryBoxTier): BoxLootReward {
  const meta = VICTORY_BOX_META[tier];
  const coins =
    meta.minCoins + Math.floor(Math.random() * (meta.maxCoins - meta.minCoins + 1));
  const keys: CueStatKey[] = ['force', 'aim', 'spin'];
  const primaryKey = keys[Math.floor(Math.random() * keys.length)];
  const secondaryKey = keys.filter((k) => k !== primaryKey)[Math.floor(Math.random() * 2)];
  const primaryCount =
    meta.shardMin + Math.floor(Math.random() * (meta.shardMax - meta.shardMin + 1));
  const secondaryCount = tier === 'bronze' ? 1 : Math.max(1, Math.floor(primaryCount * 0.6));

  return {
    tier,
    coins,
    shards: {
      [primaryKey]: primaryCount,
      [secondaryKey]: secondaryCount,
    },
  };
}

// Blitz 60s Survival Best Score persistence
const BLITZ_BEST_KEY = 'juzoor_pool_blitz_best_v1';

export interface BlitzBestData {
  bestScore: number;
  bestPots: number;
  bestCombo: number;
}

export function loadBlitzBest(): BlitzBestData {
  try {
    const raw = safeLocalStorage.getItem(BLITZ_BEST_KEY);
    if (!raw) return {bestScore: 0, bestPots: 0, bestCombo: 1};
    const p = JSON.parse(raw) as Partial<BlitzBestData>;
    return {
      bestScore: Math.max(0, Math.floor(Number(p.bestScore) || 0)),
      bestPots: Math.max(0, Math.floor(Number(p.bestPots) || 0)),
      bestCombo: Math.max(1, Math.floor(Number(p.bestCombo) || 1)),
    };
  } catch {
    return {bestScore: 0, bestPots: 0, bestCombo: 1};
  }
}

export function saveBlitzBest(score: number, pots: number, combo: number): BlitzBestData {
  const prev = loadBlitzBest();
  const next: BlitzBestData = {
    bestScore: Math.max(prev.bestScore, Math.floor(score)),
    bestPots: Math.max(prev.bestPots, Math.floor(pots)),
    bestCombo: Math.max(prev.bestCombo, Math.floor(combo)),
  };
  try {
    safeLocalStorage.setItem(BLITZ_BEST_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  return next;
}

// Quick Chat / Emojis for Pro Esports matches
export type QuickChatCategory = 'emoji' | 'phrase';

export interface QuickChatPreset {
  id: string;
  emoji: string;
  textAr: string;
  textEn: string;
  category?: QuickChatCategory;
}

export const QUICK_CHAT_EMOJIS: QuickChatPreset[] = [
  {id: 'em_fire', emoji: '🔥', textAr: 'نار!', textEn: 'Fire!', category: 'emoji'},
  {id: 'em_clap', emoji: '👏', textAr: 'تصفيق', textEn: 'Applause', category: 'emoji'},
  {id: 'em_cool', emoji: '😎', textAr: 'هدوء تام', textEn: 'Cool', category: 'emoji'},
  {id: 'em_wow', emoji: '😮', textAr: 'مذهل!', textEn: 'Whoa!', category: 'emoji'},
  {id: 'em_target', emoji: '🎯', textAr: 'في الصميم', textEn: 'Bullseye', category: 'emoji'},
  {id: 'em_crown', emoji: '👑', textAr: 'تاج!', textEn: 'Crown!', category: 'emoji'},
  {id: 'em_muscle', emoji: '💪', textAr: 'قوة!', textEn: 'Strong!', category: 'emoji'},
  {id: 'em_smile', emoji: '😄', textAr: 'لعب ممتع', textEn: 'Cheers!', category: 'emoji'},
];

export const QUICK_CHAT_PHRASES: QuickChatPreset[] = [
  {id: 'ph_master_shot', emoji: '🎯', textAr: 'ضربة متقنة!', textEn: 'Master shot!', category: 'phrase'},
  {id: 'ph_good_luck', emoji: '🤝', textAr: 'بالتوفيق!', textEn: 'Good luck!', category: 'phrase'},
  {id: 'ph_focus', emoji: '🧠', textAr: 'التركيز هو السر', textEn: 'Focus is key!', category: 'phrase'},
  {id: 'ph_good_game', emoji: '🏆', textAr: 'مباراة ممتعة', textEn: 'Good game', category: 'phrase'},
  {id: 'ph_smart_safety', emoji: '🛡️', textAr: 'دفاع ذكي!', textEn: 'Smart safety!', category: 'phrase'},
  {id: 'ph_on_roll', emoji: '⚡', textAr: 'إيقاع رائع!', textEn: 'On a roll!', category: 'phrase'},
];

const LEGACY_CHAT_PRESETS: QuickChatPreset[] = [
  {id: 'fire', emoji: '🔥', textAr: 'ضربة نارية!', textEn: 'On fire!'},
  {id: 'gg', emoji: '👏', textAr: 'كفو عليك!', textEn: 'Nice shot!'},
  {id: 'easy', emoji: '😎', textAr: 'سهل جداً!', textEn: 'Too easy!'},
  {id: 'wow', emoji: '😱', textAr: 'مستحيلة!', textEn: 'Unbelievable!'},
  {id: 'hurry', emoji: '⏱️', textAr: 'أسرع شوي!', textEn: 'Hurry up!'},
  {id: 'crown', emoji: '👑', textAr: 'إلى القمة!', textEn: 'King shot!'},
];

export const QUICK_CHAT_PRESETS: QuickChatPreset[] = [
  ...QUICK_CHAT_PHRASES,
  ...QUICK_CHAT_EMOJIS,
  ...LEGACY_CHAT_PRESETS,
];
