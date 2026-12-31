import type {PoolBall, PoolVariant, BallGroup} from './poolEngine';
import type {AiDifficulty} from '../strategyTypes';
import type {ArenaId, BoxLootReward, CueShards, CueStatKey, CueStats, VictoryBox, VictoryBoxTier} from './poolArenas';
import {MAX_CUE_STAT_LEVEL, VALID_ARENA_IDS, getUpgradeCoinCost, getUpgradeShardCost, rollVictoryBoxLoot} from './poolArenas';
import {safeLocalStorage} from '../../../utils/safeStorage';

export type FeltThemeId = 'royal_blue' | 'emerald' | 'crimson_gold' | 'midnight_neon';
export type CueSkinId =
  | 'classic_cedar'
  | 'emerald_striker'
  | 'meteor_carbon'
  | 'royal_juzoor_gold'
  | 'classic_maple'
  | 'balanced_silver'
  | 'royal_gold'
  | 'neon_titanium'
  | 'carbon_fiber'
  | 'obsidian_dragon'
  | 'neon_plasma'
  | 'ebony_ivory'
  | 'emerald_viper'
  | 'celestial_diamond';

export type CuePattern = 'wood' | 'carbon' | 'dragon' | 'plasma' | 'silver' | 'titanium';
export type RankTierId = 'rookie' | 'pro' | 'master' | 'grandmaster';
export type DiamondSightStyle = 'white' | 'brass' | 'gold' | 'cyan';

export interface FeltThemeDef {
  id: FeltThemeId;
  nameAr: string;
  nameEn: string;
  descAr: string;
  descEn: string;
  cost: number;
  clothCenter: string;
  clothMid: string;
  clothEdge: string;
  weaveColor: string;
  railTop: string;
  railMid: string;
  railDeep: string;
  railGrain: string;
  cushionInner: string;
  cushionGlow: string;
  trim: string;
  trimDark: string;
  pocketLeather: string;
  ambientBg: string;
  ambientGlow: string;
  lineColor: string;
  aimLaser: string;
  chalkColor: string;
  sightStyle: DiamondSightStyle;
  isGoldFrame?: boolean;
  isCarbon?: boolean;
  isNeon?: boolean;
}

export interface CueSkinDef {
  id: CueSkinId;
  nameAr: string;
  nameEn: string;
  descAr: string;
  descEn: string;
  cost: number;
  pattern: CuePattern;
  aimScaleBonus: number;
  powerBonusLabelAr: string;
  powerBonusLabelEn: string;
  tipColor: string;
  ferruleColor: string;
  shaftStart: string;
  shaftEnd: string;
  jointColor: string;
  forearm: string;
  wrapColor: string;
  buttColor: string;
  inlayColor: string;
  bumperColor: string;
  accentGlow?: string;
  aimRating?: number;
  powerRating?: number;
  controlRating?: number;
  powerMultiplierLabel?: string;
}

export type PlayerMedallionId =
  | 'first_strike'
  | 'table_tactician'
  | 'crown_contender'
  | 'juzoor_sovereign';

export interface PlayerMedallionDef {
  id: PlayerMedallionId;
  nameAr: string;
  nameEn: string;
  descAr: string;
  descEn: string;
  requiredWins: number;
  accent: string;
  secondary: string;
}

export const PLAYER_MEDALLIONS: PlayerMedallionDef[] = [
  {
    id: 'first_strike',
    nameAr: 'وسام ضربة البداية',
    nameEn: 'First Strike Crest',
    descAr: 'حقق أول انتصار لك في ساحة الجذور',
    descEn: 'Earn your first victory in the arena',
    requiredWins: 1,
    accent: '#34D399',
    secondary: '#065F46',
  },
  {
    id: 'table_tactician',
    nameAr: 'وسام تكتيكي الصالة',
    nameEn: 'Table Tactician',
    descAr: 'حقق 3 انتصارات لإثبات دقتك التكتيكية',
    descEn: 'Win 3 matches to prove table mastery',
    requiredWins: 3,
    accent: '#38BDF8',
    secondary: '#0C4A6E',
  },
  {
    id: 'crown_contender',
    nameAr: 'وسام منافس التاج',
    nameEn: 'Crown Contender',
    descAr: 'حقق 10 انتصارات لدخول قائمة النخبة',
    descEn: 'Win 10 matches to enter the elite tier',
    requiredWins: 10,
    accent: '#F59E0B',
    secondary: '#78350F',
  },
  {
    id: 'juzoor_sovereign',
    nameAr: 'وسام سلطان الجذور',
    nameEn: 'Juzoor Sovereign',
    descAr: 'حقق 25 انتصاراً لانتزاع المجد الملكي',
    descEn: 'Claim 25 victories for royal glory',
    requiredWins: 25,
    accent: '#FBBF24',
    secondary: '#92400E',
  },
];

export interface RankInfo {
  id: RankTierId;
  labelAr: string;
  labelEn: string;
  minXp: number;
  nextXp: number | null;
  color: string;
  accentBg: string;
}

export const RANK_TIERS: RankInfo[] = [
  {
    id: 'rookie',
    labelAr: 'مبتدئ',
    labelEn: 'Rookie',
    minXp: 0,
    nextXp: 300,
    color: '#94A3B8',
    accentBg: 'bg-slate-500/15 border-slate-400/35 text-slate-200',
  },
  {
    id: 'pro',
    labelAr: 'محترف',
    labelEn: 'Pro',
    minXp: 300,
    nextXp: 900,
    color: '#38BDF8',
    accentBg: 'bg-sky-500/15 border-sky-400/40 text-sky-200',
  },
  {
    id: 'master',
    labelAr: 'أستاذ',
    labelEn: 'Master',
    minXp: 900,
    nextXp: 2000,
    color: '#A78BFA',
    accentBg: 'bg-amber-500/15 border-amber-400/45 text-amber-200',
  },
  {
    id: 'grandmaster',
    labelAr: 'جراند ماستر',
    labelEn: 'Grandmaster',
    minXp: 2000,
    nextXp: null,
    color: '#FBBF24',
    accentBg: 'bg-amber-500/20 border-amber-400/50 text-amber-200',
  },
];

export const SHOP_THEME_IDS: FeltThemeId[] = [
  'royal_blue',
  'emerald',
  'crimson_gold',
  'midnight_neon',
];

export const SHOP_CUE_IDS: CueSkinId[] = [
  'classic_cedar',
  'emerald_striker',
  'meteor_carbon',
  'royal_juzoor_gold',
];

export const FELT_THEMES: Record<FeltThemeId, FeltThemeDef> = {
  royal_blue: {
    id: 'royal_blue',
    nameAr: 'الطاولة الملكية (Royal Blue)',
    nameEn: 'Royal Blue Pro',
    descAr: 'بساط أزرق ملكي بإطار خشب ماهوجني ونقاط ماسية بيضاء',
    descEn: 'Royal blue cloth with mahogany rails & crisp white diamond sights',
    cost: 0,
    clothCenter: '#1E7CE0',
    clothMid: '#12549C',
    clothEdge: '#062652',
    weaveColor: 'rgba(255,255,255,0.036)',
    railTop: '#6B2A1A',
    railMid: '#3D150D',
    railDeep: '#1E0805',
    railGrain: 'rgba(12, 2, 1, 0.34)',
    cushionInner: '#0C4278',
    cushionGlow: 'rgba(125,211,252,0.24)',
    trim: '#E2E8F0',
    trimDark: '#475569',
    pocketLeather: '#120A08',
    ambientBg: '#05080F',
    ambientGlow: '#0B1A33',
    lineColor: 'rgba(226,232,240,0.24)',
    aimLaser: 'rgba(253,224,71,0.92)',
    chalkColor: '#7DD3FC',
    sightStyle: 'white',
  },
  emerald: {
    id: 'emerald',
    nameAr: 'طاولة البطولات العالمية (Championship Green)',
    nameEn: 'Championship Green',
    descAr: 'بساط أخضر زمردي كلاسيكي بإطار خشب جوز داكن ونقاط نحاسية',
    descEn: 'Classic emerald tournament cloth with dark walnut rails & brass sights',
    cost: 300,
    clothCenter: '#199065',
    clothMid: '#0F6F4D',
    clothEdge: '#063D2B',
    weaveColor: 'rgba(255,255,255,0.036)',
    railTop: '#4A2B18',
    railMid: '#2D190C',
    railDeep: '#160A04',
    railGrain: 'rgba(15, 7, 2, 0.35)',
    cushionInner: '#0A553B',
    cushionGlow: 'rgba(52,211,153,0.22)',
    trim: '#D99B52',
    trimDark: '#7C4D1B',
    pocketLeather: '#170B06',
    ambientBg: '#040B0A',
    ambientGlow: '#0C3328',
    lineColor: 'rgba(255,255,255,0.22)',
    aimLaser: 'rgba(253,224,71,0.9)',
    chalkColor: '#34D399',
    sightStyle: 'brass',
  },
  crimson_gold: {
    id: 'crimson_gold',
    nameAr: 'طاولة النخبة (VIP Crimson & Gold)',
    nameEn: 'VIP Crimson & Gold',
    descAr: 'بساط أحمر مخملي عميق بإطار ذهبي مصقول ونقاط ماسية لامعة',
    descEn: 'Velvet crimson cloth with polished 24K gold frame & gleaming diamond sights',
    cost: 600,
    clothCenter: '#9C1B35',
    clothMid: '#6E1023',
    clothEdge: '#3B0611',
    weaveColor: 'rgba(255,240,200,0.04)',
    railTop: '#E5B952',
    railMid: '#B88424',
    railDeep: '#6A470E',
    railGrain: 'rgba(255,246,205,0.12)',
    cushionInner: '#540B1A',
    cushionGlow: 'rgba(251,191,36,0.34)',
    trim: '#FDE68A',
    trimDark: '#A16207',
    pocketLeather: '#1A0808',
    ambientBg: '#0D0507',
    ambientGlow: '#40101D',
    lineColor: 'rgba(254,243,199,0.26)',
    aimLaser: 'rgba(254,240,138,0.95)',
    chalkColor: '#FDE68A',
    sightStyle: 'gold',
    isGoldFrame: true,
  },
  midnight_neon: {
    id: 'midnight_neon',
    nameAr: 'طاولة المستقبل (Cyber Obsidian)',
    nameEn: 'Cyber Obsidian',
    descAr: 'بساط أسود كربوني بإطار معدني داكن وحواف إضاءة نيون سماوية هادئة',
    descEn: 'Carbon obsidian surface with gunmetal rails & calm cyan neon rim lighting',
    cost: 1000,
    clothCenter: '#1D2230',
    clothMid: '#111520',
    clothEdge: '#070910',
    weaveColor: 'rgba(56,189,248,0.045)',
    railTop: '#293245',
    railMid: '#151B28',
    railDeep: '#090C14',
    railGrain: 'rgba(148,163,184,0.08)',
    cushionInner: '#0E1C2E',
    cushionGlow: 'rgba(56,189,248,0.55)',
    trim: '#38BDF8',
    trimDark: '#0284C7',
    pocketLeather: '#06080F',
    ambientBg: '#03050B',
    ambientGlow: '#0A1C33',
    lineColor: 'rgba(56,189,248,0.28)',
    aimLaser: 'rgba(125,211,252,0.96)',
    chalkColor: '#38BDF8',
    sightStyle: 'cyan',
    isCarbon: true,
    isNeon: true,
  },
};

export const CUE_SKINS: Record<CueSkinId, CueSkinDef> = {
  classic_cedar: {
    id: 'classic_cedar',
    nameAr: 'عصا تنين اليشم',
    nameEn: 'Jade Dragon Cue',
    descAr: 'خشب يشم أخضر متوازن مستوحى من التراث الصيني لانطلاقة سلسة ودقيقة',
    descEn: 'Balanced imperial jade & cedar shaft for smooth opening precision',
    cost: 0,
    pattern: 'wood',
    aimScaleBonus: 0.8,
    powerBonusLabelAr: 'توازن اليشم (1.0×)',
    powerBonusLabelEn: 'Jade Balance (1.0×)',
    tipColor: '#34D399',
    ferruleColor: '#ECFDF5',
    shaftStart: '#E8F5EC',
    shaftEnd: '#34D399',
    jointColor: '#D4A853',
    forearm: '#065F46',
    wrapColor: '#022C22',
    buttColor: '#064E3B',
    inlayColor: '#A7F3D0',
    bumperColor: '#D4A853',
    aimRating: 64,
    powerRating: 65,
    controlRating: 70,
    powerMultiplierLabel: '1.0×',
  },
  emerald_striker: {
    id: 'emerald_striker',
    nameAr: 'عصا رمح أثينا',
    nameEn: 'Spear of Athens',
    descAr: 'مصممة على طراز إكليل الغار الإغريقي الذهبي مع مدى تصويب أطول',
    descEn: 'Crafted with golden laurel filigree and an extended aim guideline',
    cost: 400,
    pattern: 'silver',
    aimScaleBonus: 1.12,
    powerBonusLabelAr: 'خط تصويب ممتد (+30%)',
    powerBonusLabelEn: 'Extended Aim Line (+30%)',
    tipColor: '#FDE047',
    ferruleColor: '#FEF9C3',
    shaftStart: '#F8FAFC',
    shaftEnd: '#CBD5E1',
    jointColor: '#F59E0B',
    forearm: '#1E293B',
    wrapColor: '#0F172A',
    buttColor: '#334155',
    inlayColor: '#FBBF24',
    bumperColor: '#F59E0B',
    accentGlow: 'rgba(245,158,11,0.34)',
    aimRating: 82,
    powerRating: 74,
    controlRating: 82,
    powerMultiplierLabel: '1.3×',
  },
  meteor_carbon: {
    id: 'meteor_carbon',
    nameAr: 'عصا السيف الدمشقي',
    nameEn: 'Damascus Blade Cue',
    descAr: 'فولاذ دمشقي داكن منقوش بتموّجات فضية لقوة كسر عالية وتحكم فائق',
    descEn: 'Dark folded Damascus steel finish for crisp high-power breaks',
    cost: 1800,
    pattern: 'carbon',
    aimScaleBonus: 1.32,
    powerBonusLabelAr: 'قوة فولاذية (+45%)',
    powerBonusLabelEn: 'Damascus Break (+45%)',
    tipColor: '#38BDF8',
    ferruleColor: '#E2E8F0',
    shaftStart: '#94A3B8',
    shaftEnd: '#0F172A',
    jointColor: '#CBD5E1',
    forearm: '#151F32',
    wrapColor: '#070B14',
    buttColor: '#0B1120',
    inlayColor: '#38BDF8',
    bumperColor: '#64748B',
    accentGlow: 'rgba(56,189,248,0.4)',
    aimRating: 86,
    powerRating: 93,
    controlRating: 88,
    powerMultiplierLabel: '1.45×',
  },
  royal_juzoor_gold: {
    id: 'royal_juzoor_gold',
    nameAr: 'عصا صولجان الفراعنة',
    nameEn: "Pharaoh's Scepter",
    descAr: 'أفخم عصا أسطورية من الذهب الملكي والأزرق الفرعوني بأقصى دقة وتحكم',
    descEn: 'Legendary royal gold & lapis scepter with max guideline & spin control',
    cost: 8500,
    pattern: 'dragon',
    aimScaleBonus: 1.68,
    powerBonusLabelAr: 'قوة ملكية · دقة +80%',
    powerBonusLabelEn: 'Royal Power · Aim +80%',
    tipColor: '#FBBF24',
    ferruleColor: '#FEF3C7',
    shaftStart: '#FEF0C7',
    shaftEnd: '#D9A74A',
    jointColor: '#2563EB',
    forearm: '#1E3A8A',
    wrapColor: '#0B1120',
    buttColor: '#92400E',
    inlayColor: '#FDE047',
    bumperColor: '#F59E0B',
    accentGlow: 'rgba(245,158,11,0.5)',
    aimRating: 98,
    powerRating: 96,
    controlRating: 98,
    powerMultiplierLabel: '1.8×',
  },
  classic_maple: {
    id: 'classic_maple',
    nameAr: 'الخشبية الكلاسيكية',
    nameEn: 'Classic Wood',
    descAr: 'خشب قيقب كندي متوازن مع قبضة جوز دافئة',
    descEn: 'Balanced Canadian maple shaft with warm walnut butt',
    cost: 0,
    pattern: 'wood',
    aimScaleBonus: 0.72,
    powerBonusLabelAr: 'طول خط التصويب: قياسي (1.0x)',
    powerBonusLabelEn: 'Standard Guideline (1.0x)',
    tipColor: '#38BDF8',
    ferruleColor: '#F8FAFC',
    shaftStart: '#F7E3BA',
    shaftEnd: '#D4A46A',
    jointColor: '#D8B05B',
    forearm: '#7C3E1D',
    wrapColor: '#2C140A',
    buttColor: '#522510',
    inlayColor: '#E6BE68',
    bumperColor: '#D8B05B',
  },
  balanced_silver: {
    id: 'balanced_silver',
    nameAr: 'الفضية المتوازنة',
    nameEn: 'Balanced Silver',
    descAr: 'هيكل فضي مصقول من البلاتين يطيل خط التصويب التنبؤي بنسبة +30%',
    descEn: 'Brushed platinum-silver shaft extending predictive guideline by +30%',
    cost: 200,
    pattern: 'silver',
    aimScaleBonus: 1.04,
    powerBonusLabelAr: 'طول خط التصويب: +30%',
    powerBonusLabelEn: 'Guideline Range +30%',
    tipColor: '#38BDF8',
    ferruleColor: '#FFFFFF',
    shaftStart: '#F8FAFC',
    shaftEnd: '#94A3B8',
    jointColor: '#E2E8F0',
    forearm: '#334155',
    wrapColor: '#0F172A',
    buttColor: '#1E293B',
    inlayColor: '#CBD5E1',
    bumperColor: '#94A3B8',
    accentGlow: 'rgba(203,213,225,0.34)',
  },
  royal_gold: {
    id: 'royal_gold',
    nameAr: 'الذهبية الملكية',
    nameEn: 'Royal Gold',
    descAr: 'عصا البطولة المطلية بذهب 24 قيراط والماهوجني مع خط تصويب طويل (+65%)',
    descEn: '24K Championship gold filigree over mahogany with extended aim (+65%)',
    cost: 500,
    pattern: 'dragon',
    aimScaleBonus: 1.42,
    powerBonusLabelAr: 'طول خط التصويب: +65%',
    powerBonusLabelEn: 'Guideline Range +65%',
    tipColor: '#FBBF24',
    ferruleColor: '#FEF3C7',
    shaftStart: '#FEF0C7',
    shaftEnd: '#D9A74A',
    jointColor: '#F59E0B',
    forearm: '#451A03',
    wrapColor: '#1C0D04',
    buttColor: '#92400E',
    inlayColor: '#FCD34D',
    bumperColor: '#FBBF24',
    accentGlow: 'rgba(251,191,36,0.48)',
  },
  neon_titanium: {
    id: 'neon_titanium',
    nameAr: 'عصا التيتانيوم النيون',
    nameEn: 'Neon Titanium',
    descAr: 'تيتانيوم مستقبلي بنواة نيون سماوية تمنحك أطول خط تصويب تنبؤي (+100%)',
    descEn: 'Aerospace dark titanium with calm cyan core & maximum guideline (+100%)',
    cost: 1000,
    pattern: 'titanium',
    aimScaleBonus: 1.88,
    powerBonusLabelAr: 'طول خط التصويب: أقصى مدى (+100%)',
    powerBonusLabelEn: 'Max Guideline Range (+100%)',
    tipColor: '#22D3EE',
    ferruleColor: '#ECFEFF',
    shaftStart: '#CBD5E1',
    shaftEnd: '#1E293B',
    jointColor: '#38BDF8',
    forearm: '#0F172A',
    wrapColor: '#050814',
    buttColor: '#0C4A6E',
    inlayColor: '#38BDF8',
    bumperColor: '#22D3EE',
    accentGlow: 'rgba(56,189,248,0.56)',
  },
  // Legacy Cue Skins preserved for backward compatibility with existing saved profiles
  carbon_fiber: {
    id: 'carbon_fiber',
    nameAr: 'ألياف الكربون الاحترافية',
    nameEn: 'Carbon Fiber',
    descAr: 'هيكل كربون منسوج فائق الصلابة لدقة تصويب عالية',
    descEn: 'Ultra-rigid woven carbon weave shaft for zero-deflection shots',
    cost: 180,
    pattern: 'carbon',
    aimScaleBonus: 1.0,
    powerBonusLabelAr: 'دقة كربونية عالية',
    powerBonusLabelEn: 'Low-Deflection Carbon',
    tipColor: '#38BDF8',
    ferruleColor: '#E2E8F0',
    shaftStart: '#334155',
    shaftEnd: '#0F172A',
    jointColor: '#94A3B8',
    forearm: '#1E293B',
    wrapColor: '#090D16',
    buttColor: '#0F172A',
    inlayColor: '#38BDF8',
    bumperColor: '#64748B',
    accentGlow: 'rgba(56,189,248,0.28)',
  },
  obsidian_dragon: {
    id: 'obsidian_dragon',
    nameAr: 'التنين الذهبي الملكي',
    nameEn: 'Golden Dragon',
    descAr: 'عصا أوبسيديان منحوتة بحراشف التنين الذهبية وتطعيم الياقوت',
    descEn: 'Forged obsidian & 24K carved golden dragon scales with ruby collar',
    cost: 450,
    pattern: 'dragon',
    aimScaleBonus: 1.35,
    powerBonusLabelAr: 'عزم وحضور ملكي',
    powerBonusLabelEn: '24K Royal Dragon',
    tipColor: '#F59E0B',
    ferruleColor: '#FEF3C7',
    shaftStart: '#FDE8B3',
    shaftEnd: '#C89232',
    jointColor: '#FBBF24',
    forearm: '#23120D',
    wrapColor: '#120806',
    buttColor: '#451A03',
    inlayColor: '#FCD34D',
    bumperColor: '#F59E0B',
    accentGlow: 'rgba(251,191,36,0.48)',
  },
  neon_plasma: {
    id: 'neon_plasma',
    nameAr: 'بلازما النيون',
    nameEn: 'Neon Plasma',
    descAr: 'نواة طاقة بلازما متوهجة بالسيان والنيون لضربات الكسر النارية',
    descEn: 'Charged cyan plasma core engineered for power breaks',
    cost: 850,
    pattern: 'plasma',
    aimScaleBonus: 1.65,
    powerBonusLabelAr: 'توهج طاقة بلازما',
    powerBonusLabelEn: 'Plasma Core Halo',
    tipColor: '#22D3EE',
    ferruleColor: '#ECFEFF',
    shaftStart: '#A5F3FC',
    shaftEnd: '#0E7490',
    jointColor: '#38BDF8',
    forearm: '#0F172A',
    wrapColor: '#050814',
    buttColor: '#0C4A6E',
    inlayColor: '#22D3EE',
    bumperColor: '#38BDF8',
    accentGlow: 'rgba(34,211,238,0.58)',
  },
  ebony_ivory: {
    id: 'ebony_ivory',
    nameAr: 'الأبنوس والعاج',
    nameEn: 'Ebony & Ivory',
    descAr: 'تباين فاخر من الأبنوس الداكن وتطعيم العاج الكلاسيكي',
    descEn: 'Refined dark ebony inlaid with crisp ivory points',
    cost: 280,
    pattern: 'wood',
    aimScaleBonus: 1.1,
    powerBonusLabelAr: 'لمسة كلاسيكية',
    powerBonusLabelEn: 'Classic Touch',
    tipColor: '#60A5FA',
    ferruleColor: '#FFFFFF',
    shaftStart: '#FAF0DA',
    shaftEnd: '#D8C39C',
    jointColor: '#E2E8F0',
    forearm: '#18181B',
    wrapColor: '#F1F5F9',
    buttColor: '#0F172A',
    inlayColor: '#F8FAFC',
    bumperColor: '#CBD5E1',
  },
  emerald_viper: {
    id: 'emerald_viper',
    nameAr: 'أفعى الزمرد الكربونية',
    nameEn: 'Emerald Carbon',
    descAr: 'ألياف كربون زمردية مع حلقات خضراء لامعة',
    descEn: 'Jade carbon weave with brushed emerald inlays',
    cost: 720,
    pattern: 'carbon',
    aimScaleBonus: 1.48,
    powerBonusLabelAr: 'كربون زمردي',
    powerBonusLabelEn: 'Jade Carbon',
    tipColor: '#34D399',
    ferruleColor: '#ECFDF5',
    shaftStart: '#E2E8F0',
    shaftEnd: '#64748B',
    jointColor: '#10B981',
    forearm: '#064E3B',
    wrapColor: '#022C22',
    buttColor: '#065F46',
    inlayColor: '#6EE7B7',
    bumperColor: '#34D399',
    accentGlow: 'rgba(16,185,129,0.42)',
  },
  celestial_diamond: {
    id: 'celestial_diamond',
    nameAr: 'الألماس السماوي',
    nameEn: 'Celestial Diamond',
    descAr: 'تصميم بلوري نادر بتوهج سماوي للجراند ماستر',
    descEn: 'Grandmaster crystal edition with cyan halo finish',
    cost: 1400,
    pattern: 'plasma',
    aimScaleBonus: 1.88,
    powerBonusLabelAr: 'إصدار جراند ماستر',
    powerBonusLabelEn: 'Grandmaster Crystal',
    tipColor: '#22D3EE',
    ferruleColor: '#FFFFFF',
    shaftStart: '#E0F2FE',
    shaftEnd: '#7DD3FC',
    jointColor: '#E0F2FE',
    forearm: '#0C4A6E',
    wrapColor: '#082F49',
    buttColor: '#1E1B4B',
    inlayColor: '#67E8F9',
    bumperColor: '#22D3EE',
    accentGlow: 'rgba(34,211,238,0.55)',
  },
};

export type CameraViewMode = '2d' | '3d';

export interface PoolFriend {
  id: string;
  name: string;
  addedAt: number;
}

export interface PoolProfile {
  coins: number;
  xp: number;
  wins: number;
  losses: number;
  streak: number;
  bestStreak: number;
  ballsPotted: number;
  shotsTaken: number;
  shotsSuccessful: number;
  arenaWins: Partial<Record<ArenaId, number>>;
  earnedTrophies: ArenaId[];
  friends: PoolFriend[];
  unlockedCues: CueSkinId[];
  unlockedThemes: FeltThemeId[];
  equippedCue: CueSkinId;
  equippedTheme: FeltThemeId;
  selectedArena: ArenaId;
  viewMode: CameraViewMode;
  cueStats: CueStats;
  cueShards: CueShards;
  pendingBoxes: VictoryBox[];
  lastDailyClaimDate?: string;
}

const POOL_PROFILE_KEY = 'juzoor_pool_profile_v2';
const POOL_AUTOSAVE_KEY = 'juzoor_pool_autosave_v1';

const DEFAULT_PROFILE: PoolProfile = {
  coins: 200,
  xp: 0,
  wins: 0,
  losses: 0,
  streak: 0,
  bestStreak: 0,
  ballsPotted: 0,
  shotsTaken: 0,
  shotsSuccessful: 0,
  arenaWins: {},
  earnedTrophies: [],
  friends: [],
  unlockedCues: ['classic_cedar', 'classic_maple'],
  unlockedThemes: ['royal_blue'],
  equippedCue: 'classic_cedar',
  equippedTheme: 'royal_blue',
  selectedArena: 'imperial_jade',
  viewMode: '2d',
  cueStats: {force: 1, aim: 1, spin: 1},
  cueShards: {force: 0, aim: 0, spin: 0},
  pendingBoxes: [],
};

function clampStatLevel(v: unknown): number {
  const n = Math.floor(Number(v) || 1);
  return Math.max(1, Math.min(MAX_CUE_STAT_LEVEL, n));
}

function getLocalDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function loadPoolProfile(): PoolProfile {
  try {
    const raw = safeLocalStorage.getItem(POOL_PROFILE_KEY);
    if (!raw) {
      const initial: PoolProfile = {
        ...DEFAULT_PROFILE,
        unlockedCues: [...DEFAULT_PROFILE.unlockedCues],
        unlockedThemes: [...DEFAULT_PROFILE.unlockedThemes],
        cueStats: {...DEFAULT_PROFILE.cueStats},
        cueShards: {...DEFAULT_PROFILE.cueShards},
        pendingBoxes: [],
      };
      savePoolProfile(initial);
      return initial;
    }
    const p = JSON.parse(raw) as Partial<PoolProfile>;
    const unlockedCues = Array.isArray(p.unlockedCues)
      ? Array.from(new Set(['classic_cedar', 'classic_maple', ...p.unlockedCues])).filter(
          (id): id is CueSkinId => id in CUE_SKINS
        )
      : (['classic_cedar', 'classic_maple'] as CueSkinId[]);
    const unlockedThemes = Array.isArray(p.unlockedThemes)
      ? Array.from(new Set(['royal_blue', ...p.unlockedThemes])).filter((id): id is FeltThemeId => id in FELT_THEMES)
      : ['royal_blue' as FeltThemeId];
    const selectedArena: ArenaId =
      p.selectedArena && VALID_ARENA_IDS.includes(p.selectedArena as ArenaId)
        ? (p.selectedArena as ArenaId)
        : 'imperial_jade';
    const viewMode: CameraViewMode = p.viewMode === '3d' ? '3d' : '2d';

    let equippedTheme: FeltThemeId =
      p.equippedTheme && unlockedThemes.includes(p.equippedTheme) ? p.equippedTheme : 'royal_blue';
    const migratedKey = 'juzoor_pool_jpro_blue_v1';
    if (!safeLocalStorage.getItem(migratedKey)) {
      if (equippedTheme === 'emerald') equippedTheme = 'royal_blue';
      safeLocalStorage.setItem(migratedKey, '1');
    }

    const rawEquippedCue = p.equippedCue && unlockedCues.includes(p.equippedCue) ? p.equippedCue : 'classic_cedar';
    const equippedCue: CueSkinId =
      rawEquippedCue === 'classic_maple' && !p.unlockedCues?.includes('royal_gold') ? 'classic_cedar' : rawEquippedCue;

    const rawArenaWins = p.arenaWins && typeof p.arenaWins === 'object' ? p.arenaWins : {};
    const arenaWins: Partial<Record<ArenaId, number>> = {};
    for (const id of VALID_ARENA_IDS) {
      const val = Math.floor(Number((rawArenaWins as Record<string, unknown>)[id]) || 0);
      if (val > 0) arenaWins[id] = val;
    }
    const earnedTrophies = Array.isArray(p.earnedTrophies)
      ? p.earnedTrophies.filter((id): id is ArenaId => VALID_ARENA_IDS.includes(id as ArenaId))
      : [];
    const friends: PoolFriend[] = Array.isArray(p.friends)
      ? p.friends
          .filter(
            (f): f is PoolFriend =>
              Boolean(f) &&
              typeof f.id === 'string' &&
              typeof f.name === 'string' &&
              f.name.trim().length > 0
          )
          .slice(0, 50)
      : [];

    return {
      coins: Math.max(0, Math.floor(Number(p.coins) || 0)),
      xp: Math.max(0, Math.floor(Number(p.xp) || 0)),
      wins: Math.max(0, Math.floor(Number(p.wins) || 0)),
      losses: Math.max(0, Math.floor(Number(p.losses) || 0)),
      streak: Math.max(0, Math.floor(Number(p.streak) || 0)),
      bestStreak: Math.max(0, Math.floor(Number(p.bestStreak) || 0)),
      ballsPotted: Math.max(0, Math.floor(Number(p.ballsPotted) || 0)),
      shotsTaken: Math.max(0, Math.floor(Number(p.shotsTaken) || 0)),
      shotsSuccessful: Math.max(0, Math.floor(Number(p.shotsSuccessful) || 0)),
      arenaWins,
      earnedTrophies,
      friends,
      unlockedCues,
      unlockedThemes,
      equippedCue,
      equippedTheme,
      selectedArena,
      viewMode,
      cueStats: {
        force: clampStatLevel(p.cueStats?.force),
        aim: clampStatLevel(p.cueStats?.aim),
        spin: clampStatLevel(p.cueStats?.spin),
      },
      cueShards: {
        force: Math.max(0, Math.floor(Number(p.cueShards?.force) || 0)),
        aim: Math.max(0, Math.floor(Number(p.cueShards?.aim) || 0)),
        spin: Math.max(0, Math.floor(Number(p.cueShards?.spin) || 0)),
      },
      pendingBoxes: Array.isArray(p.pendingBoxes) ? p.pendingBoxes.slice(0, 12) : [],
      lastDailyClaimDate: typeof p.lastDailyClaimDate === 'string' ? p.lastDailyClaimDate : undefined,
    };
  } catch {
    return {
      ...DEFAULT_PROFILE,
      arenaWins: {},
      earnedTrophies: [],
      friends: [],
      unlockedCues: [...DEFAULT_PROFILE.unlockedCues],
      unlockedThemes: [...DEFAULT_PROFILE.unlockedThemes],
      cueStats: {...DEFAULT_PROFILE.cueStats},
      cueShards: {...DEFAULT_PROFILE.cueShards},
      pendingBoxes: [],
    };
  }
}

export function incrementBallsPotted(profile: PoolProfile, count: number): PoolProfile {
  const delta = Math.max(0, Math.floor(count));
  if (delta <= 0) return profile;
  return savePoolProfile({
    ...profile,
    ballsPotted: Math.max(0, (profile.ballsPotted || 0) + delta),
  });
}

export function recordShotStats(profile: PoolProfile, successful: boolean): PoolProfile {
  return savePoolProfile({
    ...profile,
    shotsTaken: (profile.shotsTaken || 0) + 1,
    shotsSuccessful: (profile.shotsSuccessful || 0) + (successful ? 1 : 0),
  });
}

export function addPoolFriend(
  profile: PoolProfile,
  name: string,
  friendId?: string
): {profile: PoolProfile; added: boolean} {
  const cleaned = name.trim().slice(0, 24);
  if (!cleaned) return {profile, added: false};
  const key = (friendId || cleaned).toLowerCase();
  const exists = (profile.friends || []).some(
    (f) => f.id.toLowerCase() === key || f.name.toLowerCase() === cleaned.toLowerCase()
  );
  if (exists) return {profile, added: false};
  const next = savePoolProfile({
    ...profile,
    friends: [{id: friendId || cleaned, name: cleaned, addedAt: Date.now()}, ...(profile.friends || [])].slice(0, 50),
  });
  return {profile: next, added: true};
}

export function removePoolFriend(profile: PoolProfile, friendId: string): PoolProfile {
  return savePoolProfile({
    ...profile,
    friends: (profile.friends || []).filter((f) => f.id !== friendId),
  });
}

export function savePoolProfile(profile: PoolProfile): PoolProfile {
  try {
    safeLocalStorage.setItem(POOL_PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // ignore storage quota errors
  }
  return profile;
}

export function claimDailyLoginBonus(profile: PoolProfile): {profile: PoolProfile; claimed: boolean; amount: number} {
  const today = getLocalDateKey();
  if (profile.lastDailyClaimDate === today) {
    return {profile, claimed: false, amount: 0};
  }
  const amount = 50;
  const next = savePoolProfile({
    ...profile,
    coins: profile.coins + amount,
    lastDailyClaimDate: today,
  });
  return {profile: next, claimed: true, amount};
}

export function grantStarterRecoveryIfBroke(profile: PoolProfile, minRequired = 25): {profile: PoolProfile; granted: number} {
  if (profile.coins >= minRequired) return {profile, granted: 0};
  const granted = 75;
  return {
    profile: savePoolProfile({...profile, coins: profile.coins + granted}),
    granted,
  };
}

export function chargeArenaEntryFee(profile: PoolProfile, fee: number): {ok: boolean; profile: PoolProfile} {
  if (fee <= 0) return {ok: true, profile};
  if (profile.coins < fee) return {ok: false, profile};
  return {ok: true, profile: savePoolProfile({...profile, coins: profile.coins - fee})};
}

export function addVictoryBox(
  profile: PoolProfile,
  tier: VictoryBoxTier,
  sourceAr: string,
  sourceEn: string
): {profile: PoolProfile; box: VictoryBox} {
  const box: VictoryBox = {
    id: `box-${Date.now()}-${Math.floor(Math.random() * 9999)}`,
    tier,
    earnedAt: Date.now(),
    sourceAr,
    sourceEn,
  };
  const next = savePoolProfile({
    ...profile,
    pendingBoxes: [box, ...profile.pendingBoxes].slice(0, 12),
  });
  return {profile: next, box};
}

export function openPendingVictoryBox(
  profile: PoolProfile,
  boxId: string
): {profile: PoolProfile; reward: BoxLootReward | null} {
  const target = profile.pendingBoxes.find((b) => b.id === boxId);
  if (!target) return {profile, reward: null};
  const reward = rollVictoryBoxLoot(target.tier);
  const nextShards: CueShards = {...profile.cueShards};
  (Object.keys(reward.shards) as CueStatKey[]).forEach((k) => {
    nextShards[k] = (nextShards[k] || 0) + (reward.shards[k] || 0);
  });
  const next = savePoolProfile({
    ...profile,
    coins: profile.coins + reward.coins,
    cueShards: nextShards,
    pendingBoxes: profile.pendingBoxes.filter((b) => b.id !== boxId),
  });
  return {profile: next, reward};
}

export function upgradeCueStatWithCoins(
  profile: PoolProfile,
  stat: CueStatKey
): {ok: boolean; profile: PoolProfile; reason?: 'max' | 'coins'; cost: number} {
  const curLevel = profile.cueStats[stat];
  if (curLevel >= MAX_CUE_STAT_LEVEL) return {ok: false, profile, reason: 'max', cost: 0};
  const coinCost = getUpgradeCoinCost(curLevel) * 2;
  if (profile.coins < coinCost) return {ok: false, profile, reason: 'coins', cost: coinCost};
  const next = savePoolProfile({
    ...profile,
    coins: profile.coins - coinCost,
    cueStats: {...profile.cueStats, [stat]: curLevel + 1},
  });
  return {ok: true, profile: next, cost: coinCost};
}

export function upgradeCueStat(
  profile: PoolProfile,
  stat: CueStatKey
): {ok: boolean; profile: PoolProfile; reason?: 'max' | 'shards' | 'coins'} {
  const curLevel = profile.cueStats[stat];
  if (curLevel >= MAX_CUE_STAT_LEVEL) return {ok: false, profile, reason: 'max'};
  const shardCost = getUpgradeShardCost(curLevel);
  const coinCost = getUpgradeCoinCost(curLevel);
  if (profile.cueShards[stat] < shardCost) return {ok: false, profile, reason: 'shards'};
  if (profile.coins < coinCost) return {ok: false, profile, reason: 'coins'};
  const next = savePoolProfile({
    ...profile,
    coins: profile.coins - coinCost,
    cueStats: {...profile.cueStats, [stat]: curLevel + 1},
    cueShards: {...profile.cueShards, [stat]: profile.cueShards[stat] - shardCost},
  });
  return {ok: true, profile: next};
}

export function getRankForXp(xp: number): RankInfo {
  let current = RANK_TIERS[0];
  for (const tier of RANK_TIERS) {
    if (xp >= tier.minXp) current = tier;
  }
  return current;
}

export function awardMatchResult(
  profile: PoolProfile,
  outcome: 'win' | 'loss' | 'trick_clear',
  bonusCoins = 0,
  bonusXp = 0
): {profile: PoolProfile; coinsEarned: number; xpEarned: number} {
  let coinsEarned = bonusCoins;
  let xpEarned = bonusXp;
  let wins = profile.wins;
  let losses = profile.losses;
  let streak = profile.streak;

  if (outcome === 'win') {
    wins += 1;
    streak += 1;
    coinsEarned += 100 + Math.min(100, streak * 20);
    xpEarned += 110 + Math.min(80, streak * 15);
  } else if (outcome === 'loss') {
    losses += 1;
    streak = 0;
    coinsEarned += 35;
    xpEarned += 30;
  } else {
    coinsEarned += 65;
    xpEarned += 55;
  }

  const next: PoolProfile = {
    ...profile,
    coins: profile.coins + coinsEarned,
    xp: profile.xp + xpEarned,
    wins,
    losses,
    streak,
    bestStreak: Math.max(profile.bestStreak, streak),
  };
  return {profile: savePoolProfile(next), coinsEarned, xpEarned};
}

export function unlockOrEquipCue(
  profile: PoolProfile,
  cueId: CueSkinId
): {ok: boolean; profile: PoolProfile; action: 'unlocked' | 'equipped' | 'insufficient'} {
  if (profile.unlockedCues.includes(cueId)) {
    const next = savePoolProfile({...profile, equippedCue: cueId});
    return {ok: true, profile: next, action: 'equipped'};
  }
  const cue = CUE_SKINS[cueId];
  if (profile.coins < cue.cost) {
    return {ok: false, profile, action: 'insufficient'};
  }
  const next = savePoolProfile({
    ...profile,
    coins: profile.coins - cue.cost,
    unlockedCues: [...profile.unlockedCues, cueId],
    equippedCue: cueId,
  });
  return {ok: true, profile: next, action: 'unlocked'};
}

export function unlockOrEquipTheme(
  profile: PoolProfile,
  themeId: FeltThemeId
): {ok: boolean; profile: PoolProfile; action: 'unlocked' | 'equipped' | 'insufficient'} {
  if (profile.unlockedThemes.includes(themeId)) {
    const next = savePoolProfile({...profile, equippedTheme: themeId});
    return {ok: true, profile: next, action: 'equipped'};
  }
  const theme = FELT_THEMES[themeId];
  if (profile.coins < theme.cost) {
    return {ok: false, profile, action: 'insufficient'};
  }
  const next = savePoolProfile({
    ...profile,
    coins: profile.coins - theme.cost,
    unlockedThemes: [...profile.unlockedThemes, themeId],
    equippedTheme: themeId,
  });
  return {ok: true, profile: next, action: 'unlocked'};
}

// === Zero-Loss Match Auto-Save Persistence ===
export interface SavedPoolMatch {
  version: 1;
  variant: PoolVariant;
  opponentMode: 'ai' | 'local2p';
  difficulty: AiDifficulty;
  balls: PoolBall[];
  rackBalls: number[];
  turn: 1 | 2;
  groups: {1: BallGroup | null; 2: BallGroup | null};
  ballInHand: boolean;
  matchClockSec: number;
  lowestNineId: number | null;
  shotNumber: number;
  trickStageNum?: number;
  trickShotsUsed?: number;
  blitzTimeLeft?: number;
  blitzScore?: number;
  blitzCombo?: number;
  blitzPots?: number;
  savedAt: number;
}

export function savePoolMatch(snapshot: Omit<SavedPoolMatch, 'version' | 'savedAt'>): void {
  try {
    const payload: SavedPoolMatch = {
      ...snapshot,
      version: 1,
      savedAt: Date.now(),
    };
    safeLocalStorage.setItem(POOL_AUTOSAVE_KEY, JSON.stringify(payload));
  } catch {
    // ignore storage quota errors
  }
}

export function loadSavedPoolMatch(): SavedPoolMatch | null {
  try {
    const raw = safeLocalStorage.getItem(POOL_AUTOSAVE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as Partial<SavedPoolMatch>;
    if (
      data.version !== 1 ||
      !Array.isArray(data.balls) ||
      data.balls.length < 2 ||
      (data.variant !== '8ball' && data.variant !== '9ball' && data.variant !== 'blitz' && data.variant !== 'trick')
    ) {
      return null;
    }
    return {
      version: 1,
      variant: data.variant,
      opponentMode: data.opponentMode === 'local2p' ? 'local2p' : 'ai',
      difficulty: data.difficulty === 'easy' || data.difficulty === 'hard' ? data.difficulty : 'medium',
      balls: data.balls.map((b) => ({
        ...b,
        vx: 0,
        vy: 0,
        spinZ: 0,
      })),
      rackBalls: Array.isArray(data.rackBalls)
        ? data.rackBalls.filter((id): id is number => typeof id === 'number' && id > 0)
        : [],
      turn: data.turn === 2 ? 2 : 1,
      groups: data.groups && typeof data.groups === 'object' ? data.groups : {1: null, 2: null},
      ballInHand: Boolean(data.ballInHand),
      matchClockSec: Math.max(0, Math.floor(Number(data.matchClockSec) || 0)),
      lowestNineId: typeof data.lowestNineId === 'number' ? data.lowestNineId : null,
      shotNumber: Math.max(0, Math.floor(Number(data.shotNumber) || 0)),
      trickStageNum: typeof data.trickStageNum === 'number' ? data.trickStageNum : undefined,
      trickShotsUsed: typeof data.trickShotsUsed === 'number' ? data.trickShotsUsed : undefined,
      blitzTimeLeft: typeof data.blitzTimeLeft === 'number' ? data.blitzTimeLeft : undefined,
      blitzScore: typeof data.blitzScore === 'number' ? data.blitzScore : undefined,
      blitzCombo: typeof data.blitzCombo === 'number' ? data.blitzCombo : undefined,
      blitzPots: typeof data.blitzPots === 'number' ? data.blitzPots : undefined,
      savedAt: Number(data.savedAt) || Date.now(),
    };
  } catch {
    return null;
  }
}

export function clearSavedPoolMatch(): void {
  try {
    safeLocalStorage.removeItem(POOL_AUTOSAVE_KEY);
  } catch {
    // ignore storage errors
  }
}
