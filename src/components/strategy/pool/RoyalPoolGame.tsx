import {memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Bot,
  Box,
  ChevronLeft,
  ChevronRight,
  Coins,
  Crown,
  Film,
  Flame,
  Gift,
  Globe,
  Grid3X3,
  Home,
  Menu,
  MessageCircle,
  Play,
  RotateCcw,
  Settings,
  ShoppingBag,
  SkipForward,
  Sparkles,
  Star,
  Target,
  Timer,
  Trophy,
  UserCheck,
  UserPlus,
  Users,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
  X,
  Zap,
} from 'lucide-react';
import type {Language} from '../../../types';
import {useUnifiedFullscreen} from '../../../hooks/useUnifiedFullscreen';
import {UnifiedFullscreenButton} from '../../common/UnifiedFullscreenButton';
import {trackGameOver} from '../../../utils/gtagEvents';
import {CopyInviteLinkButton} from '../../CopyInviteLinkButton';
import {HowToPlayModal} from '../HowToPlayModal';
import {MultiplayerLobbyModal} from '../MultiplayerLobbyModal';
import {
  playDefeatTone,
  playMatchFound,
  playPoolArmoryUnlock,
  playPoolBallClack,
  playPoolBreakShot,
  playPoolCrystalRackClink,
  playPoolCueStrike,
  playPoolPocketCall,
  playPoolPocketDrop,
  playPoolRailBounce,
  playPoolReplayChime,
  playPoolScratchFoul,
  playPoolTimerTick,
  playShipExplosion,
  playVictoryFanfare,
} from '../strategyAudio';
import type {AiDifficulty, StrategyMoveEnvelope} from '../strategyTypes';
import {useStrategyMultiplayer} from '../useStrategyMultiplayer';
import {
  POOL_ARENAS,
  QUICK_CHAT_EMOJIS,
  QUICK_CHAT_PHRASES,
  QUICK_CHAT_PRESETS,
  getArenaById,
  getDifficultyLabel,
  isArenaUnlocked,
  isTrophyEarned,
  loadBlitzBest,
  saveBlitzBest,
} from './poolArenas';
import type {
  ArenaId,
  BlitzBestData,
  BoxLootReward,
  CueStatKey,
  QuickChatPreset,
  VictoryBox,
} from './poolArenas';
import {PoolArmoryModal} from './PoolArmoryModal';
import type {ShopTabId} from './PoolArmoryModal';
import {PoolProfileModal} from './PoolProfileModal';
import {PoolTrophySvg} from './PoolTrophySvg';
import {PoolVictoryBoxModal} from './PoolVictoryBoxModal';
import {PoolVsOverlay} from './PoolVsOverlay';
import type {PoolVsPlayerInfo} from './PoolVsOverlay';
import {
  CUE_SKINS,
  FELT_THEMES,
  addPoolFriend,
  addVictoryBox,
  awardMatchResult,
  claimDailyLoginBonus,
  clearSavedPoolMatch,
  getRankForXp,
  incrementBallsPotted,
  loadPoolProfile,
  loadSavedPoolMatch,
  openPendingVictoryBox,
  recordShotStats,
  removePoolFriend,
  savePoolMatch,
  savePoolProfile,
  unlockOrEquipCue,
  unlockOrEquipTheme,
  upgradeCueStatWithCoins,
} from './poolCosmetics';
import type {
  CameraViewMode,
  CueSkinId,
  FeltThemeId,
  PoolProfile,
  SavedPoolMatch,
} from './poolCosmetics';
import {
  BALL_R,
  BALL_STYLES,
  FOOT_SPOT_X,
  HEAD_STRING_X,
  MAX_SHOT_SPEED,
  MAX_TRICK_STAGE,
  MIN_SHOT_SPEED,
  OUTER_H,
  OUTER_W,
  TABLE_BOTTOM,
  TABLE_CENTER_Y,
  TABLE_LEFT,
  TABLE_RIGHT,
  TABLE_TOP,
  TABLE_W,
  areBallsMoving,
  clampCuePlacement,
  cloneBalls,
  computeAiPoolShot,
  createBlitzRack,
  createNineBallRack,
  createStandardRack,
  evaluateNineBallTurn,
  evaluatePoolTurn,
  generateTrickShotStage,
  getActivePockets,
  getLowestBallId,
  getRemainingCountForGroup,
  loadPoolProgress,
  savePoolStageCompletion,
  stepPoolPhysics,
} from './poolEngine';
import type {
  BallGroup,
  CueSpinState,
  PocketedEvent,
  PoolBall,
  PoolProgressData,
  PoolSpin,
  PoolVariant,
} from './poolEngine';
import {CrystalBallRack} from './CrystalBallRack';
import {renderPoolFrame} from './poolRenderer';
import type {BallTrailPoint, FloatingTextFX, PoolParticle, RailPulse} from './poolRenderer';

type OpponentMode = 'ai' | 'local2p' | 'online';

interface PoolSyncPayload {
  kind: 'shoot' | 'place_cue' | 'sync' | 'reset' | 'emote';
  variant?: PoolVariant;
  angle?: number;
  power?: number;
  spin?: PoolSpin;
  calledPocketIndex?: number | null;
  x?: number;
  y?: number;
  balls?: PoolBall[];
  turn?: 1 | 2;
  groups?: {1: BallGroup | null; 2: BallGroup | null};
  ballInHand?: boolean;
  winner?: 1 | 2 | null;
  pocketedEvents?: PocketedEvent[];
  emoteId?: string;
}

interface ReplayFrame {
  balls: PoolBall[];
}

interface ChatBubble {
  side: 1 | 2;
  emoji: string;
  text: string;
  id: number;
}

interface RoyalPoolGameProps {
  lang?: Language;
  initialJoinRoom?: string | null;
  initialMode?: 'ai' | 'private' | 'live' | 'trick' | null;
  standalone?: boolean;
}

const ALLOWED_POOL_DOMAINS = [
  'juzoorplay.com',
  'crazygames.com',
  'poki.com',
  'itch.io',
  'itch.zone',
  'gamemonetize.com',
  'gamemonetize.co',
  'vercel.app',
  'netlify.app',
  'usercontent.goog',
  'googleusercontent.com',
  'google.com',
  'localhost',
] as const;

function matchesAllowedDomain(hostname: string): boolean {
  const host = hostname.trim().toLowerCase();
  if (!host) return false;
  return ALLOWED_POOL_DOMAINS.some((domain) => host === domain || host.endsWith(`.${domain}`));
}

function isAllowedPoolDomain(): boolean {
  if (typeof window === 'undefined') return true;
  if (matchesAllowedDomain(window.location.hostname)) return true;
  if (window.location.ancestorOrigins && window.location.ancestorOrigins.length > 0) {
    for (let i = 0; i < window.location.ancestorOrigins.length; i += 1) {
      try {
        const originHost = new URL(window.location.ancestorOrigins[i]).hostname;
        if (matchesAllowedDomain(originHost)) return true;
      } catch {
        // ignore invalid ancestor origin
      }
    }
  }
  if (typeof document !== 'undefined' && document.referrer) {
    try {
      const refHost = new URL(document.referrer).hostname;
      if (matchesAllowedDomain(refHost)) return true;
    } catch {
      // ignore invalid referrer URL
    }
  }
  return false;
}

export function triggerGameMonetizeBanner(): void {
  if (typeof window === 'undefined') return;
  const sdk = (window as unknown as {sdk?: {showBanner?: () => void}}).sdk;
  if (sdk && typeof sdk.showBanner === 'function') {
    try {
      sdk.showBanner();
    } catch {
      // Ignore SDK banner errors
    }
  }
}

const TURN_LIMIT_SEC = 30;
const BLITZ_START_SEC = 60;
const MAX_REPLAY_FRAMES = 420;
const REPLAY_SPEED = 0.32;
const PRO_3D_PERSPECTIVE = 1100;

function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function getBlitzMultiplier(combo: number): number {
  if (combo >= 5) return 5;
  if (combo >= 3) return 3;
  if (combo >= 2) return 2;
  return 1;
}

function createRackForVariant(variant: PoolVariant): PoolBall[] {
  if (variant === '9ball') return createNineBallRack();
  if (variant === 'blitz') return createBlitzRack();
  return createStandardRack();
}

function triggerHaptic(pattern: number | number[]): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    // ignore unsupported haptic contexts
  }
}

function darkenHex(hex: string, factor = 0.52): string {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((ch) => ch + ch)
          .join('')
      : clean;
  if (full.length !== 6) return '#0A2540';
  const r = Math.max(0, Math.min(255, Math.round(parseInt(full.slice(0, 2), 16) * factor)));
  const g = Math.max(0, Math.min(255, Math.round(parseInt(full.slice(2, 4), 16) * factor)));
  const b = Math.max(0, Math.min(255, Math.round(parseInt(full.slice(4, 6), 16) * factor)));
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

const PoolFeltLogo = memo(function PoolFeltLogo({color}: {color: string}) {
  return (
    <div
      aria-hidden="true"
      style={{opacity: 0.18}}
      className="pointer-events-none absolute inset-0 flex select-none items-center justify-center"
    >
      <svg
        viewBox="0 0 360 280"
        className="pointer-events-none h-auto w-[38%] max-w-none select-none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <mask id="jpool-j-cutout">
            <rect x="0" y="0" width="360" height="280" fill="#ffffff" />
            <circle cx="166" cy="128" r="30" fill="#000000" />
          </mask>
          <mask id="jpool-eight-cutout">
            <rect x="0" y="0" width="360" height="280" fill="#ffffff" />
            <circle cx="166" cy="128" r="11.5" fill="#000000" />
          </mask>
        </defs>
        {/* 3-Point Geometric Royal Crown */}
        <g fill={color}>
          <path d="M130 62 L120 26 L154 44 L180 14 L206 44 L240 26 L230 62 Z" />
          <rect x="130" y="66" width="100" height="8" rx="4" />
          <circle cx="120" cy="21" r="4.5" />
          <circle cx="180" cy="9" r="4.5" />
          <circle cx="240" cy="21" r="4.5" />
        </g>
        {/* Bold Geometric Letter J */}
        <g fill={color} mask="url(#jpool-j-cutout)">
          <rect x="180" y="84" width="56" height="16" rx="4" />
          <path d="M196 90 H222 V143 C222 178 199 196 168 196 C137 196 114 178 114 146 V134 H140 V145 C140 162 152 172 168 172 C184 172 196 162 196 144 Z" />
        </g>
        {/* Embedded 8-Ball inside the curve of J */}
        <circle cx="166" cy="128" r="24" fill={color} mask="url(#jpool-eight-cutout)" />
        <text
          x="166"
          y="128"
          textAnchor="middle"
          dominantBaseline="central"
          fontSize="16"
          fontWeight="900"
          fontFamily="'Plus Jakarta Sans', system-ui, -apple-system, sans-serif"
          fill={color}
        >
          8
        </text>
        {/* Brand Wordmark */}
        <text
          x="180"
          y="233"
          textAnchor="middle"
          fontSize="31"
          fontWeight="900"
          letterSpacing="5.5"
          fontFamily="'Plus Jakarta Sans', system-ui, -apple-system, sans-serif"
          fill={color}
        >
          JUZOOR PLAY
        </text>
        {/* Game Subtitle with minimal side rules */}
        <rect x="44" y="254" width="44" height="2.4" rx="1.2" fill={color} />
        <rect x="272" y="254" width="44" height="2.4" rx="1.2" fill={color} />
        <text
          x="180"
          y="261"
          textAnchor="middle"
          fontSize="16"
          fontWeight="800"
          letterSpacing="6.5"
          fontFamily="'Plus Jakarta Sans', system-ui, -apple-system, sans-serif"
          fill={color}
        >
          J POOL PRO
        </text>
      </svg>
    </div>
  );
});

function TurnAvatarRing({
  active,
  timeLeft,
  label,
  sublabel,
  initials,
  accent,
  alignRight = false,
  rankBadge,
  connectionStatus,
  connectionLabel,
  pocketedIds,
  onAvatarClick,
}: {
  active: boolean;
  timeLeft: number;
  label: string;
  sublabel: string;
  initials: string;
  accent: 'gold' | 'sky';
  alignRight?: boolean;
  rankBadge?: {label: string; color: string};
  connectionStatus?: 'connected' | 'playing' | 'disconnected';
  connectionLabel?: string;
  pocketedIds: number[];
  onAvatarClick?: () => void;
}) {
  const r = 20;
  const circ = 2 * Math.PI * r;
  const ratio = active ? Math.max(0, Math.min(1, timeLeft / TURN_LIMIT_SEC)) : 0;
  const dashOffset = circ * (1 - ratio);
  const isUrgent = active && timeLeft <= 5;
  const isWarn = active && timeLeft <= 10 && timeLeft > 5;
  const ringColor = isUrgent ? '#EF4444' : isWarn ? '#F59E0B' : accent === 'gold' ? '#FBBF24' : '#38BDF8';

  return (
    <div
      className={`flex min-w-0 items-center gap-2.5 rounded-2xl border px-2.5 py-1.5 transition ${
        active
          ? isUrgent
            ? 'border-red-500/60 bg-red-950/30'
            : 'border-amber-400/40 bg-slate-900/90'
          : 'border-slate-800/80 bg-slate-950/60 opacity-80'
      } ${alignRight ? 'flex-row-reverse text-end' : 'text-start'}`}
    >
      <div
        role={onAvatarClick ? 'button' : undefined}
        tabIndex={onAvatarClick ? 0 : undefined}
        onClick={onAvatarClick}
        onKeyDown={
          onAvatarClick
            ? (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onAvatarClick();
                }
              }
            : undefined
        }
        title={onAvatarClick ? label : undefined}
        className={`relative flex h-11 w-11 shrink-0 items-center justify-center ${
          onAvatarClick ? 'cursor-pointer transition hover:scale-105' : ''
        }`}
      >
        <svg viewBox="0 0 48 48" className={`h-11 w-11 -rotate-90 ${isUrgent ? 'animate-pulse' : ''}`}>
          <circle cx="24" cy="24" r={r} fill="none" stroke="rgba(148,163,184,0.2)" strokeWidth="3.5" />
          {active && (
            <circle
              cx="24"
              cy="24"
              r={r}
              fill="none"
              stroke={ringColor}
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeDasharray={circ}
              strokeDashoffset={dashOffset}
              style={{transition: 'stroke-dashoffset 0.25s linear, stroke 0.2s ease'}}
            />
          )}
        </svg>
        <div
          className={`absolute flex h-8 w-8 items-center justify-center rounded-full text-[11px] font-black tracking-tight ${
            accent === 'gold' ? 'bg-amber-400/20 text-amber-200' : 'bg-sky-400/20 text-sky-200'
          }`}
        >
          {active ? (
            <span className={`tabular-nums ${isUrgent ? 'text-red-300' : ''}`}>{Math.ceil(timeLeft)}</span>
          ) : (
            initials
          )}
        </div>
      </div>

      <div className="min-w-0 flex-1">
        <div className={`flex items-center gap-1.5 ${alignRight ? 'justify-end' : 'justify-start'}`}>
          <span className="truncate text-xs font-bold text-slate-100">{label}</span>
          {rankBadge && (
            <span
              className="hidden shrink-0 rounded px-1.5 py-0.5 text-[9px] font-bold sm:inline"
              style={{backgroundColor: `${rankBadge.color}22`, color: rankBadge.color}}
            >
              {rankBadge.label}
            </span>
          )}
          {connectionStatus && (
            <span
              title={connectionLabel}
              className={`inline-flex shrink-0 items-center gap-0.5 rounded px-1 py-0.5 text-[9px] font-bold ${
                connectionStatus === 'disconnected'
                  ? 'bg-rose-500/20 text-rose-300'
                  : connectionStatus === 'playing'
                    ? 'bg-amber-500/20 text-amber-200'
                    : 'bg-emerald-500/20 text-emerald-300'
              }`}
            >
              {connectionStatus === 'disconnected' ? (
                <WifiOff className="h-2.5 w-2.5" />
              ) : (
                <Wifi className="h-2.5 w-2.5" />
              )}
              <span className="hidden sm:inline">{connectionLabel}</span>
            </span>
          )}
        </div>
        <p className="truncate text-[10px] font-medium text-slate-400">{sublabel}</p>
        {pocketedIds.length > 0 && (
          <div className={`mt-1 flex items-center gap-0.5 ${alignRight ? 'justify-end' : 'justify-start'}`}>
            {pocketedIds.slice(0, 7).map((id) => {
              const st = BALL_STYLES[id] || BALL_STYLES[1];
              return (
                <span
                  key={id}
                  className="inline-flex h-3.5 w-3.5 items-center justify-center rounded-full text-[7px] font-black shadow-sm"
                  style={{
                    background: st.stripe
                      ? `linear-gradient(180deg,#F8FAFC 24%,${st.color} 24%,${st.color} 76%,#F8FAFC 76%)`
                      : st.color,
                    color: id === 8 ? '#FFFFFF' : '#0F172A',
                  }}
                >
                  {id}
                </span>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export function RoyalPoolGame(props: RoyalPoolGameProps) {
  const allowed = useMemo(() => isAllowedPoolDomain(), []);

  if (!allowed) {
    return (
      <div
        dir="ltr"
        className="flex h-[100dvh] w-full flex-col items-center justify-center bg-[#0B1120] p-6 text-center text-slate-100"
      >
        <div className="w-full max-w-sm space-y-4 rounded-3xl border border-[#F59E0B]/40 bg-[#151F32] p-7 shadow-2xl">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[#F59E0B]/50 bg-[#0B1120] text-[#F59E0B]">
            <Crown className="h-7 w-7" />
          </div>
          <h1 className="text-xl font-black text-white">J Pool Pro</h1>
          <p className="text-xs leading-relaxed text-slate-300">
            This game can only be played on authorized platforms. Play officially on Juzoor Play.
          </p>
          <a
            href="https://juzoorplay.com"
            rel="noopener noreferrer"
            className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-[#F59E0B] text-xs font-black text-[#0B1120] transition hover:bg-[#FBBF24]"
          >
            Play on Juzoor Play
          </a>
        </div>
      </div>
    );
  }

  return <RoyalPoolGameInner {...props} />;
}

function RoyalPoolGameInner({initialJoinRoom, initialMode, standalone = false}: RoyalPoolGameProps) {
  const [lang, setLang] = useState<Language>('en');
  const toggleLanguage = useCallback(() => {
    setLang((prev) => (prev === 'en' ? 'ar' : 'en'));
  }, []);

  const isAr = lang === 'ar';
  const arenaStripRef = useRef<HTMLDivElement | null>(null);

  const scrollArenaStrip = useCallback((dir: 'left' | 'right') => {
    const el = arenaStripRef.current;
    if (!el) return;
    el.scrollBy({left: dir === 'left' ? -220 : 220, behavior: 'smooth'});
  }, []);

  // Launch & Modal State (always opens Modes/Arenas/Armory hub unless explicit deep link)
  const hasExplicitLaunch = Boolean(initialJoinRoom || initialMode);
  const [savedMatch, setSavedMatch] = useState<SavedPoolMatch | null>(() =>
    hasExplicitLaunch ? null : loadSavedPoolMatch()
  );
  const [showLaunchModal, setShowLaunchModal] = useState(!hasExplicitLaunch);
  const [variant, setVariant] = useState<PoolVariant>(() =>
    initialMode === 'trick' ? 'trick' : '8ball'
  );
  const [opponentMode, setOpponentMode] = useState<OpponentMode>(() =>
    initialJoinRoom || initialMode === 'private' || initialMode === 'live' ? 'online' : 'ai'
  );
  const [lobbyTab, setLobbyTab] = useState<'private' | 'live'>(initialMode === 'live' ? 'live' : 'private');
  const [difficulty, setDifficulty] = useState<AiDifficulty>('medium');
  const [muted, setMuted] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [loopEpoch, setLoopEpoch] = useState(0);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const fs = useUnifiedFullscreen({
    targetRef: rootRef,
    isFullscreen: fullscreen,
    exitOnEscape: true,
    onChange: setFullscreen,
  });

  useEffect(() => {
    if (!standalone || typeof document === 'undefined') return;
    document.documentElement.classList.add('juzoor-fs-lock');
    document.body.classList.add('juzoor-fs-lock');
    return () => {
      document.documentElement.classList.remove('juzoor-fs-lock');
      document.body.classList.remove('juzoor-fs-lock');
    };
  }, [standalone]);

  // Pause/Mute game audio during GameMonetize ad playback
  const preAdMutedRef = useRef(muted);
  useEffect(() => {
    const handleSdkPause = () => {
      preAdMutedRef.current = mutedRef.current;
      setMuted(true);
      mutedRef.current = true;
    };
    const handleSdkStart = () => {
      setMuted(preAdMutedRef.current);
      mutedRef.current = preAdMutedRef.current;
    };
    window.addEventListener('gamemonetize:pause', handleSdkPause);
    window.addEventListener('gamemonetize:start', handleSdkStart);
    return () => {
      window.removeEventListener('gamemonetize:pause', handleSdkPause);
      window.removeEventListener('gamemonetize:start', handleSdkStart);
    };
  }, []);
  const [showHowToPlay, setShowHowToPlay] = useState(false);
  const [showArmory, setShowArmory] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [armoryInitialTab, setArmoryInitialTab] = useState<ShopTabId>('tables');
  const [showLobby, setShowLobby] = useState(
    Boolean(initialJoinRoom || initialMode === 'private' || initialMode === 'live')
  );
  const [showStagePicker, setShowStagePicker] = useState(false);
  const [showSpinMenu, setShowSpinMenu] = useState(false);
  const [showSettingsMenu, setShowSettingsMenu] = useState(false);
  const [showChatMenu, setShowChatMenu] = useState(false);
  const [chatTab, setChatTab] = useState<'emojis' | 'phrases'>('emojis');
  const [vsOverlay, setVsOverlay] = useState<{
    opponent: PoolVsPlayerInfo;
  } | null>(null);
  const [openingBox, setOpeningBox] = useState<VictoryBox | null>(null);

  // Cosmetics, Economy, Arenas & Upgrades Profile
  const [profile, setProfile] = useState<PoolProfile>(() => loadPoolProfile());
  const [dailyBonusBanner, setDailyBonusBanner] = useState<number | null>(null);
  const [viewMode, setViewMode] = useState<CameraViewMode>(() => loadPoolProfile().viewMode);
  const [selectedArenaId, setSelectedArenaId] = useState<ArenaId>(() => loadPoolProfile().selectedArena);
  const [blitzBest, setBlitzBest] = useState<BlitzBestData>(() => loadBlitzBest());

  // Quick Chat Floating Bubbles
  const [chatBubbles, setChatBubbles] = useState<ChatBubble[]>([]);
  const chatIdRef = useRef(0);

  // Match State
  const [turn, setTurn] = useState<1 | 2>(1);
  const [groups, setGroups] = useState<{1: BallGroup | null; 2: BallGroup | null}>({1: null, 2: null});
  const [ballInHand, setBallInHand] = useState<boolean>(false);
  const [isShootingPhase, setIsShootingPhase] = useState(false);
  const [winner, setWinner] = useState<1 | 2 | null>(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [royalGroupBanner, setRoyalGroupBanner] = useState<{group: BallGroup; playerNum: 1 | 2} | null>(null);
  const [power, setPower] = useState(0);
  const [spin, setSpin] = useState<PoolSpin>({x: 0, y: 0});
  const [calledPocketIndex, setCalledPocketIndex] = useState<number | null>(null);
  const [pocketedList, setPocketedList] = useState<number[]>([]);
  const [rackBalls, setRackBalls] = useState<number[]>([]);
  const [myOnlineSeat, setMyOnlineSeat] = useState<1 | 2>(1);
  const [turnTimeLeft, setTurnTimeLeft] = useState<number>(TURN_LIMIT_SEC);
  const [matchClockSec, setMatchClockSec] = useState<number>(0);
  const [lowestNineId, setLowestNineId] = useState<number | null>(1);
  const [lastReward, setLastReward] = useState<{coins: number; xp: number; box?: VictoryBox} | null>(null);

  // Blitz 60s Survival Mode State
  const [blitzTimeLeft, setBlitzTimeLeft] = useState<number>(BLITZ_START_SEC);
  const [blitzScore, setBlitzScore] = useState<number>(0);
  const [blitzCombo, setBlitzCombo] = useState<number>(0);
  const [blitzPots, setBlitzPots] = useState<number>(0);
  const [blitzOver, setBlitzOver] = useState<boolean>(false);

  // Replay State
  const [canReplay, setCanReplay] = useState(false);
  const [isReplaying, setIsReplaying] = useState(false);

  // Trick-Shot 150-Stage State
  const [poolProgress, setPoolProgress] = useState<PoolProgressData>(() => loadPoolProgress());
  const [trickStageNum, setTrickStageNum] = useState<number>(() =>
    Math.min(MAX_TRICK_STAGE, loadPoolProgress().highestUnlocked)
  );
  const [trickData, setTrickData] = useState(() => generateTrickShotStage(trickStageNum));
  const [trickShotsUsed, setTrickShotsUsed] = useState<number>(0);
  const [trickResult, setTrickResult] = useState<'win' | 'fail' | null>(null);

  // Sync with explicit initialMode prop
  useEffect(() => {
    if (initialMode === 'private') {
      setOpponentMode('online');
      setLobbyTab('private');
      setShowLobby(true);
      setShowLaunchModal(false);
    } else if (initialMode === 'live') {
      setOpponentMode('online');
      setLobbyTab('live');
      setShowLobby(true);
      setShowLaunchModal(false);
    } else if (initialMode === 'trick') {
      setVariant('trick');
      setShowLobby(false);
      setShowLaunchModal(false);
      if (!standalone) setFullscreen(true);
    } else if (initialMode === 'ai') {
      setOpponentMode('ai');
      setShowLobby(false);
      setShowLaunchModal(false);
      if (!standalone) setFullscreen(true);
    }
  }, [initialMode, standalone]);

  // Physics & Loop Refs
  const arenaWrapRef = useRef<HTMLDivElement | null>(null);
  const canvasBoxRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isPortrait, setIsPortrait] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerHeight > window.innerWidth : false
  );
  const isPortraitRef = useRef<boolean>(isPortrait);
  const ballsRef = useRef<PoolBall[]>(createRackForVariant(variant));
  const particlesRef = useRef<PoolParticle[]>([]);
  const floatingTextsRef = useRef<FloatingTextFX[]>([]);
  const ballTrailsRef = useRef<Map<number, BallTrailPoint[]>>(new Map());
  const railPulsesRef = useRef<RailPulse[]>([]);
  const detonatedBombIdsRef = useRef<Set<number>>(new Set());
  const shakeRef = useRef<{mag: number; time: number}>({mag: 0, time: 0});
  const camRef = useRef<{rotX: number; zoom: number; panX: number; panY: number}>({
    rotX: 0,
    zoom: 1,
    panX: 0,
    panY: 0,
  });
  const directCuePullRef = useRef<{active: boolean; startX: number; startY: number}>({
    active: false,
    startX: 0,
    startY: 0,
  });
  const shotNumberRef = useRef<number>(0);
  const lastShotPowerRef = useRef<number>(0);
  const cueStartPosRef = useRef<{x: number; y: number} | null>(null);
  const [controlSide, setControlSide] = useState<'left' | 'right'>(() => {
    try {
      const saved = window.localStorage.getItem('juzoor_pool_hand_side');
      return saved === 'right' ? 'right' : 'left';
    } catch {
      return 'left';
    }
  });
  const cueSpinStateRef = useRef<CueSpinState | null>(null);
  const replayBufferRef = useRef<ReplayFrame[]>([]);
  const replayIndexRef = useRef<number>(0);
  const isReplayingRef = useRef<boolean>(false);
  const lastFrameRecordTsRef = useRef<number>(0);

  useEffect(() => {
    isPortraitRef.current = isPortrait;
  }, [isPortrait]);

  // Stable viewport orientation check (never reads flex child dimensions to prevent layout thrash loops)
  useEffect(() => {
    const updateOrientation = () => {
      const next = window.innerHeight > window.innerWidth;
      isPortraitRef.current = next;
      setIsPortrait((prev) => (prev === next ? prev : next));
    };
    updateOrientation();
    const mql = window.matchMedia?.('(orientation: portrait)');
    const onMedia = () => updateOrientation();
    mql?.addEventListener?.('change', onMedia);
    window.addEventListener('resize', updateOrientation);
    window.addEventListener('orientationchange', updateOrientation);
    return () => {
      mql?.removeEventListener?.('change', onMedia);
      window.removeEventListener('resize', updateOrientation);
      window.removeEventListener('orientationchange', updateOrientation);
    };
  }, []);

  // Synchronously match canvas backing resolution to CSS box on orientation switch (zero ghost frame)
  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = (isPortrait ? OUTER_H : OUTER_W) * dpr;
    const targetH = (isPortrait ? OUTER_W : OUTER_H) * dpr;
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }, [isPortrait]);

  const aimAngleRef = useRef<number>(0);
  const powerRef = useRef<number>(0);
  const spinRef = useRef<PoolSpin>({x: 0, y: 0});
  const isPullingRef = useRef<boolean>(false);
  const isSpinDraggingRef = useRef<boolean>(false);
  const wheelLastYRef = useRef<number | null>(null);
  const isAimingDragRef = useRef<boolean>(false);
  const isPlacingCueRef = useRef<boolean>(false);
  const ballsMovingRef = useRef<boolean>(false);
  const shotInFlightRef = useRef<boolean>(false);
  const firstHitRef = useRef<number | null>(null);
  const lowestBeforeShotRef = useRef<number | null>(1);
  const turnPocketedEventsRef = useRef<PocketedEvent[]>([]);
  const lastSoundRef = useRef<number>(0);
  const rafRef = useRef<number | null>(null);
  const lastTsRef = useRef<number>(0);
  const elapsedRef = useRef<number>(0);
  const aiTimerRef = useRef<number | null>(null);
  const bannerTimerRef = useRef<number | null>(null);
  const royalBannerTimerRef = useRef<number | null>(null);
  const rackBallsRef = useRef<number[]>([]);
  const lastTickIntRef = useRef<number>(TURN_LIMIT_SEC);

  // Sync Refs for closures
  const variantRef = useRef<PoolVariant>(variant);
  const opponentModeRef = useRef<OpponentMode>(opponentMode);
  const difficultyRef = useRef<AiDifficulty>(difficulty);
  const turnRef = useRef<1 | 2>(turn);
  const groupsRef = useRef(groups);
  const ballInHandRef = useRef(ballInHand);
  const winnerRef = useRef<1 | 2 | null>(winner);
  const mutedRef = useRef(muted);
  const profileRef = useRef<PoolProfile>(profile);
  const mySeatRef = useRef<1 | 2>(myOnlineSeat);
  const calledPocketRef = useRef<number | null>(calledPocketIndex);
  const trickDataRef = useRef(trickData);
  const trickStageNumRef = useRef<number>(trickStageNum);
  const trickShotsRef = useRef(trickShotsUsed);
  const isArRef = useRef(isAr);
  const lowestNineRef = useRef<number | null>(lowestNineId);
  const matchClockSecRef = useRef<number>(matchClockSec);
  const viewModeRef = useRef<CameraViewMode>(viewMode);
  const selectedArenaRef = useRef<ArenaId>(selectedArenaId);
  const blitzTimeLeftRef = useRef<number>(blitzTimeLeft);
  const blitzScoreRef = useRef(blitzScore);
  const blitzComboRef = useRef(blitzCombo);
  const blitzPotsRef = useRef(blitzPots);
  const blitzOverRef = useRef(blitzOver);
  const isShootingEightBallRef = useRef<boolean>(false);
  const launchShotRef = useRef<(angle: number, pwr: number, shotSpin?: PoolSpin, fromRemote?: boolean) => void>(() => {});
  const aiAimAnimRef = useRef<{
    active: boolean;
    startAngle: number;
    targetAngle: number;
    currentAngle: number;
    targetPower: number;
    currentPower: number;
    elapsed: number;
    duration: number;
    spin: PoolSpin;
    calledPocketIndex: number | null;
  }>({
    active: false,
    startAngle: 0,
    targetAngle: 0,
    currentAngle: 0,
    targetPower: 0,
    currentPower: 0,
    elapsed: 0,
    duration: 1.15,
    spin: {x: 0, y: 0},
    calledPocketIndex: null,
  });
  const handleShotSettledRef = useRef<() => void>(() => {});

  useEffect(() => {
    variantRef.current = variant;
    opponentModeRef.current = opponentMode;
    difficultyRef.current = difficulty;
    turnRef.current = turn;
    groupsRef.current = groups;
    ballInHandRef.current = ballInHand;
    winnerRef.current = winner;
    mutedRef.current = muted;
    profileRef.current = profile;
    mySeatRef.current = myOnlineSeat;
    calledPocketRef.current = calledPocketIndex;
    trickDataRef.current = trickData;
    trickStageNumRef.current = trickStageNum;
    trickShotsRef.current = trickShotsUsed;
    isArRef.current = isAr;
    spinRef.current = spin;
    isReplayingRef.current = isReplaying;
    lowestNineRef.current = lowestNineId;
    matchClockSecRef.current = matchClockSec;
    viewModeRef.current = viewMode;
    selectedArenaRef.current = selectedArenaId;
    blitzTimeLeftRef.current = blitzTimeLeft;
    blitzScoreRef.current = blitzScore;
    blitzComboRef.current = blitzCombo;
    blitzPotsRef.current = blitzPots;
    blitzOverRef.current = blitzOver;
  });

  // Daily Login Bonus (+50 Tokens) on Mount
  useEffect(() => {
    const bonus = claimDailyLoginBonus(profileRef.current);
    if (bonus.claimed) {
      setProfile(bonus.profile);
      profileRef.current = bonus.profile;
      setDailyBonusBanner(bonus.amount);
      playPoolArmoryUnlock(mutedRef.current);
      window.setTimeout(() => setDailyBonusBanner(null), 4000);
    }
  }, []);

  // Prevent Android/Samsung Chrome pull-to-refresh & scroll bounce while J Pool Pro is mounted
  useEffect(() => {
    const prevBodyTouch = document.body.style.touchAction;
    const prevBodyOverscroll = document.body.style.overscrollBehavior;
    const prevHtmlOverscroll = document.documentElement.style.overscrollBehavior;
    document.body.style.touchAction = 'none';
    document.body.style.overscrollBehavior = 'none';
    document.documentElement.style.overscrollBehavior = 'none';
    return () => {
      document.body.style.touchAction = prevBodyTouch;
      document.body.style.overscrollBehavior = prevBodyOverscroll;
      document.documentElement.style.overscrollBehavior = prevHtmlOverscroll;
    };
  }, []);

  const pushChatBubble = useCallback((side: 1 | 2, preset: QuickChatPreset) => {
    const id = ++chatIdRef.current;
    const bubble: ChatBubble = {
      side,
      emoji: preset.emoji,
      text: isArRef.current ? preset.textAr : preset.textEn,
      id,
    };
    setChatBubbles((prev) => [...prev.filter((b) => b.side !== side), bubble]);
    window.setTimeout(() => {
      setChatBubbles((prev) => prev.filter((b) => b.id !== id));
    }, 2600);
  }, []);

  const spawnFloatingText = useCallback(
    (x: number, y: number, text: string, color: string, scale = 1) => {
      floatingTextsRef.current.push({
        x,
        y,
        vy: -52,
        text,
        color,
        life: 1.05,
        maxLife: 1.05,
        scale,
      });
    },
    []
  );

  const flashBanner = useCallback((msg: string, ms = 2600) => {
    if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
    setStatusBanner(msg);
    bannerTimerRef.current = window.setTimeout(() => {
      setStatusBanner((cur) => (cur === msg ? null : cur));
    }, ms);
  }, []);

  const spawnChalkBurst = useCallback((x: number, y: number, angle: number, color: string, count = 12) => {
    for (let i = 0; i < count; i++) {
      const spread = (Math.random() - 0.5) * 1.1;
      const spd = 45 + Math.random() * 145;
      particlesRef.current.push({
        x: x - Math.cos(angle) * BALL_R,
        y: y - Math.sin(angle) * BALL_R,
        vx: Math.cos(angle + spread + Math.PI) * spd,
        vy: Math.sin(angle + spread + Math.PI) * spd,
        size: 2 + Math.random() * 2.5,
        life: 0.42 + Math.random() * 0.28,
        maxLife: 0.7,
        color,
        kind: 'dust',
      });
    }
  }, []);

  const spawnImpactSparks = useCallback((x: number, y: number, strength: number) => {
    const count = Math.min(8, Math.max(2, Math.floor(strength * 7)));
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 30 + Math.random() * 110 * strength;
      particlesRef.current.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 1.6 + Math.random() * 1.8,
        life: 0.22 + Math.random() * 0.16,
        maxLife: 0.38,
        color: i % 2 === 0 ? '#FEF08A' : '#FFFFFF',
        kind: 'dust',
      });
    }
  }, []);

  const spawnPocketRing = useCallback((x: number, y: number, ballId: number) => {
    const st = BALL_STYLES[ballId] || BALL_STYLES[1];
    particlesRef.current.push({
      x,
      y,
      vx: 0,
      vy: 0,
      size: 16,
      life: 0.58,
      maxLife: 0.58,
      color: st.color === '#111827' ? '#FBBF24' : st.color,
      kind: 'ring',
    });
    // Golden radial starburst flare
    particlesRef.current.push({
      x,
      y,
      vx: 0,
      vy: 0,
      size: 15,
      life: 0.48,
      maxLife: 0.48,
      color: '#FDE047',
      kind: 'starburst',
      rot: Math.random() * Math.PI,
    });
    // Fine golden sparkle flecks radiating smoothly out of pocket
    const sparkPalette = ['#FEF08A', '#FDE047', '#FBBF24', '#FFFBEB'];
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + Math.random() * 0.28;
      const spd = 60 + Math.random() * 110;
      particlesRef.current.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 1.9 + Math.random() * 2.1,
        life: 0.48 + Math.random() * 0.28,
        maxLife: 0.76,
        color: sparkPalette[i % sparkPalette.length],
        kind: 'dust',
      });
    }
  }, []);

  const spawnConfettiBurst = useCallback(() => {
    const colors = ['#FDE047', '#FBBF24', '#F59E0B', '#FEF3C7', '#FFFBEB', '#34D399', '#38BDF8'];
    for (let i = 0; i < 95; i++) {
      const isGold = i % 3 !== 0;
      const x = OUTER_W * (0.12 + Math.random() * 0.76);
      const y = TABLE_TOP + Math.random() * 80;
      particlesRef.current.push({
        x,
        y,
        vx: (Math.random() - 0.5) * 310,
        vy: -110 - Math.random() * 240,
        size: 4 + Math.random() * 4.5,
        life: 2.1 + Math.random() * 1.4,
        maxLife: 3.5,
        color: isGold ? colors[i % 5] : colors[5 + (i % 2)],
        kind: 'confetti',
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 12,
      });
    }
  }, []);

  // Derived helper: does the active player need to call a pocket for the 8-ball?
  const isPlayerOnEight = useCallback((player: 1 | 2, balls: PoolBall[], grps: {1: BallGroup | null; 2: BallGroup | null}) => {
    if (variantRef.current !== '8ball') return false;
    const g = grps[player];
    return g !== null && getRemainingCountForGroup(balls, g) === 0;
  }, []);

  const launchShot = useCallback(
    (angle: number, pwr: number, shotSpin?: PoolSpin, fromRemote = false) => {
      const cue = ballsRef.current.find((b) => b.id === 0 && !b.pocketed);
      if (!cue || ballsMovingRef.current) return;
      const forceLv = profileRef.current.cueStats?.force ?? 1;
      const spinLv = profileRef.current.cueStats?.spin ?? 1;
      const forceScale = 1 + (forceLv - 1) * 0.028;
      const spinScale = 1 + (spinLv - 1) * 0.055;

      const clampedPwr = Math.max(0.12, Math.min(1, pwr));
      const speed = (MIN_SHOT_SPEED + clampedPwr * (MAX_SHOT_SPEED - MIN_SHOT_SPEED)) * forceScale;
      const activeSpin = shotSpin ?? spinRef.current;

      cue.vx = Math.cos(angle) * speed;
      cue.vy = Math.sin(angle) * speed;
      cue.spinZ = activeSpin.x * 16 * clampedPwr * spinScale;

      cueSpinStateRef.current = {
        topBack: activeSpin.y * speed * 0.42 * spinScale,
        side: activeSpin.x * spinScale,
        shotDirX: Math.cos(angle),
        shotDirY: Math.sin(angle),
        appliedAfterHit: false,
      };

      lowestBeforeShotRef.current = getLowestBallId(ballsRef.current);
      aimAngleRef.current = angle;
      firstHitRef.current = null;
      turnPocketedEventsRef.current = [];
      replayBufferRef.current = [{balls: cloneBalls(ballsRef.current)}];
      lastFrameRecordTsRef.current = performance.now();
      setCanReplay(false);
      setIsReplaying(false);
      isReplayingRef.current = false;

      ballsMovingRef.current = true;
      shotInFlightRef.current = true;
      setBallInHand(false);
      ballInHandRef.current = false;
      setIsShootingPhase(true);
      setPower(0);
      powerRef.current = 0;

      // Reset spin gently after human shot so next shot starts centered
      if (!fromRemote && !(variantRef.current !== 'trick' && opponentModeRef.current === 'ai' && turnRef.current === 2)) {
        setSpin({x: 0, y: 0});
        spinRef.current = {x: 0, y: 0};
      }

      const activeTheme = FELT_THEMES[profileRef.current.equippedTheme];
      spawnChalkBurst(cue.x, cue.y, angle, activeTheme.chalkColor, clampedPwr >= 0.72 ? 22 : 14);
      const isBreak =
        shotNumberRef.current === 0 &&
        variantRef.current !== 'trick' &&
        variantRef.current !== 'blitz';
      shotNumberRef.current += 1;
      lastShotPowerRef.current = clampedPwr;
      cueStartPosRef.current = {x: cue.x, y: cue.y};

      // Trigger cinematic Action Zoom when legally shooting the decisive final 8-Ball
      const activeShooter = turnRef.current;
      isShootingEightBallRef.current =
        variantRef.current === '8ball' &&
        groupsRef.current[activeShooter] !== null &&
        getRemainingCountForGroup(ballsRef.current, groupsRef.current[activeShooter]!) === 0;

      if (isBreak) {
        shakeRef.current = {mag: Math.max(4.6, 6.4 * clampedPwr), time: 0.34};
        playPoolBreakShot(mutedRef.current, clampedPwr);
        triggerHaptic([16, 18, 12]);
        if (clampedPwr >= 0.72) {
          flashBanner(isArRef.current ? '⚡ كسر قوي!' : '⚡ Power Break!', 2200);
        }
      } else {
        if (clampedPwr >= 0.65) {
          shakeRef.current = {mag: 3.6 * clampedPwr, time: 0.2};
        }
        playPoolCueStrike(mutedRef.current, clampedPwr);
        triggerHaptic(8);
      }

      if (variantRef.current === 'trick' && !fromRemote) {
        setTrickShotsUsed((s) => s + 1);
        trickShotsRef.current += 1;
      }
    },
    [spawnChalkBurst, flashBanner]
  );

  useEffect(() => {
    launchShotRef.current = launchShot;
  }, [launchShot]);

  const resetMatch = useCallback((nextVariant?: PoolVariant) => {
    const v = nextVariant ?? variantRef.current;
    clearSavedPoolMatch();
    setSavedMatch(null);
    if (aiTimerRef.current) {
      window.clearTimeout(aiTimerRef.current);
      aiTimerRef.current = null;
    }
    aiAimAnimRef.current.active = false;
    isShootingEightBallRef.current = false;
    ballsRef.current = createRackForVariant(v);
    particlesRef.current = [];
    floatingTextsRef.current = [];
    detonatedBombIdsRef.current.clear();
    ballTrailsRef.current.clear();
    railPulsesRef.current = [];
    shotNumberRef.current = 0;
    lastShotPowerRef.current = 0;
    cueStartPosRef.current = null;
    shakeRef.current = {mag: 0, time: 0};
    replayBufferRef.current = [];
    cueSpinStateRef.current = null;
    ballsMovingRef.current = false;
    shotInFlightRef.current = false;
    isReplayingRef.current = false;
    setIsReplaying(false);
    setCanReplay(false);
    aimAngleRef.current = 0;
    powerRef.current = 0;
    setPower(0);
    setSpin({x: 0, y: 0});
    spinRef.current = {x: 0, y: 0};
    setCalledPocketIndex(null);
    calledPocketRef.current = null;
    setTurn(1);
    turnRef.current = 1;
    setGroups({1: null, 2: null});
    groupsRef.current = {1: null, 2: null};
    setBallInHand(false);
    ballInHandRef.current = false;
    setIsShootingPhase(false);
    setWinner(null);
    winnerRef.current = null;
    setPocketedList([]);
    rackBallsRef.current = [];
    setRackBalls([]);
    if (royalBannerTimerRef.current) window.clearTimeout(royalBannerTimerRef.current);
    setRoyalGroupBanner(null);
    setLastReward(null);
    setStatusBanner(null);
    setTurnTimeLeft(TURN_LIMIT_SEC);
    lastTickIntRef.current = TURN_LIMIT_SEC;
    setMatchClockSec(0);
    setBlitzTimeLeft(BLITZ_START_SEC);
    setBlitzScore(0);
    blitzScoreRef.current = 0;
    setBlitzCombo(0);
    blitzComboRef.current = 0;
    setBlitzPots(0);
    blitzPotsRef.current = 0;
    setBlitzOver(false);
    blitzOverRef.current = false;
    const low = v === '9ball' ? getLowestBallId(ballsRef.current) : null;
    setLowestNineId(low);
    lowestNineRef.current = low;
  }, []);

  const loadTrickStage = useCallback((stageNum: number) => {
    clearSavedPoolMatch();
    setSavedMatch(null);
    const safe = Math.max(1, Math.min(MAX_TRICK_STAGE, stageNum));
    const data = generateTrickShotStage(safe);
    setTrickStageNum(safe);
    setTrickData(data);
    trickDataRef.current = data;
    ballsRef.current = cloneBalls(data.balls);
    particlesRef.current = [];
    floatingTextsRef.current = [];
    detonatedBombIdsRef.current.clear();
    ballTrailsRef.current.clear();
    shakeRef.current = {mag: 0, time: 0};
    replayBufferRef.current = [];
    cueSpinStateRef.current = null;
    ballsMovingRef.current = false;
    shotInFlightRef.current = false;
    isReplayingRef.current = false;
    setIsReplaying(false);
    setCanReplay(false);
    setTrickShotsUsed(0);
    trickShotsRef.current = 0;
    setTrickResult(null);
    setLastReward(null);
    setSpin({x: 0, y: 0});
    spinRef.current = {x: 0, y: 0};
    setBallInHand(false);
    ballInHandRef.current = false;
    setIsShootingPhase(false);
    setWinner(null);
    winnerRef.current = null;
    setPocketedList([]);
    rackBallsRef.current = [];
    setRackBalls([]);
    if (royalBannerTimerRef.current) window.clearTimeout(royalBannerTimerRef.current);
    setRoyalGroupBanner(null);
    setShowStagePicker(false);
    setTurnTimeLeft(TURN_LIMIT_SEC);
    lastTickIntRef.current = TURN_LIMIT_SEC;
    setMatchClockSec(0);

    const cue = data.balls.find((b) => b.id === 0);
    const firstTarget = data.balls.find((b) => b.id === data.targetIds[0]);
    if (cue && firstTarget) {
      aimAngleRef.current = Math.atan2(firstTarget.y - cue.y, firstTarget.x - cue.x);
    }
  }, []);

  // Online Multiplayer Hook
  const handleRemoteMove = useCallback(
    (env: StrategyMoveEnvelope<unknown>) => {
      const payload = env.payload as PoolSyncPayload;
      if (!payload) return;
      if (payload.kind === 'shoot' && payload.angle !== undefined && payload.power !== undefined) {
        if (typeof payload.calledPocketIndex === 'number' || payload.calledPocketIndex === null) {
          setCalledPocketIndex(payload.calledPocketIndex);
          calledPocketRef.current = payload.calledPocketIndex;
        }
        launchShot(payload.angle, payload.power, payload.spin ?? {x: 0, y: 0}, true);
      } else if (payload.kind === 'place_cue' && payload.x !== undefined && payload.y !== undefined) {
        const cue = ballsRef.current.find((b) => b.id === 0);
        if (cue) {
          cue.pocketed = false;
          cue.x = payload.x;
          cue.y = payload.y;
          cue.vx = 0;
          cue.vy = 0;
        }
      } else if (payload.kind === 'sync' && payload.balls) {
        ballsRef.current = cloneBalls(payload.balls);
        ballsMovingRef.current = false;
        shotInFlightRef.current = false;
        setIsShootingPhase(false);
        if (payload.variant) {
          setVariant(payload.variant);
          variantRef.current = payload.variant;
        }
        if (payload.turn) {
          setTurn(payload.turn);
          turnRef.current = payload.turn;
        }
        const hadOpenTableRemote = groupsRef.current[1] === null;
        if (payload.groups) {
          setGroups(payload.groups);
          groupsRef.current = payload.groups;
          if (
            hadOpenTableRemote &&
            payload.groups[1] !== null &&
            (payload.variant ?? variantRef.current) === '8ball' &&
            payload.winner == null
          ) {
            const mySeat = mySeatRef.current;
            const myGrp = payload.groups[mySeat];
            if (myGrp) {
              if (royalBannerTimerRef.current) window.clearTimeout(royalBannerTimerRef.current);
              setRoyalGroupBanner({group: myGrp, playerNum: mySeat});
              royalBannerTimerRef.current = window.setTimeout(() => setRoyalGroupBanner(null), 2000);
            }
          }
        }
        if (typeof payload.ballInHand === 'boolean') {
          setBallInHand(payload.ballInHand);
          ballInHandRef.current = payload.ballInHand;
        }
        if (payload.winner !== undefined) {
          setWinner(payload.winner);
          winnerRef.current = payload.winner;
        }
        setCalledPocketIndex(null);
        calledPocketRef.current = null;
        setTurnTimeLeft(TURN_LIMIT_SEC);
        lastTickIntRef.current = TURN_LIMIT_SEC;
        setLowestNineId(getLowestBallId(ballsRef.current));
        const syncedPocketed = ballsRef.current.filter((b) => b.pocketed && b.id !== 0).map((b) => b.id);
        setPocketedList(syncedPocketed);
        const keptSynced = rackBallsRef.current.filter((id) => syncedPocketed.includes(id));
        const missingSynced = syncedPocketed.filter((id) => !keptSynced.includes(id));
        const nextRackSynced = [...keptSynced, ...missingSynced];
        rackBallsRef.current = nextRackSynced;
        setRackBalls(nextRackSynced);
      } else if (payload.kind === 'reset') {
        resetMatch(payload.variant);
      } else if (payload.kind === 'emote' && payload.emoteId) {
        const preset = QUICK_CHAT_PRESETS.find((q) => q.id === payload.emoteId);
        if (preset) {
          const oppSeat: 1 | 2 = mySeatRef.current === 1 ? 2 : 1;
          pushChatBubble(oppSeat, preset);
        }
      }
    },
    [launchShot, resetMatch, pushChatBubble]
  );

  const mp = useStrategyMultiplayer<PoolSyncPayload>({
    gameId: 'pool',
    isAr,
    onRemoteMove: handleRemoteMove,
    onRequestStateSync: () => ({
      variant: variantRef.current,
      balls: cloneBalls(ballsRef.current),
      turn: turnRef.current,
      groups: groupsRef.current,
      ballInHand: ballInHandRef.current,
      winner: winnerRef.current,
    }),
    onReceiveStateSync: (snapshot) => {
      const data = snapshot as Partial<PoolSyncPayload> | null;
      if (!data || !Array.isArray(data.balls)) return;
      ballsRef.current = cloneBalls(data.balls);
      ballsMovingRef.current = false;
      shotInFlightRef.current = false;
      setIsShootingPhase(false);
      if (data.variant) {
        setVariant(data.variant);
        variantRef.current = data.variant;
      }
      if (data.turn) {
        setTurn(data.turn);
        turnRef.current = data.turn;
      }
      if (data.groups) {
        setGroups(data.groups);
        groupsRef.current = data.groups;
      }
      if (typeof data.ballInHand === 'boolean') {
        setBallInHand(data.ballInHand);
        ballInHandRef.current = data.ballInHand;
      }
      if (data.winner !== undefined) {
        setWinner(data.winner);
        winnerRef.current = data.winner;
      }
      setLowestNineId(getLowestBallId(ballsRef.current));
      const syncedStatePocketed = ballsRef.current.filter((b) => b.pocketed && b.id !== 0).map((b) => b.id);
      setPocketedList(syncedStatePocketed);
      rackBallsRef.current = syncedStatePocketed;
      setRackBalls(syncedStatePocketed);
    },
    onMatchStarted: (role, _code, oppName) => {
      const seat: 1 | 2 = role;
      setOpponentMode('online');
      opponentModeRef.current = 'online';
      if (variantRef.current === 'trick') {
        setVariant('8ball');
        variantRef.current = '8ball';
      }
      setMyOnlineSeat(seat);
      mySeatRef.current = seat;
      resetMatch(variantRef.current);
      playMatchFound(mutedRef.current);
      setShowLobby(false);
      setShowLaunchModal(false);
      setVsOverlay({
        opponent: {
          name: oppName || (isArRef.current ? 'صديق أونلاين' : 'Online Challenger'),
          rankLabel: isArRef.current ? 'منافس أونلاين' : 'Online Challenger',
          rankColor: '#38BDF8',
          cueName: isArRef.current ? 'عصا تنين اليشم' : 'Jade Dragon Cue',
          variant: 'opponent',
        },
      });
      if (!standalone) setFullscreen(true);
      flashBanner(
        isArRef.current
          ? seat === 1
            ? 'بدأت المباراة! أنت اللاعب 1 (تبدأ بالكسر)'
            : 'بدأت المباراة! أنت اللاعب 2'
          : seat === 1
            ? 'Match started! You are Player 1 (Break shot)'
            : 'Match started! You are Player 2'
      );
    },
    onRemoteEmote: ({emoteId}) => {
      const preset = QUICK_CHAT_PRESETS.find((q) => q.id === emoteId);
      if (preset) {
        const oppSeat: 1 | 2 = mySeatRef.current === 1 ? 2 : 1;
        pushChatBubble(oppSeat, preset);
      }
    },
    onRemoteAim: (angle) => {
      if (
        opponentModeRef.current === 'online' &&
        turnRef.current !== mySeatRef.current &&
        !ballsMovingRef.current
      ) {
        aimAngleRef.current = angle;
      }
    },
    onQuickMatchTimeout: () => {
      setShowLobby(false);
      setShowLaunchModal(false);
      setOpponentMode('ai');
      opponentModeRef.current = 'ai';
      if (variantRef.current === 'trick' || variantRef.current === 'blitz') {
        setVariant('8ball');
        variantRef.current = '8ball';
      }
      if (!standalone) setFullscreen(true);
      resetMatch(variantRef.current);
      setVsOverlay({
        opponent: {
          name: isArRef.current ? 'الذكاء الاصطناعي' : 'Juzoor AI',
          rankLabel: isArRef.current ? 'خصم ذكي' : 'Smart AI',
          rankColor: '#38BDF8',
          cueName: isArRef.current ? 'عصا تنين اليشم' : 'Jade Dragon Cue',
          variant: 'ai',
        },
      });
      flashBanner(
        isArRef.current
          ? 'لم ينضم منافس خلال 15 ثانية — بدأت مباراة ضد الذكاء الاصطناعي'
          : 'No opponent joined in 15s — starting a match against AI',
        3200
      );
    },
  });

  const joinedUrlRoomRef = useRef(false);
  useEffect(() => {
    if (initialJoinRoom && !joinedUrlRoomRef.current && mp.isSupabaseReady) {
      joinedUrlRoomRef.current = true;
      setShowLobby(true);
      mp.joinPrivateRoom(initialJoinRoom);
    }
  }, [initialJoinRoom, mp]);

  // Keep Supabase completely idle (zero open channels/presence) in solo modes (AI, Local 2P, Trick, Blitz)
  useEffect(() => {
    if (!showLobby && (opponentMode !== 'online' || variant === 'trick' || variant === 'blitz')) {
      mp.leaveRoom();
      mp.closeLobby();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showLobby, opponentMode, variant]);

  // Persist current offline match state (Zero-Loss Auto-Save)
  const persistCurrentMatch = useCallback(() => {
    if (opponentModeRef.current === 'online' || winnerRef.current || blitzOverRef.current) return;
    savePoolMatch({
      variant: variantRef.current,
      opponentMode: opponentModeRef.current === 'local2p' ? 'local2p' : 'ai',
      difficulty: difficultyRef.current,
      balls: cloneBalls(ballsRef.current),
      rackBalls: [...rackBallsRef.current],
      turn: turnRef.current,
      groups: groupsRef.current,
      ballInHand: ballInHandRef.current,
      matchClockSec: matchClockSecRef.current,
      lowestNineId: lowestNineRef.current,
      shotNumber: shotNumberRef.current,
      trickStageNum: trickStageNumRef.current,
      trickShotsUsed: trickShotsRef.current,
      blitzTimeLeft: blitzTimeLeftRef.current,
      blitzScore: blitzScoreRef.current,
      blitzCombo: blitzComboRef.current,
      blitzPots: blitzPotsRef.current,
    });
  }, []);

  // Turn Settlement (8-Ball / 9-Ball / Trick-Shot)
  const handleShotSettled = useCallback(() => {
    shotInFlightRef.current = false;
    setIsShootingPhase(false);
    cueSpinStateRef.current = null;

    const shooterSeat = turnRef.current;
    const eventsNow = [...turnPocketedEventsRef.current];
    const pocketedIdsNow = eventsNow.map((e) => e.id);
    const nonCueCount = pocketedIdsNow.filter((id) => id !== 0).length;
    turnPocketedEventsRef.current = [];
    setPocketedList(ballsRef.current.filter((b) => b.pocketed && b.id !== 0).map((b) => b.id));

    // Track real Balls Potted stat in localStorage (strictly outside physics engine)
    if (nonCueCount > 0) {
      const isHumanShooter =
        variantRef.current === 'blitz' ||
        variantRef.current === 'trick' ||
        opponentModeRef.current === 'local2p' ||
        (opponentModeRef.current === 'ai'
          ? turnRef.current === 1
          : turnRef.current === mySeatRef.current);
      if (isHumanShooter) {
        const updatedProf = incrementBallsPotted(profileRef.current, nonCueCount);
        profileRef.current = updatedProf;
        setProfile(updatedProf);
      }
    }

    // Unlock optional Slow-Mo highlight when 2+ balls dropped in one shot
    const comboHighlight = nonCueCount >= 2 && replayBufferRef.current.length > 10;

    if (variantRef.current === 'blitz') {
      const scratched = pocketedIdsNow.includes(0);
      if (scratched) {
        playPoolScratchFoul(mutedRef.current);
        const cue = ballsRef.current.find((b) => b.id === 0);
        if (cue) {
          cue.pocketed = false;
          cue.vx = 0;
          cue.vy = 0;
          const pos = clampCuePlacement(ballsRef.current, HEAD_STRING_X - 45, TABLE_CENTER_Y);
          cue.x = pos.x;
          cue.y = pos.y;
          spawnFloatingText(cue.x, cue.y - 26, '-3s', '#F87171', 1.15);
        }
        setBlitzTimeLeft((t) => Math.max(0, t - 3));
        setBlitzCombo(0);
        blitzComboRef.current = 0;
        setBallInHand(true);
        ballInHandRef.current = true;
        flashBanner(isArRef.current ? 'خطأ! -3 ثوانٍ — ضع البيضاء في أي مكان' : 'Scratch! -3s — Ball in Hand', 2000);
      } else if (nonCueCount > 0) {
        const nextCombo = blitzComboRef.current + 1;
        blitzComboRef.current = nextCombo;
        setBlitzCombo(nextCombo);
        const mult = getBlitzMultiplier(nextCombo);
        const gainedScore = nonCueCount * 100 * mult;
        const gainedTime = nonCueCount * 2;
        const nextScore = blitzScoreRef.current + gainedScore;
        const nextPots = blitzPotsRef.current + nonCueCount;
        blitzScoreRef.current = nextScore;
        blitzPotsRef.current = nextPots;
        setBlitzScore(nextScore);
        setBlitzPots(nextPots);
        setBlitzTimeLeft((t) => Math.min(99, t + gainedTime));

        for (const ev of eventsNow) {
          if (ev.id !== 0) {
            spawnFloatingText(ev.x, ev.y - 20, '+2s', '#34D399', 1.1);
            spawnFloatingText(ev.x, ev.y - 46, mult > 1 ? `+${100 * mult} (x${mult})` : '+100', '#FDE047', mult > 1 ? 1.18 : 0.95);
          }
        }
        if (comboHighlight) setCanReplay(true);
        if (mult >= 2) {
          flashBanner(
            isArRef.current
              ? `🔥 كومبو x${mult}! +${gainedTime} ثوانٍ`
              : `🔥 x${mult} Combo! +${gainedTime}s`,
            1800
          );
        }

        // Auto re-rack (+5s bonus) when table is nearly cleared
        const remainingObj = ballsRef.current.filter((b) => !b.pocketed && b.id !== 0).length;
        if (remainingObj <= 1) {
          ballsRef.current = createBlitzRack();
          setBlitzTimeLeft((t) => Math.min(99, t + 5));
          spawnFloatingText(OUTER_W / 2, TABLE_CENTER_Y - 24, isArRef.current ? 'طاولة جديدة! +5s' : 'RE-RACK! +5s', '#38BDF8', 1.35);
          spawnConfettiBurst();
          playVictoryFanfare(mutedRef.current);
          setPocketedList([]);
          rackBallsRef.current = [];
          setRackBalls([]);
        }
      } else {
        blitzComboRef.current = 0;
        setBlitzCombo(0);
      }
      persistCurrentMatch();
      return;
    }

    if (variantRef.current === 'trick') {
      const td = trickDataRef.current;
      const scratched = pocketedIdsNow.includes(0);
      if (scratched) {
        playPoolScratchFoul(mutedRef.current);
        const cue = ballsRef.current.find((b) => b.id === 0);
        if (cue) {
          cue.pocketed = false;
          cue.vx = 0;
          cue.vy = 0;
          const pos = clampCuePlacement(ballsRef.current, TABLE_LEFT + 140, TABLE_CENTER_Y);
          cue.x = pos.x;
          cue.y = pos.y;
        }
        setBallInHand(true);
        ballInHandRef.current = true;
        flashBanner(isArRef.current ? 'سقطت البيضاء! ضعها في أي مكان' : 'Cue scratch! Place cue ball anywhere');
      }

      const allTargetsCleared = td.targetIds.every((id) =>
        ballsRef.current.some((b) => b.id === id && b.pocketed)
      );
      if (allTargetsCleared) {
        clearSavedPoolMatch();
        const updated = savePoolStageCompletion(td.stage, trickShotsRef.current, td.parShots);
        setPoolProgress(updated);
        const reward = awardMatchResult(profileRef.current, 'trick_clear', nonCueCount >= 2 ? 35 : 0, nonCueCount >= 2 ? 25 : 0);
        let nextProf = reward.profile;
        let earnedBox: VictoryBox | undefined;
        if (td.stage % 5 === 0) {
          const boxRes = addVictoryBox(
            nextProf,
            td.stage >= 50 ? 'gold' : 'silver',
            `تحدي المرحلة #${td.stage}`,
            `Stage #${td.stage} Clear`
          );
          nextProf = boxRes.profile;
          earnedBox = boxRes.box;
        }
        setProfile(nextProf);
        profileRef.current = nextProf;
        setLastReward({coins: reward.coinsEarned, xp: reward.xpEarned, box: earnedBox});
        setTrickResult('win');
        setCanReplay(replayBufferRef.current.length > 8);
        spawnConfettiBurst();
        playVictoryFanfare(mutedRef.current);
        triggerHaptic([22, 35, 30]);
        triggerGameMonetizeBanner();
      } else if (trickShotsRef.current >= td.parShots + 3) {
        clearSavedPoolMatch();
        setTrickResult('fail');
        playDefeatTone(mutedRef.current);
        triggerGameMonetizeBanner();
      } else {
        if (comboHighlight) {
          setCanReplay(true);
          flashBanner(isArRef.current ? `🔥 ضربة مزدوجة! (${nonCueCount} كرات)` : `🔥 Multi-pot combo! (${nonCueCount} balls)`);
        }
        persistCurrentMatch();
      }
      setTurnTimeLeft(TURN_LIMIT_SEC);
      lastTickIntRef.current = TURN_LIMIT_SEC;
      return;
    }

    // Standard 8-Ball vs 9-Ball rules evaluation
    let nextTurnVal: 1 | 2;
    let nextGroupsVal = groupsRef.current;
    let nextBallInHand = false;
    let nextWinner: 1 | 2 | null = null;
    let foul = false;
    let foulReasonAr: string | undefined;
    let foulReasonEn: string | undefined;
    let keepTurn = false;

    if (variantRef.current === '9ball') {
      const res = evaluateNineBallTurn(
        turnRef.current,
        lowestBeforeShotRef.current,
        firstHitRef.current,
        pocketedIdsNow
      );
      nextTurnVal = res.nextTurn;
      nextBallInHand = res.ballInHand;
      nextWinner = res.winner;
      foul = res.foul;
      foulReasonAr = res.foulReasonAr;
      foulReasonEn = res.foulReasonEn;
      keepTurn = res.keepTurn;

      // Respot 9-ball on foul
      if (res.respotNine) {
        const nine = ballsRef.current.find((b) => b.id === 9);
        if (nine) {
          nine.pocketed = false;
          nine.vx = 0;
          nine.vy = 0;
          const spot = clampCuePlacement(ballsRef.current, FOOT_SPOT_X, TABLE_CENTER_Y);
          nine.x = spot.x;
          nine.y = spot.y;
          const afterRespot = ballsRef.current.filter((b) => b.pocketed && b.id !== 0).map((b) => b.id);
          setPocketedList(afterRespot);
          rackBallsRef.current = rackBallsRef.current.filter((id) => afterRespot.includes(id));
          setRackBalls([...rackBallsRef.current]);
        }
      }
    } else {
      const res = evaluatePoolTurn(
        ballsRef.current,
        turnRef.current,
        groupsRef.current,
        firstHitRef.current,
        eventsNow,
        calledPocketRef.current
      );
      nextTurnVal = res.nextTurn;
      nextGroupsVal = res.assignedGroups;
      nextBallInHand = res.ballInHand;
      nextWinner = res.winner;
      foul = res.foul;
      foulReasonAr = res.foulReasonAr;
      foulReasonEn = res.foulReasonEn;
      keepTurn = res.keepTurn;
    }

    // Respawn cue ball on scratch
    const cue = ballsRef.current.find((b) => b.id === 0);
    if (cue && cue.pocketed) {
      cue.pocketed = false;
      cue.vx = 0;
      cue.vy = 0;
      const spot = clampCuePlacement(ballsRef.current, HEAD_STRING_X - 45, TABLE_CENTER_Y);
      cue.x = spot.x;
      cue.y = spot.y;
    }

    const groupsJustAssigned =
      variantRef.current === '8ball' &&
      !nextWinner &&
      groupsRef.current[1] === null &&
      nextGroupsVal[1] !== null;

    setGroups(nextGroupsVal);
    groupsRef.current = nextGroupsVal;

    if (groupsJustAssigned) {
      const targetSeat: 1 | 2 =
        opponentModeRef.current === 'online'
          ? mySeatRef.current
          : opponentModeRef.current === 'local2p'
            ? turnRef.current
            : 1;
      const assignedGroup = nextGroupsVal[targetSeat];
      if (assignedGroup) {
        if (royalBannerTimerRef.current) window.clearTimeout(royalBannerTimerRef.current);
        setRoyalGroupBanner({group: assignedGroup, playerNum: targetSeat});
        royalBannerTimerRef.current = window.setTimeout(() => {
          setRoyalGroupBanner(null);
        }, 2000);
      }
    }

    // Track shot accuracy for the local human player
    const isLocalHumanShot =
      opponentModeRef.current === 'local2p' ||
      (opponentModeRef.current === 'ai'
        ? shooterSeat === 1
        : shooterSeat === mySeatRef.current);
    if (isLocalHumanShot) {
      const legalSuccess = !foul && (nonCueCount > 0 || firstHitRef.current !== null);
      const updatedAcc = recordShotStats(profileRef.current, legalSuccess);
      profileRef.current = updatedAcc;
      setProfile(updatedAcc);
    }

    setBallInHand(nextBallInHand);
    ballInHandRef.current = nextBallInHand;
    setTurn(nextTurnVal);
    turnRef.current = nextTurnVal;
    setCalledPocketIndex(null);
    calledPocketRef.current = null;
    setTurnTimeLeft(TURN_LIMIT_SEC);
    lastTickIntRef.current = TURN_LIMIT_SEC;

    if (variantRef.current === '9ball') {
      const low = getLowestBallId(ballsRef.current);
      setLowestNineId(low);
      lowestNineRef.current = low;
    }

    if (nextWinner) {
      clearSavedPoolMatch();
      trackGameOver('pool');
      triggerGameMonetizeBanner();
      setWinner(nextWinner);
      winnerRef.current = nextWinner;
      const didIWin =
        opponentModeRef.current === 'online'
          ? nextWinner === mySeatRef.current
          : opponentModeRef.current === 'local2p'
            ? true
            : nextWinner === 1;
      const arena = getArenaById(selectedArenaRef.current);
      const isStakedMode = opponentModeRef.current === 'ai' || opponentModeRef.current === 'online';
      const bonusCombo = nonCueCount >= 2 ? 40 : 0;
      let nextProf = profileRef.current;
      let coinsEarned = 0;
      let xpEarned = 0;
      let earnedBox: VictoryBox | undefined;

      let trophyBannerMsg: string | null = null;

      if (isStakedMode && didIWin) {
        const res = awardMatchResult(nextProf, 'win', bonusCombo, nonCueCount >= 2 ? 25 : 0);
        const prevArenaWins = {...(res.profile.arenaWins || {})};
        const newWinsInArena = (prevArenaWins[arena.id] ?? 0) + 1;
        prevArenaWins[arena.id] = newWinsInArena;
        const prevTrophies = [...(res.profile.earnedTrophies || [])];
        const newlyEarnedTrophy =
          newWinsInArena >= arena.requiredWins && !prevTrophies.includes(arena.id);
        const matchWinBonus = Math.min(250, Math.round(arena.prizePot * 0.05));
        const trophyGrandPrize = newlyEarnedTrophy ? arena.prizePot : 0;
        if (newlyEarnedTrophy) {
          prevTrophies.push(arena.id);
          const nextArenaIdx = POOL_ARENAS.findIndex((a) => a.id === arena.id) + 1;
          const nextArena = POOL_ARENAS[nextArenaIdx];
          trophyBannerMsg = isArRef.current
            ? `🏆 مبروك! حصدت كأس ${arena.nameAr} (+${trophyGrandPrize.toLocaleString()})${nextArena ? ` · فُتحت ${nextArena.nameAr}!` : '!'}`
            : `🏆 Trophy Won: ${arena.nameEn} (+${trophyGrandPrize.toLocaleString()})${nextArena ? ` · Unlocked ${nextArena.nameEn}!` : '!'}`;
        }
        nextProf = savePoolProfile({
          ...res.profile,
          coins: res.profile.coins + matchWinBonus + trophyGrandPrize,
          arenaWins: prevArenaWins,
          earnedTrophies: prevTrophies,
        });
        coinsEarned = res.coinsEarned + matchWinBonus + trophyGrandPrize;
        xpEarned = res.xpEarned;
        const boxRes = addVictoryBox(nextProf, arena.boxTier, arena.nameAr, arena.nameEn);
        nextProf = boxRes.profile;
        earnedBox = boxRes.box;
      } else {
        const reward = awardMatchResult(
          nextProf,
          didIWin ? 'win' : 'loss',
          bonusCombo,
          nonCueCount >= 2 ? 25 : 0
        );
        nextProf = reward.profile;
        coinsEarned = didIWin ? Math.max(100, reward.coinsEarned) : reward.coinsEarned;
        xpEarned = reward.xpEarned;
      }

      setProfile(nextProf);
      profileRef.current = nextProf;
      setLastReward({coins: coinsEarned, xp: xpEarned, box: earnedBox});
      setCanReplay(replayBufferRef.current.length > 8);
      if (didIWin) {
        spawnConfettiBurst();
        playVictoryFanfare(mutedRef.current);
        triggerHaptic([22, 35, 30]);
        flashBanner(
          trophyBannerMsg
            ? trophyBannerMsg
            : opponentModeRef.current === 'local2p'
              ? isArRef.current
                ? `👑 فاز اللاعب ${nextWinner}!`
                : `👑 Player ${nextWinner} Wins!`
              : isArRef.current
                ? `👑 فوز ملكي! +${coinsEarned} عملة`
                : `👑 Royal Victory! +${coinsEarned} Coins`,
          trophyBannerMsg ? 5000 : 3800
        );
      } else {
        playDefeatTone(mutedRef.current);
        if (opponentModeRef.current === 'ai') {
          const preset = QUICK_CHAT_PRESETS.find((q) => q.id === 'gg') ?? QUICK_CHAT_PRESETS[0];
          pushChatBubble(2, preset);
        }
      }
      if (foulReasonEn) {
        flashBanner(isArRef.current ? foulReasonAr! : foulReasonEn, 4000);
      }
    } else if (foul) {
      playPoolScratchFoul(mutedRef.current);
      flashBanner(isArRef.current ? foulReasonAr! : foulReasonEn!, 3000);
    } else if (comboHighlight) {
      setCanReplay(true);
      flashBanner(
        isArRef.current
          ? `🔥 ضربة مزدوجة! (${nonCueCount} كرات)`
          : `🔥 Multi-Pot Combo! (${nonCueCount} balls)`,
        2800
      );
      if (opponentModeRef.current === 'ai' && turnRef.current === 1 && Math.random() < 0.65) {
        const wow = QUICK_CHAT_PRESETS.find((q) => q.id === 'wow') ?? QUICK_CHAT_PRESETS[0];
        pushChatBubble(2, wow);
      }
    } else if (keepTurn) {
      const startPos = cueStartPosRef.current;
      const firstHitBall = firstHitRef.current
        ? ballsRef.current.find((b) => b.id === firstHitRef.current)
        : null;
      const shotDist =
        startPos && firstHitBall
          ? Math.hypot(firstHitBall.x - startPos.x, firstHitBall.y - startPos.y)
          : 0;
      const isSniper = nextTurnVal === 1 && shotDist >= 300;
      const isLocal2p = opponentModeRef.current === 'local2p';
      if (opponentModeRef.current === 'ai' && nextTurnVal === 2 && Math.random() < 0.35) {
        const easy = QUICK_CHAT_PRESETS.find((q) => q.id === 'fire') ?? QUICK_CHAT_PRESETS[0];
        pushChatBubble(2, easy);
      }
      flashBanner(
        isSniper
          ? isArRef.current
            ? '🎯 قناص محترف!'
            : '🎯 Pro Sniper Shot!'
          : isLocal2p
            ? isArRef.current
              ? `ضربة رائعة! يستمر دور اللاعب ${nextTurnVal}`
              : `Nice pot! Player ${nextTurnVal} keeps shooting`
            : isArRef.current
              ? nextTurnVal === 1
                ? 'ضربة رائعة! دورك مستمر'
                : 'كرة ممتازة للخصم — يستمر دوره'
              : nextTurnVal === 1
                ? 'Great shot! Keep shooting'
                : 'Nice pot — opponent continues',
        2200
      );
    }

    if (!nextWinner) {
      persistCurrentMatch();
    }

    // Online Host broadcasts authoritative state snapshot
    if (opponentModeRef.current === 'online' && mySeatRef.current === 1) {
      void mp.sendMove('sync', {
        kind: 'sync',
        variant: variantRef.current,
        balls: cloneBalls(ballsRef.current),
        turn: nextTurnVal,
        groups: nextGroupsVal,
        ballInHand: nextBallInHand,
        winner: nextWinner,
      } satisfies PoolSyncPayload);
    }
  }, [flashBanner, mp, persistCurrentMatch, spawnConfettiBurst, pushChatBubble, spawnFloatingText]);

  useEffect(() => {
    handleShotSettledRef.current = handleShotSettled;
  }, [handleShotSettled]);

  // 30-Second Competitive Turn Timer, Blitz 60s Survival Clock & Live Match Clock
  const anyModalOpen =
    showLaunchModal ||
    showArmory ||
    showProfileModal ||
    vsOverlay !== null ||
    showHowToPlay ||
    showLobby ||
    showStagePicker ||
    openingBox !== null;
  useEffect(() => {
    if (anyModalOpen || winner || trickResult || blitzOver) return;
    const id = window.setInterval(() => {
      if (variantRef.current === 'blitz') {
        if (isReplayingRef.current || blitzOverRef.current) return;
        setBlitzTimeLeft((prev) => {
          const next = Math.max(0, prev - 1);
          if (next <= 5 && next > 0) {
            playPoolTimerTick(mutedRef.current, next <= 2);
          }
          if (next === 0 && !blitzOverRef.current) {
            clearSavedPoolMatch();
            blitzOverRef.current = true;
            setBlitzOver(true);
            triggerGameMonetizeBanner();
            ballsMovingRef.current = false;
            shotInFlightRef.current = false;
            setIsShootingPhase(false);
            const finalScore = blitzScoreRef.current;
            const finalPots = blitzPotsRef.current;
            const maxMult = getBlitzMultiplier(blitzComboRef.current);
            const updatedBest = saveBlitzBest(finalScore, finalPots, maxMult);
            setBlitzBest(updatedBest);
            trackGameOver('pool');

            const coinBonus = Math.min(240, Math.floor(finalScore / 12));
            const xpBonus = Math.min(180, Math.floor(finalScore / 10));
            let nextProf = {
              ...profileRef.current,
              coins: profileRef.current.coins + coinBonus,
              xp: profileRef.current.xp + xpBonus,
            };
            let earnedBox: VictoryBox | undefined;
            if (finalScore >= 600) {
              const boxRes = addVictoryBox(
                nextProf,
                finalScore >= 1600 ? 'silver' : 'bronze',
                'تحدي بليتز 60 ثانية',
                'Blitz 60s Survival'
              );
              nextProf = boxRes.profile;
              earnedBox = boxRes.box;
            } else {
              nextProf = savePoolProfile(nextProf);
            }
            setProfile(nextProf);
            profileRef.current = nextProf;
            setLastReward({coins: coinBonus, xp: xpBonus, box: earnedBox});
            if (finalScore >= 600) {
              spawnConfettiBurst();
              playVictoryFanfare(mutedRef.current);
            } else {
              playDefeatTone(mutedRef.current);
            }
          }
          return next;
        });
        return;
      }

      setMatchClockSec((s) => s + 1);
      if (ballsMovingRef.current || isReplayingRef.current || variantRef.current === 'trick') return;

      setTurnTimeLeft((prev) => {
        const next = Math.max(0, prev - 1);
        const ceil = Math.ceil(next);
        if (ceil <= 5 && ceil > 0 && ceil !== lastTickIntRef.current) {
          lastTickIntRef.current = ceil;
          playPoolTimerTick(mutedRef.current, ceil <= 2);
        }
        if (next === 0) {
          lastTickIntRef.current = TURN_LIMIT_SEC;
          const opp: 1 | 2 = turnRef.current === 1 ? 2 : 1;
          playPoolScratchFoul(mutedRef.current);
          setTurn(opp);
          turnRef.current = opp;
          setBallInHand(true);
          ballInHandRef.current = true;
          setCalledPocketIndex(null);
          calledPocketRef.current = null;
          flashBanner(
            isArRef.current
              ? '⏰ انتهى الوقت! الكرة باليد للخصم'
              : '⏰ Time expired! Opponent gets Ball-in-Hand',
            3000
          );
          if (opponentModeRef.current === 'online' && mySeatRef.current === 1) {
            void mp.sendMove('sync', {
              kind: 'sync',
              variant: variantRef.current,
              balls: cloneBalls(ballsRef.current),
              turn: opp,
              groups: groupsRef.current,
              ballInHand: true,
              winner: null,
            } satisfies PoolSyncPayload);
          }
          return TURN_LIMIT_SEC;
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [anyModalOpen, winner, trickResult, blitzOver, flashBanner, mp, spawnConfettiBurst]);

  // Smart AI Turn Scheduler with Realistic Live Cue Aiming & Pullback Animation (8-Ball & 9-Ball)
  useEffect(() => {
    if (
      variant === 'trick' ||
      variant === 'blitz' ||
      opponentMode !== 'ai' ||
      turn !== 2 ||
      winner ||
      isShootingPhase ||
      anyModalOpen ||
      isReplaying
    ) {
      aiAimAnimRef.current.active = false;
      return;
    }
    aiTimerRef.current = window.setTimeout(() => {
      if (ballInHandRef.current) {
        const cue = ballsRef.current.find((b) => b.id === 0);
        if (cue) {
          cue.pocketed = false;
          const safeSpot = clampCuePlacement(ballsRef.current, TABLE_LEFT + 170, TABLE_CENTER_Y);
          cue.x = safeSpot.x;
          cue.y = safeSpot.y;
          setBallInHand(false);
          ballInHandRef.current = false;
        }
      }
      const aiShot = computeAiPoolShot(
        ballsRef.current,
        groupsRef.current[2],
        difficulty,
        variantRef.current
      );
      if (aiShot.calledPocketIndex !== null) {
        setCalledPocketIndex(aiShot.calledPocketIndex);
        calledPocketRef.current = aiShot.calledPocketIndex;
      }
      // Start smooth 1.15s visual cue sweep + pullback animation before AI strikes
      aiAimAnimRef.current = {
        active: true,
        startAngle: aimAngleRef.current,
        targetAngle: aiShot.angle,
        currentAngle: aimAngleRef.current,
        targetPower: aiShot.power,
        currentPower: 0.08,
        elapsed: 0,
        duration: 1.15,
        spin: aiShot.spin,
        calledPocketIndex: aiShot.calledPocketIndex,
      };
    }, 260);
    return () => {
      if (aiTimerRef.current) window.clearTimeout(aiTimerRef.current);
      aiAimAnimRef.current.active = false;
    };
  }, [variant, opponentMode, turn, winner, isShootingPhase, difficulty, anyModalOpen, isReplaying]);

  // Main 60fps Canvas Render & Physics Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const loop = (ts: number) => {
      if (!lastTsRef.current) lastTsRef.current = ts;
      const dt = Math.min(0.032, (ts - lastTsRef.current) / 1000);
      lastTsRef.current = ts;
      elapsedRef.current += dt;

      const portrait = isPortraitRef.current;
      const targetW = (portrait ? OUTER_H : OUTER_W) * dpr;
      const targetH = (portrait ? OUTER_W : OUTER_H) * dpr;
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      // Decay micro-screen shake
      let sx = 0;
      let sy = 0;
      if (shakeRef.current.time > 0) {
        shakeRef.current.time = Math.max(0, shakeRef.current.time - dt);
        const m = shakeRef.current.mag * (shakeRef.current.time / 0.24);
        sx = (Math.random() * 2 - 1) * m;
        sy = (Math.random() * 2 - 1) * m;
      }

      // Update Particles
      const pts = particlesRef.current;
      for (let i = pts.length - 1; i >= 0; i--) {
        const pt = pts[i];
        pt.life -= dt;
        if (pt.life <= 0) {
          pts.splice(i, 1);
          continue;
        }
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        if (pt.kind === 'confetti') {
          pt.vy += 310 * dt;
          pt.vx *= 0.99;
          pt.rot = (pt.rot ?? 0) + (pt.vRot ?? 0) * dt;
        } else if (pt.kind === 'dust') {
          pt.vx *= 0.92;
          pt.vy *= 0.92;
        }
      }

      // Update Floating Texts (+2s, x3, BOOM!)
      const fts = floatingTextsRef.current;
      for (let i = fts.length - 1; i >= 0; i--) {
        fts[i].life -= dt;
        if (fts[i].life <= 0) {
          fts.splice(i, 1);
          continue;
        }
        fts[i].y += fts[i].vy * dt;
        fts[i].vy *= 0.96;
      }

      // Decay elastic cushion compression pulses
      const pulses = railPulsesRef.current;
      for (let i = pulses.length - 1; i >= 0; i--) {
        pulses[i].life -= dt;
        if (pulses[i].life <= 0) pulses.splice(i, 1);
      }

      // Replay Mode vs Live Physics Mode
      const activeTrick = variantRef.current === 'trick' ? trickDataRef.current : null;
      const tableShape = activeTrick?.tableShape ?? 'rect';
      const laserWalls = activeTrick?.laserWalls ?? [];
      const bombBallIds = activeTrick?.bombBallIds ?? [];

      let renderBalls = ballsRef.current;
      if (isReplayingRef.current && replayBufferRef.current.length > 0) {
        replayIndexRef.current += REPLAY_SPEED * (dt * 60);
        const idx = Math.floor(replayIndexRef.current);
        if (idx >= replayBufferRef.current.length) {
          isReplayingRef.current = false;
          setIsReplaying(false);
          replayIndexRef.current = 0;
        } else {
          renderBalls = replayBufferRef.current[idx].balls;
        }
      } else {
        // Step ball pocket drop animation
        for (const b of ballsRef.current) {
          if (b.pocketed && (b.pocketAnim ?? 0) < 1) {
            b.pocketAnim = Math.min(1, (b.pocketAnim ?? 0) + dt * 4.5);
          }
        }

        // Step active physics
        if (ballsMovingRef.current) {
          const events = stepPoolPhysics(
            ballsRef.current,
            dt,
            firstHitRef.current,
            cueSpinStateRef.current,
            {
              tableShape,
              laserWalls,
              bombBallIds,
              detonatedBombIds: detonatedBombIdsRef.current,
            }
          );
          firstHitRef.current = events.firstHitBallId;

          // Record high-velocity ball motion trails
          for (const b of ballsRef.current) {
            if (b.pocketed) {
              ballTrailsRef.current.delete(b.id);
              continue;
            }
            const spd = Math.hypot(b.vx, b.vy);
            let trail = ballTrailsRef.current.get(b.id);
            if (spd > 210) {
              if (!trail) {
                trail = [];
                ballTrailsRef.current.set(b.id, trail);
              }
              trail.push({x: b.x, y: b.y, speed: spd});
              if (trail.length > 10) trail.shift();
            } else if (trail && trail.length > 0) {
              trail.shift();
              if (trail.length === 0) ballTrailsRef.current.delete(b.id);
            }
          }

          const now = performance.now();
          if (events.laserBounces.length > 0 && now - lastSoundRef.current > 30) {
            playPoolBallClack(mutedRef.current, Math.min(1, Math.max(...events.laserBounces)));
            lastSoundRef.current = now;
          } else if (events.ballClacks.length > 0 && now - lastSoundRef.current > 24) {
            const maxImpact = Math.max(...events.ballClacks);
            playPoolBallClack(mutedRef.current, maxImpact);
            lastSoundRef.current = now;
            if (maxImpact >= 0.8) {
              shakeRef.current = {mag: Math.max(shakeRef.current.mag, maxImpact * 3.8), time: 0.16};
            }
          } else if (events.railBounces.length > 0 && now - lastSoundRef.current > 40) {
            playPoolRailBounce(mutedRef.current, Math.max(...events.railBounces));
            lastSoundRef.current = now;
          }

          // Explosive plasma bomb ball detonations
          for (const exp of events.explosions) {
            playShipExplosion(mutedRef.current);
            shakeRef.current = {mag: Math.max(shakeRef.current.mag, 9.5), time: 0.34};
            spawnFloatingText(exp.x, exp.y - 26, 'BOOM!', '#FB923C', 1.38);
            for (let i = 0; i < 28; i++) {
              const a = (i / 28) * Math.PI * 2 + Math.random() * 0.25;
              const spd = 95 + Math.random() * 240;
              particlesRef.current.push({
                x: exp.x,
                y: exp.y,
                vx: Math.cos(a) * spd,
                vy: Math.sin(a) * spd,
                size: 3 + Math.random() * 3.5,
                life: 0.45 + Math.random() * 0.32,
                maxLife: 0.77,
                color: i % 3 === 0 ? '#FEF08A' : i % 3 === 1 ? '#F97316' : '#EF4444',
                kind: 'dust',
              });
            }
            particlesRef.current.push({
              x: exp.x,
              y: exp.y,
              vx: 0,
              vy: 0,
              size: 40,
              life: 0.5,
              maxLife: 0.5,
              color: '#F97316',
              kind: 'ring',
            });
          }

          for (const imp of events.impacts) {
            spawnImpactSparks(imp.x, imp.y, imp.strength);
            // Spawn elastic cushion bounce ripple when striking any rail
            if (Math.abs(imp.x - TABLE_LEFT) < 3) {
              railPulsesRef.current.push({side: 'left', pos: imp.y, life: 0.24, maxLife: 0.24});
            } else if (Math.abs(imp.x - TABLE_RIGHT) < 3) {
              railPulsesRef.current.push({side: 'right', pos: imp.y, life: 0.24, maxLife: 0.24});
            } else if (Math.abs(imp.y - TABLE_TOP) < 3) {
              railPulsesRef.current.push({side: 'top', pos: imp.x, life: 0.24, maxLife: 0.24});
            } else if (Math.abs(imp.y - TABLE_BOTTOM) < 3) {
              railPulsesRef.current.push({side: 'bottom', pos: imp.x, life: 0.24, maxLife: 0.24});
            }
          }

          if (events.pocketedEvents.length > 0) {
            playPoolPocketDrop(mutedRef.current);
            triggerHaptic(14);
            const newlyRackAdded: number[] = [];
            for (const ev of events.pocketedEvents) {
              turnPocketedEventsRef.current.push(ev);
              spawnPocketRing(ev.x, ev.y, ev.id);
              if (ev.id !== 0 && !rackBallsRef.current.includes(ev.id)) {
                newlyRackAdded.push(ev.id);
              }
            }
            if (newlyRackAdded.length > 0) {
              const nextRack = [...rackBallsRef.current, ...newlyRackAdded];
              rackBallsRef.current = nextRack;
              setRackBalls(nextRack);
              newlyRackAdded.forEach((_, idx) => {
                const stackCount = nextRack.length;
                window.setTimeout(
                  () => playPoolCrystalRackClink(mutedRef.current, stackCount),
                  375 + idx * 75
                );
              });
            }
          }

          // Record lightweight snapshot for Slow-Mo Replay buffer
          if (
            replayBufferRef.current.length < MAX_REPLAY_FRAMES &&
            now - lastFrameRecordTsRef.current >= 16
          ) {
            replayBufferRef.current.push({balls: cloneBalls(ballsRef.current)});
            lastFrameRecordTsRef.current = now;
          }

          if (!areBallsMoving(ballsRef.current)) {
            ballsMovingRef.current = false;
            isShootingEightBallRef.current = false;
            ballTrailsRef.current.clear();
            if (shotInFlightRef.current) {
              handleShotSettledRef.current();
            }
          }
        }
      }

      // Advance Realistic AI Cue Aiming & Pullback Animation
      const aiAnim = aiAimAnimRef.current;
      if (aiAnim.active && !ballsMovingRef.current && !isReplayingRef.current) {
        aiAnim.elapsed += dt;
        const aimRatio = Math.min(1, aiAnim.elapsed / (aiAnim.duration * 0.72));
        const easedAim = 1 - Math.pow(1 - aimRatio, 3);
        const angleDiff = Math.atan2(
          Math.sin(aiAnim.targetAngle - aiAnim.startAngle),
          Math.cos(aiAnim.targetAngle - aiAnim.startAngle)
        );
        aiAnim.currentAngle = aiAnim.startAngle + angleDiff * easedAim;
        aimAngleRef.current = aiAnim.currentAngle;

        if (aiAnim.elapsed > aiAnim.duration * 0.62) {
          const pullRatio = Math.min(1, (aiAnim.elapsed - aiAnim.duration * 0.62) / (aiAnim.duration * 0.34));
          const easedPull = pullRatio * pullRatio * (3 - 2 * pullRatio);
          aiAnim.currentPower = 0.08 + (aiAnim.targetPower - 0.08) * easedPull;
        } else {
          aiAnim.currentPower = 0.08;
        }

        if (aiAnim.elapsed >= aiAnim.duration) {
          aiAnim.active = false;
          aimAngleRef.current = aiAnim.targetAngle;
          launchShotRef.current(aiAnim.targetAngle, aiAnim.targetPower, aiAnim.spin);
        }
      }

      const activeTheme = FELT_THEMES[profileRef.current.equippedTheme];
      const activeCue = CUE_SKINS[profileRef.current.equippedCue];
      const isHumanTurnNow =
        variantRef.current === 'trick' ||
        variantRef.current === 'blitz' ||
        opponentModeRef.current === 'local2p' ||
        (opponentModeRef.current === 'ai'
          ? turnRef.current === 1
          : turnRef.current === mySeatRef.current);

      const mustCallNow =
        isHumanTurnNow &&
        !ballsMovingRef.current &&
        !winnerRef.current &&
        variantRef.current === '8ball' &&
        isPlayerOnEight(turnRef.current, renderBalls, groupsRef.current);

      const aimLengthScale =
        (activeCue.aimScaleBonus ?? 0.72) * (1 + ((profileRef.current.cueStats?.aim ?? 1) - 1) * 0.06);

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.save();
      if (portrait) {
        ctx.translate(OUTER_H + sx, sy);
        ctx.rotate(Math.PI / 2);
      } else {
        ctx.translate(sx, sy);
      }

      renderPoolFrame(ctx, {
        balls: renderBalls,
        theme: activeTheme,
        cueSkin: activeCue,
        variant: variantRef.current,
        tableShape,
        laserWalls,
        bombBallIds,
        detonatedBombIds: detonatedBombIdsRef.current,
        aimAngle: aimAngleRef.current,
        power01: powerRef.current,
        aimLengthScale,
        spin: spinRef.current,
        ballInHand: ballInHandRef.current,
        isHumanTurn: isHumanTurnNow,
        ballsMoving: ballsMovingRef.current,
        hasWinner: Boolean(winnerRef.current) || blitzOverRef.current,
        trickTargetIds: trickDataRef.current.targetIds,
        lowestNineBallId: lowestNineRef.current,
        mustCallPocket: mustCallNow,
        calledPocketIndex: calledPocketRef.current,
        particles: particlesRef.current,
        floatingTexts: floatingTextsRef.current,
        ballTrails: ballTrailsRef.current,
        railPulses: railPulsesRef.current,
        elapsedSec: elapsedRef.current,
        isReplay: isReplayingRef.current,
        portraitRotated: portrait,
        showAiCue: aiAnim.active && !ballsMovingRef.current,
        aiCueAngle: aiAnim.currentAngle,
        aiCuePower: aiAnim.currentPower,
      });
      ctx.restore();

      // Dynamic 3D Pro View + Cinematic 8-Ball Action Zoom CSS transform (GPU accelerated, zero React re-renders)
      const isEightZoom = false;

      if (viewModeRef.current === '3d' || isEightZoom || camRef.current.zoom > 1.003) {
        const cueBall = renderBalls.find((b) => b.id === 0 && !b.pocketed);
        const isAimingCam = !ballsMovingRef.current && !isReplayingRef.current && Boolean(cueBall) && isHumanTurnNow;
        let tRotX = viewModeRef.current === '3d' ? (portrait ? 10 : 16) : 0;
        let tZoom = viewModeRef.current === '3d' ? 0.99 : 1;
        let tPanX = 0;
        let tPanY = 0;

        if (viewModeRef.current === '3d' && isAimingCam && cueBall) {
          tRotX = portrait ? 14 : 22;
          tZoom = portrait ? 1.04 : 1.09;
          const rawPx = portrait
            ? (cueBall.y - OUTER_H / 2) * 0.1
            : (OUTER_W / 2 - cueBall.x) * 0.14;
          const rawPy = portrait
            ? (OUTER_W / 2 - cueBall.x) * 0.1
            : (OUTER_H / 2 - cueBall.y) * 0.1;
          tPanX = Math.max(-52, Math.min(52, rawPx));
          tPanY = Math.max(-28, Math.min(28, rawPy));
        }

        const c = camRef.current;
        const alpha = Math.min(1, dt * (isEightZoom ? 4.5 : 5.2));
        c.rotX += (tRotX - c.rotX) * alpha;
        c.zoom += (tZoom - c.zoom) * alpha;
        c.panX += (tPanX - c.panX) * alpha;
        c.panY += (tPanY - c.panY) * alpha;

        if (viewModeRef.current === '3d' || Math.abs(c.zoom - 1) > 0.002 || Math.abs(c.rotX) > 0.1) {
          canvas.style.transform = `perspective(${PRO_3D_PERSPECTIVE}px) rotateX(${c.rotX.toFixed(2)}deg) scale(${c.zoom.toFixed(3)}) translate3d(${c.panX.toFixed(1)}px, ${c.panY.toFixed(1)}px, 0)`;
        } else if (canvas.style.transform !== 'none') {
          c.rotX = 0;
          c.zoom = 1;
          c.panX = 0;
          c.panY = 0;
          canvas.style.transform = 'none';
        }
      } else {
        camRef.current.rotX = 0;
        camRef.current.zoom = 1;
        camRef.current.panX = 0;
        camRef.current.panY = 0;
        if (canvas.style.transform !== 'none') {
          canvas.style.transform = 'none';
        }
      }

      rafRef.current = window.requestAnimationFrame(loop);
    };

    const onVisibilityChange = () => {
      if (document.hidden) lastTsRef.current = 0;
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    rafRef.current = window.requestAnimationFrame(loop);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [isPlayerOnEight, spawnImpactSparks, spawnPocketRing, spawnFloatingText, loopEpoch]);

  // Ensure all timers and animation frames are cleaned up on unmount
  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      if (aiTimerRef.current !== null) {
        window.clearTimeout(aiTimerRef.current);
        aiTimerRef.current = null;
      }
      if (bannerTimerRef.current !== null) {
        window.clearTimeout(bannerTimerRef.current);
        bannerTimerRef.current = null;
      }
      if (royalBannerTimerRef.current !== null) {
        window.clearTimeout(royalBannerTimerRef.current);
        royalBannerTimerRef.current = null;
      }
    };
  }, []);

  // Helper: map client pointer coordinates to logical (1000x560) table coordinates (with exact 3D inverse un-projection)
  const getLogicalCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const boxEl = canvasBoxRef.current ?? canvasRef.current;
    if (!boxEl) return null;
    const rect = boxEl.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;

    let ux = e.clientX - rect.left;
    let uy = e.clientY - rect.top;

    if (viewModeRef.current === '3d') {
      const c = camRef.current;
      const sx = e.clientX - (rect.left + rect.width / 2);
      const sy = e.clientY - (rect.top + rect.height / 2);
      const rad = (c.rotX * Math.PI) / 180;
      const cosA = Math.cos(rad);
      const sinA = Math.sin(rad);
      const denom = PRO_3D_PERSPECTIVE * cosA + sy * sinA;
      const y1 = denom > 10 ? (sy * PRO_3D_PERSPECTIVE) / denom : sy;
      const z2 = y1 * sinA;
      const w = PRO_3D_PERSPECTIVE / Math.max(10, PRO_3D_PERSPECTIVE - z2);
      const x1 = sx / w;
      ux = x1 / Math.max(0.2, c.zoom) - c.panX + rect.width / 2;
      uy = y1 / Math.max(0.2, c.zoom) - c.panY + rect.height / 2;
    }

    if (isPortraitRef.current) {
      // Canvas is 560x1000 rotated +90° CW: screenX = OUTER_H - logicalY, screenY = logicalX
      const sx = (ux / rect.width) * OUTER_H;
      const sy = (uy / rect.height) * OUTER_W;
      return {
        x: sy,
        y: OUTER_H - sx,
      };
    }
    return {
      x: (ux / rect.width) * OUTER_W,
      y: (uy / rect.height) * OUTER_H,
    };
  };

  const canHumanInteract = useMemo(() => {
    if (winner || trickResult || blitzOver || isShootingPhase || isReplaying || anyModalOpen) return false;
    if (variant === 'trick' || variant === 'blitz' || opponentMode === 'local2p') return true;
    if (opponentMode === 'ai') return turn === 1;
    return turn === myOnlineSeat;
  }, [winner, trickResult, blitzOver, isShootingPhase, isReplaying, anyModalOpen, variant, opponentMode, turn, myOnlineSeat]);

  const mustCallPocket = useMemo(() => {
    if (variant !== '8ball' || !canHumanInteract) return false;
    const mySeat = opponentMode === 'online' ? myOnlineSeat : opponentMode === 'local2p' ? turn : 1;
    return isPlayerOnEight(mySeat, ballsRef.current, groups);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [variant, canHumanInteract, opponentMode, myOnlineSeat, turn, groups, pocketedList, isPlayerOnEight]);

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!canHumanInteract) return;
    const pt = getLogicalCoords(e);
    if (!pt) return;
    const cue = ballsRef.current.find((b) => b.id === 0 && !b.pocketed);
    if (!cue) return;

    const activePockets = getActivePockets(variant === 'trick' ? trickData.tableShape : 'rect');

    // 1. Check 8-Ball Pocket Call tap when shooting the 8-ball
    if (mustCallPocket) {
      for (const p of activePockets) {
        if (Math.hypot(pt.x - p.x, pt.y - p.y) <= p.r + 22) {
          setCalledPocketIndex(p.index);
          calledPocketRef.current = p.index;
          playPoolPocketCall(mutedRef.current);
          flashBanner(
            isAr
              ? `تم تحديد الجيب: ${p.labelAr}`
              : `Pocket called: ${p.labelEn}`,
            1800
          );
          return;
        }
      }
    }

    e.currentTarget.setPointerCapture(e.pointerId);
    if (ballInHand && Math.hypot(pt.x - cue.x, pt.y - cue.y) <= BALL_R * 2.4) {
      isPlacingCueRef.current = true;
      return;
    }

    // 2. Direct Cue Pull-Back on Canvas (grabbing along cue tail behind cue ball)
    const dx = pt.x - cue.x;
    const dy = pt.y - cue.y;
    const dist = Math.hypot(dx, dy);
    if (dist >= BALL_R * 2 && dist <= 320) {
      const aimX = Math.cos(aimAngleRef.current);
      const aimY = Math.sin(aimAngleRef.current);
      const dot = (dx / dist) * aimX + (dy / dist) * aimY;
      const perp = Math.abs(dx * -aimY + dy * aimX);
      if (dot < -0.25 && perp < 38) {
        directCuePullRef.current = {active: true, startX: pt.x, startY: pt.y};
        return;
      }
    }

    isAimingDragRef.current = true;
    aimAngleRef.current = Math.atan2(pt.y - cue.y, pt.x - cue.x);
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!canHumanInteract) return;
    const pt = getLogicalCoords(e);
    if (!pt) return;
    const cue = ballsRef.current.find((b) => b.id === 0 && !b.pocketed);
    if (!cue) return;

    if (isPlacingCueRef.current) {
      const clamped = clampCuePlacement(ballsRef.current, pt.x, pt.y);
      cue.x = clamped.x;
      cue.y = clamped.y;
      return;
    }

    if (directCuePullRef.current.active) {
      const aimX = Math.cos(aimAngleRef.current);
      const aimY = Math.sin(aimAngleRef.current);
      const pull = -((pt.x - directCuePullRef.current.startX) * aimX + (pt.y - directCuePullRef.current.startY) * aimY);
      const ratio = Math.max(0, Math.min(1, pull / 160));
      powerRef.current = ratio;
      setPower(ratio);
      return;
    }

    if (isAimingDragRef.current) {
      aimAngleRef.current = Math.atan2(pt.y - cue.y, pt.x - cue.x);
      if (opponentModeRef.current === 'online') {
        mp.sendAimAngle(aimAngleRef.current);
      }
    }
  };

  const handleCanvasPointerUp = () => {
    if (isPlacingCueRef.current) {
      isPlacingCueRef.current = false;
      const cue = ballsRef.current.find((b) => b.id === 0);
      if (cue && opponentMode === 'online') {
        void mp.sendMove('place_cue', {kind: 'place_cue', x: cue.x, y: cue.y} satisfies PoolSyncPayload);
      } else {
        persistCurrentMatch();
      }
    }
    if (directCuePullRef.current.active) {
      directCuePullRef.current.active = false;
      if (powerRef.current > 0.1) {
        fireCurrentShot(powerRef.current);
      } else {
        powerRef.current = 0;
        setPower(0);
      }
    }
    isAimingDragRef.current = false;
  };

  // Fine-Tune Aim Wheel handlers (horizontal scrubber in Spin/Aim popover)
  const handleWheelDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!canHumanInteract) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    wheelLastYRef.current = e.clientX;
  };

  const handleWheelMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (wheelLastYRef.current === null || !canHumanInteract) return;
    const dx = e.clientX - wheelLastYRef.current;
    wheelLastYRef.current = e.clientX;
    aimAngleRef.current += dx * 0.0011;
    if (opponentModeRef.current === 'online') {
      mp.sendAimAngle(aimAngleRef.current);
    }
  };

  const handleWheelUp = () => {
    wheelLastYRef.current = null;
  };

  // Cue-Ball Spin / English pad handlers
  const updateSpinFromEvent = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = Math.max(12, rect.width / 2 - 5);
    let dx = (e.clientX - cx) / maxR;
    let dy = -((e.clientY - cy) / maxR); // +y = top-spin (follow), -y = back-spin (draw)
    const len = Math.hypot(dx, dy);
    if (len > 1) {
      dx /= len;
      dy /= len;
    }
    const next: PoolSpin = {x: Math.round(dx * 100) / 100, y: Math.round(dy * 100) / 100};
    setSpin(next);
    spinRef.current = next;
  };

  const handleSpinDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!canHumanInteract) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    isSpinDraggingRef.current = true;
    updateSpinFromEvent(e);
  };

  const handleSpinMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isSpinDraggingRef.current) return;
    updateSpinFromEvent(e);
  };

  const handleSpinUp = () => {
    isSpinDraggingRef.current = false;
  };

  // Power Meter Pull-Back handlers
  const handlePowerPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!canHumanInteract) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    isPullingRef.current = true;
    const rect = e.currentTarget.getBoundingClientRect();
    const isHorizontal = rect.width > rect.height;
    const ratio = isHorizontal
      ? Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width))
      : Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    powerRef.current = ratio;
    setPower(ratio);
  };

  const handlePowerPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isPullingRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const isHorizontal = rect.width > rect.height;
    const ratio = isHorizontal
      ? Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width))
      : Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    powerRef.current = ratio;
    setPower(ratio);
  };

  const fireCurrentShot = (pwr = powerRef.current) => {
    if (!canHumanInteract) return;
    if (mustCallPocket && calledPocketRef.current === null) {
      flashBanner(
        isAr
          ? 'انقر على أحد الجيوب لتحديد جيب الكرة 8 أولاً!'
          : 'Tap a pocket first to call your 8-ball shot!',
        2400
      );
      return;
    }
    const finalPwr = Math.max(0.14, pwr);
    if (opponentMode === 'online') {
      void mp.sendMove('shoot', {
        kind: 'shoot',
        angle: aimAngleRef.current,
        power: finalPwr,
        spin: spinRef.current,
        calledPocketIndex: calledPocketRef.current,
      } satisfies PoolSyncPayload);
    }
    launchShot(aimAngleRef.current, finalPwr, spinRef.current);
  };

  const handlePowerPointerUp = () => {
    if (!isPullingRef.current) return;
    isPullingRef.current = false;
    if (powerRef.current > 0.1) {
      fireCurrentShot(powerRef.current);
    } else {
      powerRef.current = 0;
      setPower(0);
    }
  };

  const startSlowMoReplay = () => {
    if (replayBufferRef.current.length < 6) return;
    replayIndexRef.current = 0;
    isReplayingRef.current = true;
    setIsReplaying(true);
    playPoolReplayChime(mutedRef.current);
  };

  const skipReplay = () => {
    isReplayingRef.current = false;
    setIsReplaying(false);
    replayIndexRef.current = 0;
  };

  const toggleFullscreen = useCallback(() => {
    if (standalone) {
      if (fs.isNative) {
        void fs.exit();
      } else {
        void fs.enter();
      }
      return;
    }
    void fs.toggle();
  }, [fs, standalone]);

  const maybeChargeArenaEntry = (_targetVariant: PoolVariant, _targetOpp: OpponentMode): boolean => {
    // 100% Free Entry across all J Pool Pro halls (zero token deductions)
    return true;
  };

  const handleResumeSavedMatch = () => {
    if (!savedMatch) return;
    if (aiTimerRef.current) {
      window.clearTimeout(aiTimerRef.current);
      aiTimerRef.current = null;
    }
    aiAimAnimRef.current.active = false;
    isShootingEightBallRef.current = false;
    ballsMovingRef.current = false;
    shotInFlightRef.current = false;
    setIsShootingPhase(false);
    setWinner(null);
    winnerRef.current = null;
    setTrickResult(null);
    setBlitzOver(false);
    blitzOverRef.current = false;

    setVariant(savedMatch.variant);
    variantRef.current = savedMatch.variant;
    setOpponentMode(savedMatch.opponentMode);
    opponentModeRef.current = savedMatch.opponentMode;
    setDifficulty(savedMatch.difficulty);
    difficultyRef.current = savedMatch.difficulty;
    setTurn(savedMatch.turn);
    turnRef.current = savedMatch.turn;
    setGroups(savedMatch.groups);
    groupsRef.current = savedMatch.groups;
    setBallInHand(savedMatch.ballInHand);
    ballInHandRef.current = savedMatch.ballInHand;
    setMatchClockSec(savedMatch.matchClockSec);
    matchClockSecRef.current = savedMatch.matchClockSec;
    setLowestNineId(savedMatch.lowestNineId);
    lowestNineRef.current = savedMatch.lowestNineId;

    const restoredBalls = cloneBalls(savedMatch.balls);
    ballsRef.current = restoredBalls;
    shotNumberRef.current = savedMatch.shotNumber;
    const pocketedIds = restoredBalls.filter((b) => b.pocketed && b.id !== 0).map((b) => b.id);
    setPocketedList(pocketedIds);
    rackBallsRef.current = [...savedMatch.rackBalls];
    setRackBalls([...savedMatch.rackBalls]);

    if (savedMatch.variant === 'trick') {
      const stageNum = savedMatch.trickStageNum ?? 1;
      const shotsUsed = savedMatch.trickShotsUsed ?? 0;
      const stageData = generateTrickShotStage(stageNum);
      setTrickStageNum(stageNum);
      trickStageNumRef.current = stageNum;
      setTrickData(stageData);
      trickDataRef.current = stageData;
      setTrickShotsUsed(shotsUsed);
      trickShotsRef.current = shotsUsed;
    } else if (savedMatch.variant === 'blitz') {
      const timeLeft = savedMatch.blitzTimeLeft ?? 120;
      const bScore = savedMatch.blitzScore ?? 0;
      const bCombo = savedMatch.blitzCombo ?? 1;
      const bPots = savedMatch.blitzPots ?? 0;
      setBlitzTimeLeft(timeLeft);
      blitzTimeLeftRef.current = timeLeft;
      setBlitzScore(bScore);
      blitzScoreRef.current = bScore;
      setBlitzCombo(bCombo);
      blitzComboRef.current = bCombo;
      setBlitzPots(bPots);
      blitzPotsRef.current = bPots;
    }

    setShowLaunchModal(false);
    setShowSettingsMenu(false);
    if (!standalone) setFullscreen(true);
    flashBanner(isAr ? '♻️ تم استئناف المباراة السابقة' : '♻️ Previous match resumed', 2600);
  };

  const handleSelectArena = (arenaId: ArenaId) => {
    const arena = getArenaById(arenaId);
    const unlocked = isArenaUnlocked(arenaId, profile.arenaWins || {});
    if (!unlocked) {
      const idx = POOL_ARENAS.findIndex((a) => a.id === arenaId);
      const prevArena = idx > 0 ? POOL_ARENAS[idx - 1] : null;
      flashBanner(
        prevArena
          ? isAr
            ? `🔒 اربح كأس ${prevArena.nameAr} (${prevArena.requiredWins} فوز) لفتح ${arena.nameAr}`
            : `🔒 Win ${prevArena.nameEn} (${prevArena.requiredWins} wins) to unlock ${arena.nameEn}`
          : isAr
            ? `🔒 الصالة مقفلة`
            : `🔒 Arena locked`,
        2800
      );
      return;
    }
    setSelectedArenaId(arenaId);
    selectedArenaRef.current = arenaId;
    setDifficulty(arena.aiDifficulty);
    difficultyRef.current = arena.aiDifficulty;
    const nextProf = savePoolProfile({...profileRef.current, selectedArena: arenaId});
    setProfile(nextProf);
    profileRef.current = nextProf;
    flashBanner(
      isAr
        ? `🏆 تم اختيار ${arena.nameAr} · الصعوبة: ${getDifficultyLabel(arena.aiDifficulty, true)}`
        : `🏆 Selected ${arena.nameEn} · AI: ${getDifficultyLabel(arena.aiDifficulty, false)}`,
      2200
    );
  };

  const handleToggleViewMode = () => {
    const next: CameraViewMode = viewMode === '3d' ? '2d' : '3d';
    setViewMode(next);
    viewModeRef.current = next;
    const nextProf = savePoolProfile({...profileRef.current, viewMode: next});
    setProfile(nextProf);
    profileRef.current = nextProf;
    flashBanner(
      next === '3d'
        ? isAr
          ? '🎥 تم تفعيل كاميرا 3D Pro التفاعلية'
          : '🎥 3D Pro Action Cam enabled'
        : isAr
          ? '📐 تم التبديل إلى الرؤية العلوية 2D'
          : '📐 Classic 2D Top-Down view',
      1800
    );
  };

  const openVsFaceOff = useCallback(
    (mode: OpponentMode) => {
      if (mode === 'ai') {
        const aiRank =
          difficulty === 'hard'
            ? isAr
              ? 'جراند ماستر AI'
              : 'Grandmaster AI'
            : difficulty === 'easy'
              ? isAr
                ? 'مبتدئ AI'
                : 'Rookie AI'
              : isAr
                ? 'محترف AI'
                : 'Pro AI';
        setVsOverlay({
          opponent: {
            name: isAr ? 'الذكاء الاصطناعي' : 'AI Opponent',
            rankLabel: aiRank,
            rankColor: '#38BDF8',
            cueName: isAr ? 'عصا النيزك' : 'Meteor Carbon',
            variant: 'ai',
          },
        });
      } else if (mode === 'local2p') {
        setVsOverlay({
          opponent: {
            name: isAr ? 'اللاعب 2' : 'Player 2',
            rankLabel: isAr ? 'مباراة محلية' : 'Local Match',
            rankColor: '#38BDF8',
            cueName: isAr ? 'عصا تنين اليشم' : 'Jade Dragon Cue',
            variant: 'opponent',
          },
        });
      }
    },
    [difficulty, isAr]
  );

  const handleSendEmote = (preset: QuickChatPreset) => {
    setShowChatMenu(false);
    const mySeat: 1 | 2 = opponentMode === 'online' ? myOnlineSeat : opponentMode === 'local2p' ? turn : 1;
    pushChatBubble(mySeat, preset);
    if (opponentMode === 'online') {
      mp.sendEmote(preset.id);
    } else if (opponentMode === 'ai' && Math.random() < 0.7) {
      const pool = preset.category === 'phrase' ? QUICK_CHAT_PHRASES : QUICK_CHAT_EMOJIS;
      const reply = pool[Math.floor(Math.random() * pool.length)];
      window.setTimeout(() => pushChatBubble(2, reply), 900);
    }
  };

  const handleOpenVictoryBox = (boxId: string): BoxLootReward | null => {
    const res = openPendingVictoryBox(profileRef.current, boxId);
    if (res.reward) {
      setProfile(res.profile);
      profileRef.current = res.profile;
      playPoolArmoryUnlock(mutedRef.current);
      spawnConfettiBurst();
    }
    return res.reward;
  };

  const handleUpgradeCueStat = (stat: CueStatKey) => {
    const res = upgradeCueStatWithCoins(profileRef.current, stat);
    if (!res.ok) {
      if (res.reason === 'coins') {
        flashBanner(
          isAr ? `تحتاج ${res.cost} عملة لهذه الترقية` : `Need ${res.cost} coins for this upgrade`,
          2200
        );
      }
      return;
    }
    setProfile(res.profile);
    profileRef.current = res.profile;
    playPoolArmoryUnlock(mutedRef.current);
    flashBanner(
      isAr
        ? `⬆️ تمت ترقية العصا إلى المستوى ${res.profile.cueStats[stat]}!`
        : `⬆️ Cue upgraded to Lv.${res.profile.cueStats[stat]}!`,
      2200
    );
  };

  const handleAddFriend = (rawName: string) => {
    const targetName = (rawName || '').trim();
    if (!targetName) return;
    const res = addPoolFriend(profileRef.current, targetName);
    setProfile(res.profile);
    profileRef.current = res.profile;
    flashBanner(
      res.added
        ? isAr
          ? `✅ تمت إضافة ${targetName} إلى الأصدقاء`
          : `✅ Added ${targetName} to friends`
        : isAr
          ? `${targetName} موجود بالفعل في الأصدقاء`
          : `${targetName} is already in your friends`,
      2200
    );
  };

  const handleRemoveFriend = (friendId: string) => {
    const next = removePoolFriend(profileRef.current, friendId);
    setProfile(next);
    profileRef.current = next;
  };

  const handleReturnToMainMenu = () => {
    triggerGameMonetizeBanner();
    if (opponentModeRef.current === 'online') {
      mp.leaveRoom();
      mp.closeLobby();
    }
    setWinner(null);
    winnerRef.current = null;
    setBlitzOver(false);
    blitzOverRef.current = false;
    setTrickResult(null);
    setLastReward(null);
    setCanReplay(false);
    setVsOverlay(null);
    setShowSettingsMenu(false);
    setShowLaunchModal(true);
  };

  const handleSelectVariant = (next: PoolVariant) => {
    if (next === variant && !showLaunchModal) return;
    if (opponentMode === 'online' && (next === 'trick' || next === 'blitz')) {
      mp.leaveRoom();
      mp.closeLobby();
    }
    if ((next === '8ball' || next === '9ball') && opponentMode === 'ai') {
      maybeChargeArenaEntry(next, 'ai');
    }
    setVariant(next);
    variantRef.current = next;
    setShowLaunchModal(false);
    setShowSettingsMenu(false);
    if (!standalone) setFullscreen(true);
    if (next === 'trick') {
      loadTrickStage(trickStageNum);
    } else {
      resetMatch(next);
      if ((next === '8ball' || next === '9ball') && opponentMode !== 'online') {
        openVsFaceOff(opponentMode);
      }
    }
  };

  const handleSelectOpponent = (next: OpponentMode) => {
    if (next === 'online') {
      setShowLobby(true);
      setShowLaunchModal(false);
      setShowSettingsMenu(false);
      return;
    }
    if (opponentMode === 'online') {
      mp.leaveRoom();
      mp.closeLobby();
    }
    setOpponentMode(next);
    opponentModeRef.current = next;
    setShowSettingsMenu(false);
    if (!standalone) setFullscreen(true);
    if (variantRef.current === 'trick' || variantRef.current === 'blitz') {
      setVariant('8ball');
      variantRef.current = '8ball';
    }
    if (next === 'ai') {
      maybeChargeArenaEntry(variantRef.current, 'ai');
    }
    resetMatch(variantRef.current);
    openVsFaceOff(next);
  };

  const cleanupTimersAndRaf = () => {
    if (aiTimerRef.current !== null) {
      window.clearTimeout(aiTimerRef.current);
      aiTimerRef.current = null;
    }
    if (bannerTimerRef.current !== null) {
      window.clearTimeout(bannerTimerRef.current);
      bannerTimerRef.current = null;
    }
    if (royalBannerTimerRef.current !== null) {
      window.clearTimeout(royalBannerTimerRef.current);
      royalBannerTimerRef.current = null;
    }
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    lastTsRef.current = 0;
  };

  const handleReset = () => {
    setShowSettingsMenu(false);
    clearSavedPoolMatch();
    cleanupTimersAndRaf();
    if (opponentMode === 'online' && mp.status !== 'connected') {
      mp.leaveRoom();
      mp.closeLobby();
    }
    if (variant === 'trick') {
      loadTrickStage(trickStageNum);
    } else {
      if ((variant === '8ball' || variant === '9ball') && opponentMode === 'ai') {
        maybeChargeArenaEntry(variant, 'ai');
      }
      resetMatch(variant);
      if (opponentMode === 'online' && mp.status === 'connected') {
        void mp.sendMove('reset', {kind: 'reset', variant} satisfies PoolSyncPayload);
      }
    }
    // Restart a single clean animation loop with zero stale frames
    setLoopEpoch((e) => e + 1);
  };

  const handleSelectCue = (cueId: CueSkinId) => {
    const res = unlockOrEquipCue(profile, cueId);
    if (res.ok) {
      setProfile(res.profile);
      profileRef.current = res.profile;
      triggerHaptic(12);
      if (res.action === 'unlocked') playPoolArmoryUnlock(mutedRef.current);
    } else {
      flashBanner(isAr ? 'التوكنز غير كافية! العب لربح المزيد' : 'Not enough tokens! Play matches to earn more', 2200);
    }
  };

  const handleSelectTheme = (themeId: FeltThemeId) => {
    const res = unlockOrEquipTheme(profile, themeId);
    if (res.ok) {
      setProfile(res.profile);
      profileRef.current = res.profile;
      triggerHaptic(12);
      if (res.action === 'unlocked') playPoolArmoryUnlock(mutedRef.current);
    } else {
      flashBanner(isAr ? 'التوكنز غير كافية! العب لربح المزيد' : 'Not enough tokens! Play matches to earn more', 2200);
    }
  };

  const rankInfo = useMemo(() => getRankForXp(profile.xp), [profile.xp]);
  const completedTrickCount = Object.keys(poolProgress.completed).length;

  const groupLabel = (g: BallGroup | null) => {
    if (variant === '9ball') {
      return lowestNineId ? (isAr ? `الهدف: #${lowestNineId}` : `Target: #${lowestNineId}`) : isAr ? '9-Ball' : '9-Ball';
    }
    if (g === 'solid') return isAr ? 'كاملة (1–7)' : 'Solids (1–7)';
    if (g === 'stripe') return isAr ? 'مخطّطة (9–15)' : 'Stripes (9–15)';
    return isAr ? 'مفتوحة' : 'Open Table';
  };

  const p1Pocketed = useMemo(
    () =>
      variant === '9ball'
        ? pocketedList
        : pocketedList.filter((id) => {
            const g = groups[1];
            if (!g) return false;
            return g === 'solid' ? id >= 1 && id <= 7 : id >= 9 && id <= 15;
          }),
    [pocketedList, groups, variant]
  );

  const p2Pocketed = useMemo(
    () =>
      variant === '9ball'
        ? []
        : pocketedList.filter((id) => {
            const g = groups[2];
            if (!g) return false;
            return g === 'solid' ? id >= 1 && id <= 7 : id >= 9 && id <= 15;
          }),
    [pocketedList, groups, variant]
  );

  const spinText = useMemo(() => {
    if (Math.hypot(spin.x, spin.y) < 0.08) return isAr ? 'مركز' : 'Center';
    const parts: string[] = [];
    if (spin.y > 0.15) parts.push(isAr ? 'أمامي' : 'Top');
    else if (spin.y < -0.15) parts.push(isAr ? 'خلفي' : 'Draw');
    if (spin.x < -0.15) parts.push(isAr ? 'يسار' : 'Left');
    else if (spin.x > 0.15) parts.push(isAr ? 'يمين' : 'Right');
    return parts.join(' · ') || (isAr ? 'خفيف' : 'Subtle');
  }, [spin, isAr]);

  const activePocketsNow = getActivePockets(variant === 'trick' ? trickData.tableShape : 'rect');
  const calledPocketObj = calledPocketIndex !== null ? activePocketsNow[calledPocketIndex] ?? null : null;
  const activeTheme = FELT_THEMES[profile.equippedTheme];
  const feltLogoColor = useMemo(() => darkenHex(activeTheme.clothMid, 0.52), [activeTheme.clothMid]);
  const activeArena = getArenaById(selectedArenaId);
  const p1Bubble = chatBubbles.find((b) => b.side === 1) ?? null;
  const p2Bubble = chatBubbles.find((b) => b.side === 2) ?? null;

  const isFullViewport = standalone || fullscreen;

  return (
    <div
      ref={rootRef}
      dir={isAr ? 'rtl' : 'ltr'}
      data-juzoor-fs-root="true"
      data-juzoor-fs-mode={fs.isNative ? 'native' : isFullViewport ? 'expanded' : fs.mode}
      className={
        isFullViewport
          ? 'fixed inset-0 z-50 w-full h-[100dvh] max-h-[100dvh] juzoor-fs-active juzoor-fs-safe-top juzoor-fs-safe-x juzoor-fs-safe-bottom flex flex-col overflow-hidden overscroll-none touch-none bg-[#05080F] text-slate-100'
          : 'flex h-[100dvh] max-h-[100dvh] w-full flex-col overflow-hidden overscroll-none touch-none rounded-3xl border border-slate-800/80 bg-[#05080F] text-slate-100 shadow-2xl'
      }
      style={{
        backgroundColor: activeTheme.ambientBg,
      }}
    >
      {/* Streamlined Top Pro Esports Bar (Main Menu + Player/Balance + 2D/3D + Compact Spin Icon + Single Menu) */}
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#1E293B] bg-[#0B1120]/95 px-2.5 py-1.5 backdrop-blur-md sm:px-4 sm:py-2">
        {/* Start side: In-game Main Menu button + Player info & Coins Balance */}
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={handleReturnToMainMenu}
            aria-label={isAr ? 'القائمة الرئيسية' : 'Main Menu'}
            className="inline-flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-[#F59E0B]/40 bg-[#151F32] px-2.5 text-[11px] font-bold text-[#F59E0B] transition hover:bg-[#F59E0B] hover:text-[#0B1120] active:scale-95 sm:h-9 sm:px-3 sm:text-xs"
          >
            <Home className="h-3.5 w-3.5" />
            <span>{isAr ? 'القائمة الرئيسية' : 'Main Menu'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowProfileModal(true)}
            title={isAr ? 'بطاقة اللاعب والأوسمة' : 'Player Profile & Medallions'}
            className="inline-flex h-8 min-w-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-[#1E293B] bg-[#151F32] px-2.5 text-xs transition hover:border-[#F59E0B]/60 sm:h-9 sm:gap-2 sm:px-3"
          >
            <Crown className="h-3.5 w-3.5 shrink-0 text-[#F59E0B]" />
            <span className="hidden truncate font-bold text-slate-100 sm:inline">
              {mp.playerName || (isAr ? rankInfo.labelAr : rankInfo.labelEn)}
            </span>
            <span className="hidden text-slate-600 sm:inline">·</span>
            <span className="inline-flex items-center gap-1 font-mono text-[11px] font-black tabular-nums text-[#F59E0B] sm:text-xs">
              <Coins className="h-3.5 w-3.5 shrink-0" />
              {profile.coins}
            </span>
          </button>
        </div>

        {/* End side: Clear 2D/3D Toggle + Small Corner Spin Icon + Single Circular Menu Button */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {/* Instant 2D / 3D Action Cam Toggle */}
          <button
            type="button"
            onClick={handleToggleViewMode}
            title={isAr ? 'تبديل زاوية الكاميرا (2D / 3D Pro)' : 'Toggle 2D / 3D Pro Action Cam'}
            aria-label={isAr ? 'تبديل العرض 2D أو 3D' : 'Toggle 2D or 3D view'}
            className={`inline-flex h-9 shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-3 text-xs font-black transition ${
              viewMode === '3d'
                ? 'border-sky-400/70 bg-sky-500/20 text-sky-100 shadow-sm shadow-sky-500/20'
                : 'border-[#1E293B] bg-[#151F32] text-slate-100 hover:border-[#F59E0B]/60 hover:text-white'
            }`}
          >
            <Box className="h-3.5 w-3.5 shrink-0" />
            <span>{viewMode === '3d' ? '3D' : '2D'}</span>
          </button>

          {/* Compact Circular Spin Cue-Ball Icon (expands into large Spin Dial only on tap) */}
          <button
            type="button"
            onClick={() => {
              setShowSpinMenu((v) => !v);
              setShowChatMenu(false);
              setShowSettingsMenu(false);
            }}
            title={isAr ? 'التحكم بدوران الكرة' : 'Cue Ball Spin'}
            aria-label={isAr ? 'التحكم بدوران الكرة' : 'Cue Ball Spin'}
            className={`group relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-transform duration-150 active:scale-95 ${
              showSpinMenu || Math.hypot(spin.x, spin.y) > 0.08
                ? 'scale-105 border-[#F59E0B] bg-[#F59E0B]/20 ring-2 ring-[#F59E0B]/35'
                : 'border-[#1E293B] bg-[#151F32] hover:scale-105 hover:border-[#F59E0B]/60'
            }`}
          >
            <span className="relative inline-flex h-5 w-5 rounded-full border border-slate-300 bg-[radial-gradient(circle_at_35%_30%,#FFFFFF_0%,#E2E8F0_70%,#94A3B8_100%)] shadow-inner">
              <span className="pointer-events-none absolute top-1/2 left-0.5 right-0.5 h-px -translate-y-1/2 bg-slate-900/25" />
              <span className="pointer-events-none absolute top-0.5 bottom-0.5 left-1/2 w-px -translate-x-1/2 bg-slate-900/25" />
              <span
                className="absolute h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-red-600 shadow-sm"
                style={{
                  left: `${50 + spin.x * 34}%`,
                  top: `${50 - spin.y * 34}%`,
                }}
              />
            </span>
          </button>

          {/* Single Consolidated Circular Menu Button */}
          <button
            type="button"
            onClick={() => {
              setShowSettingsMenu((v) => !v);
              setShowSpinMenu(false);
              setShowChatMenu(false);
            }}
            title={isAr ? 'القائمة' : 'Menu'}
            aria-label={isAr ? 'القائمة' : 'Menu'}
            className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition active:scale-95 ${
              showSettingsMenu
                ? 'border-[#F59E0B] bg-[#F59E0B] text-[#0B1120]'
                : 'border-[#1E293B] bg-[#151F32] text-slate-100 hover:border-[#F59E0B]/60 hover:text-white'
            }`}
          >
            <Menu className="h-4 w-4" />
            {profile.pendingBoxes.length > 0 && (
              <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#F59E0B] text-[9px] font-black text-[#0B1120] ring-2 ring-[#0B1120]">
                {profile.pendingBoxes.length}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Main Arena Body */}
      <div
        className="relative flex min-h-0 flex-1 flex-col items-center justify-between gap-1 overflow-hidden p-1 sm:gap-2 sm:p-2.5"
        style={{
          background: `radial-gradient(ellipse at center, ${activeTheme.ambientGlow} 0%, ${activeTheme.ambientBg} 78%)`,
        }}
      >
        {/* Top HUD Spin Popover Card (rendered outside overflow-x-auto header) */}
        {showSpinMenu && (
          <>
            <div
              className="fixed inset-0 z-[107]"
              onClick={() => setShowSpinMenu(false)}
              aria-hidden="true"
            />
            <div className="absolute top-2 right-3 z-[108] w-64 rounded-2xl border border-amber-400/45 bg-[#081224]/95 p-3.5 shadow-2xl backdrop-blur-xl sm:right-6">
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <span className="text-xs font-black text-amber-100">
                  {isAr ? 'تأثير الكرة (Spin / English)' : 'Cue Ball Spin / English'}
                </span>
                <button
                  type="button"
                  onClick={() => setShowSpinMenu(false)}
                  className="flex h-6 w-6 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="flex items-center gap-3">
                {/* Large Tactile Cue-Ball Spin Pad */}
                <div
                  onPointerDown={handleSpinDown}
                  onPointerMove={handleSpinMove}
                  onPointerUp={handleSpinUp}
                  onPointerCancel={handleSpinUp}
                  onDoubleClick={() => {
                    setSpin({x: 0, y: 0});
                    spinRef.current = {x: 0, y: 0};
                  }}
                  className={`relative h-24 w-24 shrink-0 touch-none select-none rounded-full border-2 border-white/45 bg-[radial-gradient(circle_at_35%_30%,#FFFFFF_0%,#E2E8F0_58%,#94A3B8_100%)] shadow-inner ${
                    canHumanInteract ? 'cursor-crosshair' : 'opacity-60'
                  }`}
                >
                  <span className="pointer-events-none absolute top-1/2 left-2 right-2 h-px -translate-y-1/2 bg-slate-900/20" />
                  <span className="pointer-events-none absolute top-2 bottom-2 left-1/2 w-px -translate-x-1/2 bg-slate-900/20" />
                  <span
                    className="pointer-events-none absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-red-600 shadow"
                    style={{
                      left: `${50 + spin.x * 38}%`,
                      top: `${50 - spin.y * 38}%`,
                    }}
                  />
                </div>

                {/* Quick Spin Presets */}
                <div className="flex flex-1 flex-col gap-1.5 text-[11px] font-bold">
                  <div className="grid grid-cols-2 gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        const n = {x: 0, y: 0.72};
                        setSpin(n);
                        spinRef.current = n;
                      }}
                      className="rounded-lg border border-emerald-400/30 bg-emerald-500/15 py-1 text-emerald-200 hover:bg-emerald-500/25"
                    >
                      {isAr ? 'أمامي' : 'Top'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const n = {x: 0, y: -0.72};
                        setSpin(n);
                        spinRef.current = n;
                      }}
                      className="rounded-lg border border-orange-400/30 bg-orange-500/15 py-1 text-orange-200 hover:bg-orange-500/25"
                    >
                      {isAr ? 'خلفي' : 'Draw'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const n = {x: -0.72, y: 0};
                        setSpin(n);
                        spinRef.current = n;
                      }}
                      className="rounded-lg border border-sky-400/30 bg-sky-500/15 py-1 text-sky-200 hover:bg-sky-500/25"
                    >
                      {isAr ? 'يسار' : 'Left'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const n = {x: 0.72, y: 0};
                        setSpin(n);
                        spinRef.current = n;
                      }}
                      className="rounded-lg border border-sky-400/30 bg-sky-500/15 py-1 text-sky-200 hover:bg-sky-500/25"
                    >
                      {isAr ? 'يمين' : 'Right'}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSpin({x: 0, y: 0});
                      spinRef.current = {x: 0, y: 0};
                    }}
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 py-1 text-slate-200 hover:bg-slate-800"
                  >
                    {isAr ? 'إعادة للمركز' : 'Center Reset'}
                  </button>
                </div>
              </div>

              {/* Compact Fine-Aim Precision Scrubber */}
              <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/10 pt-2.5">
                <span className="text-[10px] font-bold text-slate-400">
                  {isAr ? 'ضبط دقيق للتصويب' : 'Fine-Tune Aim'}
                </span>
                <div
                  onPointerDown={handleWheelDown}
                  onPointerMove={handleWheelMove}
                  onPointerUp={handleWheelUp}
                  onPointerCancel={handleWheelUp}
                  className="flex h-7 flex-1 cursor-ew-resize touch-none select-none items-center justify-around overflow-hidden rounded-lg border border-amber-400/40 bg-slate-900 px-1"
                >
                  {Array.from({length: 10}).map((_, i) => (
                    <span key={i} className="h-3.5 w-[2px] bg-amber-300/40" />
                  ))}
                </div>
              </div>
            </div>
          </>
        )}

        {/* Quick Chat / Emojis 2-Tab Floating Popover */}
        {showChatMenu && (
          <>
            <div className="fixed inset-0 z-[107]" onClick={() => setShowChatMenu(false)} aria-hidden="true" />
            <div className="absolute top-2 right-3 z-[108] w-72 rounded-2xl border border-[#1E293B] bg-[#0B1120]/95 p-3 shadow-2xl backdrop-blur-xl sm:right-6">
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <span className="text-xs font-black text-[#F59E0B]">
                  {isAr ? 'دردشة وتفاعلات سريعة' : 'Quick Chat & Emotes'}
                </span>
                <button
                  type="button"
                  onClick={() => setShowChatMenu(false)}
                  aria-label={isAr ? 'إغلاق' : 'Close'}
                  className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-[#151F32] hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* 2 Tabs: Reaction Emojis & Original Sports Phrases */}
              <div className="mb-2.5 grid grid-cols-2 gap-1.5 rounded-xl bg-[#151F32] p-1">
                <button
                  type="button"
                  onClick={() => setChatTab('emojis')}
                  className={`h-8 whitespace-nowrap rounded-lg text-[11px] font-black transition ${
                    chatTab === 'emojis'
                      ? 'bg-[#F59E0B] text-[#0B1120]'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {isAr ? 'الرموز' : 'Emojis'}
                </button>
                <button
                  type="button"
                  onClick={() => setChatTab('phrases')}
                  className={`h-8 whitespace-nowrap rounded-lg text-[11px] font-black transition ${
                    chatTab === 'phrases'
                      ? 'bg-[#F59E0B] text-[#0B1120]'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {isAr ? 'عبارات رياضية' : 'Phrases'}
                </button>
              </div>

              {chatTab === 'emojis' ? (
                <div className="grid grid-cols-4 gap-1.5">
                  {QUICK_CHAT_EMOJIS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleSendEmote(preset)}
                      title={isAr ? preset.textAr : preset.textEn}
                      className="flex h-12 items-center justify-center rounded-xl border border-[#1E293B] bg-[#151F32] text-2xl transition-transform duration-150 hover:scale-110 hover:border-[#F59E0B]/60 active:scale-95"
                    >
                      <span className="inline-block transition-transform duration-200 hover:animate-bounce">
                        {preset.emoji}
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col gap-1.5">
                  {QUICK_CHAT_PHRASES.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleSendEmote(preset)}
                      className="flex items-center gap-2 rounded-xl border border-[#1E293B] bg-[#151F32] px-3 py-2 text-start text-xs font-bold text-slate-100 transition hover:border-[#F59E0B]/60 hover:bg-[#1E293B]"
                    >
                      <span className="text-base leading-none">{preset.emoji}</span>
                      <span className="truncate">{isAr ? preset.textAr : preset.textEn}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        {/* Consolidated Esports Settings & Modes Popover */}
        {showSettingsMenu && (
          <>
            <div className="fixed inset-0 z-[107]" onClick={() => setShowSettingsMenu(false)} aria-hidden="true" />
            <div className="absolute top-2 right-2 left-2 z-[108] mx-auto max-h-[82dvh] w-auto max-w-sm space-y-3.5 overflow-y-auto overscroll-contain touch-pan-y rounded-3xl border border-amber-400/45 bg-[#071124]/98 p-4 shadow-2xl backdrop-blur-xl sm:left-auto sm:right-5 sm:mx-0 sm:w-80">
              <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                <div className="flex items-center gap-2">
                  <Menu className="h-4 w-4 text-[#F59E0B]" />
                  <span className="text-sm font-black text-amber-50">
                    {isAr ? 'القائمة والإعدادات' : 'Menu & Settings'}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={toggleLanguage}
                    aria-label={isAr ? 'Switch to English' : 'التبديل للعربية'}
                    title={isAr ? 'Switch to English' : 'التبديل للعربية'}
                    className="inline-flex h-7 items-center gap-1 rounded-lg border border-white/15 bg-[#151F32] px-2 text-[10px] font-black text-slate-200 transition hover:border-[#F59E0B]/60 hover:text-white"
                  >
                    <Globe className="h-3.5 w-3.5 text-[#38BDF8]" />
                    <span>{isAr ? 'EN' : 'AR'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowSettingsMenu(false)}
                    aria-label={isAr ? 'إغلاق' : 'Close'}
                    className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Quick Actions (Consolidated from Top Bar) */}
              <div className="grid grid-cols-2 gap-1.5 text-xs font-bold">
                {variant !== 'blitz' && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowSettingsMenu(false);
                      setShowChatMenu(true);
                    }}
                    className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-[#1E293B] bg-[#151F32] text-slate-100 hover:border-[#F59E0B]/60"
                  >
                    <MessageCircle className="h-3.5 w-3.5 text-[#F59E0B]" />
                    <span>{isAr ? 'الدردشة' : 'Quick Chat'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setShowSettingsMenu(false);
                    setArmoryInitialTab('cues');
                    setShowArmory(true);
                  }}
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/15 text-[#F59E0B] hover:bg-[#F59E0B]/25"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>{isAr ? 'خزانة العصي' : 'Cues'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowSettingsMenu(false);
                    setArmoryInitialTab('tables');
                    setShowArmory(true);
                  }}
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-[#1E293B] bg-[#151F32] text-slate-100 hover:border-[#F59E0B]/60"
                >
                  <ShoppingBag className="h-3.5 w-3.5 text-sky-300" />
                  <span>{isAr ? 'متجر الطاولات' : 'Tables Shop'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowSettingsMenu(false);
                    setShowProfileModal(true);
                  }}
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-[#1E293B] bg-[#151F32] text-slate-100 hover:border-[#F59E0B]/60"
                >
                  <Award className="h-3.5 w-3.5 text-emerald-300" />
                  <span>{isAr ? 'الأوسمة' : 'Medallions'}</span>
                </button>
                {variant === 'trick' && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowSettingsMenu(false);
                      setShowStagePicker(true);
                    }}
                    className="col-span-2 inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25"
                  >
                    <Grid3X3 className="h-3.5 w-3.5" />
                    <span className="tabular-nums">
                      {isAr ? `اختيار المرحلة (${completedTrickCount}/150)` : `Stages (${completedTrickCount}/150)`}
                    </span>
                  </button>
                )}
                {profile.pendingBoxes.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowSettingsMenu(false);
                      setOpeningBox(profile.pendingBoxes[0]);
                    }}
                    className="col-span-2 inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-[#F59E0B]/60 bg-[#F59E0B]/20 text-amber-100"
                  >
                    <Gift className="h-3.5 w-3.5 text-[#F59E0B]" />
                    <span className="tabular-nums">
                      {isAr
                        ? `افتح صندوق الفوز (${profile.pendingBoxes.length})`
                        : `Open Victory Box (${profile.pendingBoxes.length})`}
                    </span>
                  </button>
                )}
              </div>

              {/* 4 Modes Switcher */}
              <div className="space-y-1.5">
                <p className="text-[10px] font-extrabold tracking-wide text-slate-400">
                  {isAr ? 'نمط اللعب' : 'GAME MODE'}
                </p>
                <div className="grid grid-cols-2 gap-1.5 text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => handleSelectVariant('8ball')}
                    className={`rounded-xl border py-2 transition ${
                      variant === '8ball'
                        ? 'border-amber-300 bg-amber-400 text-slate-950'
                        : 'border-slate-700/70 bg-slate-900 text-slate-200 hover:border-amber-400/40'
                    }`}
                  >
                    8-Ball
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectVariant('9ball')}
                    className={`rounded-xl border py-2 transition ${
                      variant === '9ball'
                        ? 'border-sky-300 bg-sky-400 text-slate-950'
                        : 'border-slate-700/70 bg-slate-900 text-slate-200 hover:border-sky-400/40'
                    }`}
                  >
                    9-Ball
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectVariant('blitz')}
                    className={`inline-flex items-center justify-center gap-1 rounded-xl border py-2 transition ${
                      variant === 'blitz'
                        ? 'border-orange-300 bg-orange-400 text-slate-950'
                        : 'border-slate-700/70 bg-slate-900 text-slate-200 hover:border-orange-400/40'
                    }`}
                  >
                    <Flame className="h-3.5 w-3.5" />
                    <span>{isAr ? 'بليتز 60ث' : 'Blitz 60s'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectVariant('trick')}
                    className={`rounded-xl border py-2 transition ${
                      variant === 'trick'
                        ? 'border-emerald-300 bg-emerald-400 text-slate-950'
                        : 'border-slate-700/70 bg-slate-900 text-slate-200 hover:border-emerald-400/40'
                    }`}
                  >
                    {isAr ? '150 مرحلة' : '150 Stages'}
                  </button>
                </div>
              </div>

              {/* Opponent Selection (8-Ball / 9-Ball) */}
              {variant !== 'trick' && variant !== 'blitz' && (
                <div className="space-y-1.5">
                  <p className="text-[10px] font-extrabold tracking-wide text-slate-400">
                    {isAr ? 'المنافس' : 'OPPONENT'}
                  </p>
                  <div className="grid grid-cols-3 gap-1.5 text-[11px] font-bold">
                    <button
                      type="button"
                      onClick={() => handleSelectOpponent('ai')}
                      className={`inline-flex items-center justify-center gap-1 rounded-xl border py-2 ${
                        opponentMode === 'ai'
                          ? 'border-amber-400/60 bg-amber-500/20 text-amber-100'
                          : 'border-slate-700/70 bg-slate-900 text-slate-300'
                      }`}
                    >
                      <Bot className="h-3.5 w-3.5" />
                      <span>{isAr ? 'ذكاء' : 'AI'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelectOpponent('local2p')}
                      className={`inline-flex items-center justify-center gap-1 rounded-xl border py-2 ${
                        opponentMode === 'local2p'
                          ? 'border-sky-400/60 bg-sky-500/20 text-sky-100'
                          : 'border-slate-700/70 bg-slate-900 text-slate-300'
                      }`}
                    >
                      <Users className="h-3.5 w-3.5" />
                      <span>{isAr ? 'لاعبان' : '2P'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelectOpponent('online')}
                      className={`inline-flex items-center justify-center gap-1 rounded-xl border py-2 ${
                        opponentMode === 'online'
                          ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-100'
                          : 'border-slate-700/70 bg-slate-900 text-slate-300'
                      }`}
                    >
                      <Globe className="h-3.5 w-3.5" />
                      <span>{isAr ? 'أونلاين' : 'Online'}</span>
                    </button>
                  </div>
                  {opponentMode === 'ai' && (
                    <div className="flex items-center justify-between gap-2 pt-1 text-[11px] font-bold">
                      <span className="text-slate-400">{isAr ? 'مستوى الصعوبة' : 'AI Level'}</span>
                      <select
                        aria-label={isAr ? 'مستوى الذكاء الاصطناعي' : 'AI Difficulty'}
                        value={difficulty}
                        onChange={(e) => setDifficulty(e.target.value as AiDifficulty)}
                        className="h-8 rounded-lg border border-slate-700 bg-slate-900 px-2.5 text-xs text-slate-100"
                      >
                        <option value="easy">{isAr ? 'سهل' : 'Easy'}</option>
                        <option value="medium">{isAr ? 'متوسط' : 'Medium'}</option>
                        <option value="hard">{isAr ? 'محترف' : 'Pro'}</option>
                      </select>
                    </div>
                  )}
                </div>
              )}

              {/* World Civilizations Trophy Arenas Selector */}
              {variant !== 'trick' && variant !== 'blitz' && (
                <div className="space-y-1.5">
                  <p className="text-[10px] font-extrabold tracking-wide text-slate-400">
                    {isAr ? 'كؤوس حضارات العالم (تُفتح بالتسلسل)' : 'WORLD CIVILIZATIONS TROPHIES (SEQUENTIAL)'}
                  </p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {POOL_ARENAS.map((arena) => {
                      const arenaWins = profile.arenaWins || {};
                      const unlocked = isArenaUnlocked(arena.id, arenaWins);
                      const earned = isTrophyEarned(arena.id, arenaWins);
                      const winsHere = Math.min(arena.requiredWins, arenaWins[arena.id] ?? 0);
                      const pct = Math.min(100, Math.round((winsHere / arena.requiredWins) * 100));
                      const selected = selectedArenaId === arena.id;
                      return (
                        <button
                          key={arena.id}
                          type="button"
                          onClick={() => handleSelectArena(arena.id)}
                          className={`rounded-xl border px-2.5 py-2 text-start transition ${
                            selected
                              ? 'border-[#F59E0B] bg-[#F59E0B]/15'
                              : !unlocked
                                ? 'border-[#1E293B] bg-[#0B1120] opacity-55'
                                : 'border-[#1E293B] bg-[#151F32] hover:border-[#F59E0B]/50'
                          }`}
                        >
                          <div className="flex items-center gap-1.5">
                            <PoolTrophySvg
                              arenaId={arena.id}
                              unlocked={unlocked}
                              earned={earned}
                              className="h-7 w-7"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="truncate text-[11px] font-black text-slate-100">
                                {isAr ? arena.nameAr : arena.nameEn}
                              </div>
                              <div className="text-[9px] font-bold text-slate-400">
                                {!unlocked
                                  ? isAr
                                    ? 'مقفلة'
                                    : 'Locked'
                                  : earned
                                    ? isAr
                                      ? 'الكأس مُكتسب'
                                      : 'Trophy Won'
                                    : getDifficultyLabel(arena.aiDifficulty, isAr)}
                              </div>
                            </div>
                          </div>
                          <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-[#0B1120]">
                            <div
                              className="h-full rounded-full"
                              style={{
                                width: `${pct}%`,
                                backgroundColor: earned ? '#F59E0B' : arena.accentColor,
                              }}
                            />
                          </div>
                          <div className="mt-1 flex items-center justify-between text-[9px] font-bold tabular-nums">
                            <span className="text-slate-300">
                              {winsHere}/{arena.requiredWins}
                            </span>
                            <span className="text-[#F59E0B]">
                              🏆 {arena.prizePot.toLocaleString()}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Utility Controls Row */}
              <div className="grid grid-cols-2 gap-1.5 border-t border-white/10 pt-3 text-xs font-bold">
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>{isAr ? 'إعادة الجولة' : 'Reset'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMuted((m) => !m)}
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800"
                >
                  {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                  <span>{muted ? (isAr ? 'تشغيل الصوت' : 'Unmute') : (isAr ? 'كتم الصوت' : 'Mute')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const next = controlSide === 'left' ? 'right' : 'left';
                    setControlSide(next);
                    try {
                      window.localStorage.setItem('juzoor_pool_hand_side', next);
                    } catch {
                      // ignore
                    }
                  }}
                  className="inline-flex h-9 items-center justify-center gap-1 rounded-xl border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800"
                >
                  <span>⇄ {isAr ? 'شريط القوة' : 'Power Bar'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowSettingsMenu(false);
                    setShowHowToPlay(true);
                  }}
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>{isAr ? 'الدليل' : 'Guide'}</span>
                </button>
              </div>

              <div className="flex items-center justify-between gap-2 pt-0.5">
                <CopyInviteLinkButton
                  lang={lang}
                  gameId="pool"
                  roomCode={opponentMode === 'online' ? mp.roomCode : null}
                  compact
                  className="h-9 flex-1 rounded-xl"
                />
                <UnifiedFullscreenButton
                  lang={lang}
                  isFullscreen={standalone ? fs.isNative : fullscreen}
                  mode={fs.mode}
                  supportsNative={fs.supportsNative}
                  onClick={toggleFullscreen}
                  variant="cyan"
                  className="h-9 px-3"
                />
              </div>

              <button
                type="button"
                onClick={() => {
                  setShowSettingsMenu(false);
                  setShowLaunchModal(true);
                }}
                className="flex h-9 w-full items-center justify-center gap-1.5 rounded-xl border border-amber-400/35 bg-amber-500/10 text-xs font-bold text-amber-200 hover:bg-amber-500/20"
              >
                <Trophy className="h-3.5 w-3.5" />
                <span>{isAr ? 'القائمة الرئيسية للبطولة' : 'Main Championship Hub'}</span>
              </button>
            </div>
          </>
        )}

        {/* Top Competitive HUD Strip (Player Avatars + Quick Chat Bubbles OR Blitz 60s OR Trick Stage) */}
        <div className="relative grid w-full max-w-[1260px] shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-1.5 sm:gap-2">
          {variant === 'blitz' ? (
            <div className="col-span-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-orange-400/40 bg-slate-950/85 px-3 py-1.5 text-xs">
              <div className="flex items-center gap-2.5">
                <div
                  className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-sm font-black tabular-nums ${
                    blitzTimeLeft <= 10
                      ? 'animate-pulse bg-red-500/25 text-red-300 ring-1 ring-red-400/60'
                      : 'bg-orange-500/20 text-orange-200 ring-1 ring-orange-400/40'
                  }`}
                >
                  <Timer className="h-4 w-4" />
                  <span>{blitzTimeLeft}s</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-[10px] font-bold text-slate-400">{isAr ? 'النقاط' : 'SCORE'}</span>
                  <span className="text-sm font-black tabular-nums text-amber-200">{blitzScore}</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-[10px] font-bold text-slate-400">{isAr ? 'الكرات' : 'POTS'}</span>
                  <span className="text-sm font-black tabular-nums text-emerald-300">{blitzPots}</span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {getBlitzMultiplier(blitzCombo) > 1 && (
                  <span className="inline-flex items-center gap-1 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-2.5 py-1 text-xs font-black text-slate-950 shadow-lg shadow-orange-500/30">
                    <Flame className="h-3.5 w-3.5" />
                    x{getBlitzMultiplier(blitzCombo)}
                  </span>
                )}
                <div className="rounded-xl border border-white/10 bg-slate-900/90 px-2.5 py-1 text-[10px] font-bold tabular-nums text-slate-300">
                  {isAr ? `الأفضل: ${blitzBest.bestScore}` : `Best: ${blitzBest.bestScore}`}
                </div>
              </div>
            </div>
          ) : variant !== 'trick' ? (
            <>
              <div className="relative min-w-0">
                <TurnAvatarRing
                  active={turn === 1 && !winner && !anyModalOpen}
                  timeLeft={turnTimeLeft}
                  label={opponentMode === 'local2p' ? (isAr ? 'اللاعب 1' : 'Player 1') : isAr ? 'أنت (اللاعب 1)' : 'You (P1)'}
                  sublabel={groupLabel(groups[1])}
                  initials="P1"
                  accent="gold"
                  rankBadge={{label: isAr ? rankInfo.labelAr : rankInfo.labelEn, color: rankInfo.color}}
                  pocketedIds={p1Pocketed}
                  onAvatarClick={() => setShowProfileModal(true)}
                />
                {p1Bubble && (
                  <div className="pointer-events-none absolute -bottom-8 left-2 z-30 flex items-center gap-1 whitespace-nowrap rounded-2xl border border-amber-300/60 bg-slate-950/95 px-2.5 py-1 text-xs font-black text-amber-100 shadow-xl">
                    <span>{p1Bubble.emoji}</span>
                    <span>{p1Bubble.text}</span>
                  </div>
                )}
              </div>

              <div className="flex flex-col items-center justify-center px-1 text-center">
                <div className="rounded-xl border border-amber-400/25 bg-slate-950/85 px-2.5 py-0.5 text-[10px] font-black tabular-nums text-amber-300">
                  {opponentMode === 'local2p' ? formatClock(matchClockSec) : `🏆 ${activeArena.prizePot}`}
                </div>
                {mustCallPocket && (
                  <span className="mt-1 whitespace-nowrap rounded-lg bg-amber-400/20 px-2 py-0.5 text-[10px] font-bold text-amber-200">
                    {calledPocketObj
                      ? isAr
                        ? `الجيب: ${calledPocketObj.labelAr}`
                        : `Called: ${calledPocketObj.labelEn}`
                      : isAr
                        ? 'حدّد جيب 8-Ball'
                        : 'Call 8-Ball pocket'}
                  </span>
                )}
              </div>

              <div className="relative min-w-0">
                <TurnAvatarRing
                  active={turn === 2 && !winner && !anyModalOpen}
                  timeLeft={turnTimeLeft}
                  label={
                    opponentMode === 'ai'
                      ? isAr
                        ? 'الذكاء الاصطناعي'
                        : 'AI Opponent'
                      : opponentMode === 'local2p'
                        ? isAr
                          ? 'اللاعب 2'
                          : 'Player 2'
                        : mp.opponentName || (isAr ? 'الخصم' : 'Opponent')
                  }
                  sublabel={groupLabel(groups[2])}
                  initials={opponentMode === 'ai' ? 'AI' : 'P2'}
                  accent="sky"
                  alignRight
                  connectionStatus={
                    opponentMode === 'online'
                      ? mp.status === 'opponent_left' || mp.status === 'error'
                        ? 'disconnected'
                        : mp.status === 'connected' && (turn !== myOnlineSeat || isShootingPhase)
                          ? 'playing'
                          : 'connected'
                      : undefined
                  }
                  connectionLabel={
                    opponentMode === 'online'
                      ? mp.status === 'opponent_left' || mp.status === 'error'
                        ? isAr
                          ? 'انقطع الاتصال'
                          : 'Disconnected'
                        : mp.status === 'connected' && (turn !== myOnlineSeat || isShootingPhase)
                          ? isAr
                            ? 'جارٍ اللعب'
                            : 'Playing'
                          : isAr
                            ? 'متصل'
                            : 'Connected'
                      : undefined
                  }
                  pocketedIds={p2Pocketed}
                />
                {opponentMode === 'online' && mp.opponentName && (() => {
                  const oppName = mp.opponentName;
                  const alreadyFriend = (profile.friends || []).some(
                    (f) => f.name.toLowerCase() === oppName.trim().toLowerCase()
                  );
                  return (
                    <div className="mt-1 flex justify-end">
                      <button
                        type="button"
                        disabled={alreadyFriend}
                        onClick={() => handleAddFriend(oppName)}
                        className={`inline-flex h-6 items-center gap-1 rounded-lg border px-2 text-[10px] font-black transition ${
                          alreadyFriend
                            ? 'cursor-default border-emerald-400/40 bg-emerald-500/15 text-emerald-300'
                            : 'border-[#F59E0B]/50 bg-[#151F32] text-[#F59E0B] hover:bg-[#F59E0B] hover:text-[#0B1120]'
                        }`}
                      >
                        {alreadyFriend ? (
                          <UserCheck className="h-3 w-3" />
                        ) : (
                          <UserPlus className="h-3 w-3" />
                        )}
                        <span>
                          {alreadyFriend
                            ? isAr
                              ? 'صديق'
                              : 'Friend'
                            : isAr
                              ? '+ إضافة صديق'
                              : '+ Add Friend'}
                        </span>
                      </button>
                    </div>
                  );
                })()}
                {p2Bubble && (
                  <div className="pointer-events-none absolute right-2 -bottom-8 z-30 flex items-center gap-1 whitespace-nowrap rounded-2xl border border-sky-300/60 bg-slate-950/95 px-2.5 py-1 text-xs font-black text-sky-100 shadow-xl">
                    <span>{p2Bubble.emoji}</span>
                    <span>{p2Bubble.text}</span>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="col-span-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-400/30 bg-slate-950/75 px-3 py-1.5 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <Target className="h-4 w-4 text-emerald-300" />
                <span className="font-bold text-slate-100">
                  {isAr ? trickData.titleAr : trickData.titleEn}
                </span>
                {trickData.tableShape !== 'rect' && (
                  <span className="rounded-lg bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-black text-amber-200">
                    {trickData.tableShape === 'L' ? (isAr ? 'طاولة L' : 'L-Table') : isAr ? '8 جيوب' : '8-Pocket'}
                  </span>
                )}
                {trickData.laserWalls.length > 0 && (
                  <span className="rounded-lg bg-cyan-500/20 px-1.5 py-0.5 text-[10px] font-black text-cyan-200">
                    {isAr ? 'ليزر عاكس' : 'Laser'}
                  </span>
                )}
                {trickData.bombBallIds.length > 0 && (
                  <span className="rounded-lg bg-orange-500/20 px-1.5 py-0.5 text-[10px] font-black text-orange-200">
                    {isAr ? '⚡ قنبلة' : '⚡ Bomb'}
                  </span>
                )}
                <span className="tabular-nums text-slate-400">
                  {isAr
                    ? `· الضربات: ${trickShotsUsed} / ${trickData.parShots + 3}`
                    : `· Shots: ${trickShotsUsed} / ${trickData.parShots + 3}`}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-semibold text-slate-400">
                  {isAr ? 'الأهداف:' : 'Targets:'}
                </span>
                {trickData.targetIds.map((id) => {
                  const done = ballsRef.current.some((b) => b.id === id && b.pocketed);
                  const st = BALL_STYLES[id] || BALL_STYLES[1];
                  return (
                    <span
                      key={id}
                      className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-[9px] font-black shadow ${
                        done ? 'opacity-30 ring-1 ring-emerald-400' : 'ring-2 ring-amber-300/70'
                      }`}
                      style={{
                        background: st.stripe
                          ? `linear-gradient(180deg,#F8FAFC 24%,${st.color} 24%,${st.color} 76%,#F8FAFC 76%)`
                          : st.color,
                        color: id === 8 ? '#FFFFFF' : '#0F172A',
                      }}
                    >
                      {id}
                    </span>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Center Stage: Maximum-Size Centered Table + Ergonomic Vertical Power Pullback Slider */}
        <div
          dir="ltr"
          className="relative flex min-h-0 w-full flex-1 flex-row items-center justify-center gap-1.5 overflow-hidden px-1 sm:gap-3 sm:px-0"
        >
          {/* Ergonomic Vertical Power Pullback Bar (in-flow on mobile so it never covers the wooden rail) */}
          <div
            className={`relative z-20 flex shrink-0 flex-col items-center justify-center gap-1 rounded-2xl border border-amber-400/30 bg-slate-950/95 px-1 py-1.5 shadow-2xl sm:gap-1.5 sm:px-1.5 sm:py-2 ${
              controlSide === 'right' ? 'order-3' : 'order-1'
            } w-11 sm:w-16`}
          >
            <button
              type="button"
              onClick={() => {
                const next = controlSide === 'left' ? 'right' : 'left';
                setControlSide(next);
                try {
                  window.localStorage.setItem('juzoor_pool_hand_side', next);
                } catch {
                  // ignore storage errors
                }
              }}
              aria-label={isAr ? 'نقل شريط القوة (يسار / يمين)' : 'Move Power Bar Side'}
              title={isAr ? 'نقل شريط القوة (يسار / يمين)' : 'Move Power Bar Side'}
              className="flex h-6 w-9 shrink-0 items-center justify-center rounded-lg border border-amber-400/35 bg-amber-500/10 text-[11px] font-black text-amber-200 hover:bg-amber-500/25 sm:h-7 sm:w-10 sm:text-xs"
            >
              ⇄
            </button>

            <span className="text-[9px] font-extrabold leading-tight text-amber-200/90 sm:text-[10px]">
              {isAr ? 'اسحب' : 'PULL'}
            </span>

            {/* Wide Vertical Pull-Back Power Meter */}
            <div
              onPointerDown={handlePowerPointerDown}
              onPointerMove={handlePowerPointerMove}
              onPointerUp={handlePowerPointerUp}
              onPointerCancel={handlePowerPointerUp}
              title={isAr ? 'اسحب للأسفل للضرب ثم اترك' : 'Pull down to charge and release to shoot'}
              className={`relative h-44 w-9 touch-none select-none overflow-hidden rounded-xl border-2 border-amber-400/45 bg-slate-900 shadow-inner sm:h-64 sm:w-12 ${
                canHumanInteract ? 'cursor-pointer' : 'opacity-45'
              }`}
            >
              <div
                className="w-full"
                style={{
                  height: `${Math.max(4, power * 100)}%`,
                  background: 'linear-gradient(to bottom, #38BDF8, #34D399, #FACC15, #F97316, #EF4444)',
                }}
              />
              <span
                className="pointer-events-none absolute right-0.5 left-0.5 h-3.5 -translate-y-1/2 rounded-md border border-amber-100 bg-gradient-to-b from-amber-200 via-amber-400 to-amber-600 shadow-lg"
                style={{top: `${Math.max(7, Math.min(93, power * 100))}%`}}
              />
              <span className="pointer-events-none absolute inset-x-0 bottom-1.5 text-center text-[9px] font-black tabular-nums text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] sm:text-[10px]">
                {Math.round(power * 100)}%
              </span>
            </div>

            <button
              type="button"
              disabled={!canHumanInteract}
              onClick={() => fireCurrentShot(powerRef.current > 0.12 ? powerRef.current : 0.72)}
              aria-label={isAr ? 'اضرب!' : 'SHOOT'}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-b from-amber-300 to-amber-500 text-[10px] font-black text-slate-950 shadow-lg shadow-amber-500/25 transition hover:brightness-110 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 sm:h-10 sm:w-12 sm:text-[11px]"
            >
              {isAr ? 'اضرب' : 'HIT'}
            </button>
          </div>

          {/* Centered Maximum-Size Canvas Table (untransformed canvasBoxRef wrapper for exact 3D inverse un-projection) */}
          <div
            ref={arenaWrapRef}
            className={`relative flex h-full min-h-0 min-w-0 flex-1 items-center justify-center overflow-hidden px-0.5 sm:px-0 ${
              controlSide === 'right' ? 'order-1' : 'order-2'
            }`}
          >
            <div
              ref={canvasBoxRef}
              className={`relative flex items-center justify-center ${
                isPortrait
                  ? 'aspect-[560/1000] h-auto max-h-full w-full max-w-full sm:h-full sm:w-auto'
                  : 'aspect-[1000/560] h-auto max-h-full w-full max-w-[1440px]'
              }`}
            >
              <canvas
                ref={canvasRef}
                onPointerDown={handleCanvasPointerDown}
                onPointerMove={handleCanvasPointerMove}
                onPointerUp={handleCanvasPointerUp}
                onPointerCancel={handleCanvasPointerUp}
                className={`h-full w-full touch-none overscroll-none select-none rounded-3xl shadow-[0_14px_30px_rgba(0,0,0,0.55)] will-change-transform ${
                  canHumanInteract
                    ? ballInHand
                      ? 'cursor-grab active:cursor-grabbing'
                      : 'cursor-crosshair'
                    : 'cursor-default'
                }`}
              />
              {/* Static Lightweight Minimalist SVG Watermark (zero blend mode, zero per-frame recalculation) */}
              <PoolFeltLogo color={feltLogoColor} />
            </div>



            {/* Royal Match Banner — Centered 2-Second Group Assignment Banner */}
            {royalGroupBanner && !isReplaying && (
              <div
                dir={isAr ? 'rtl' : 'ltr'}
                className="animate-royal-banner pointer-events-none absolute top-1/2 left-1/2 z-30 flex items-center gap-3 rounded-2xl border-2 border-amber-400/80 bg-gradient-to-b from-[#0D2554]/92 via-[#081736]/94 to-[#050E24]/95 px-5 py-3 shadow-[0_14px_44px_rgba(0,0,0,0.85),0_0_28px_rgba(251,191,36,0.3)] backdrop-blur-md sm:px-7 sm:py-3.5"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-amber-300/60 bg-amber-400/15 text-amber-300">
                  <Crown className="h-5 w-5" />
                </div>
                <div className="flex items-center gap-2.5">
                  <span
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-black text-slate-950 shadow-md ring-2 ring-amber-300/80"
                    style={{
                      background:
                        royalGroupBanner.group === 'stripe'
                          ? 'linear-gradient(180deg, #F8FAFC 24%, #EAB308 24%, #EAB308 76%, #F8FAFC 76%)'
                          : 'radial-gradient(circle at 30% 25%, #FEF08A 0%, #EAB308 60%, #854D0E 115%)',
                    }}
                  >
                    <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-white/95 text-[8px] font-black text-slate-950">
                      {royalGroupBanner.group === 'stripe' ? '9' : '1'}
                    </span>
                  </span>
                  <div className="flex flex-col">
                    <span className="text-[10px] font-extrabold tracking-widest text-amber-300/90 uppercase">
                      JuzoorPlay Royal Table
                    </span>
                    <span className="whitespace-nowrap text-sm font-black text-white sm:text-base">
                      {opponentMode === 'local2p'
                        ? isAr
                          ? royalGroupBanner.group === 'solid'
                            ? `اللاعب ${royalGroupBanner.playerNum}: الكرات الكاملة (Solids)`
                            : `اللاعب ${royalGroupBanner.playerNum}: الكرات المخططة (Stripes)`
                          : royalGroupBanner.group === 'solid'
                            ? `Player ${royalGroupBanner.playerNum}: Solids (1–7)`
                            : `Player ${royalGroupBanner.playerNum}: Stripes (9–15)`
                        : isAr
                          ? royalGroupBanner.group === 'solid'
                            ? 'أنت الكرات الكاملة (Solids)'
                            : 'أنت الكرات المخططة (Stripes)'
                          : royalGroupBanner.group === 'solid'
                            ? 'You are Solids (1–7)'
                            : 'You are Stripes (9–15)'}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Daily Login Bonus Notification Toast */}
            {dailyBonusBanner !== null && !isReplaying && (
              <div className="pointer-events-none absolute top-3 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-2xl border border-amber-300/80 bg-gradient-to-r from-amber-500/95 via-yellow-400/95 to-amber-500/95 px-4 py-2 text-xs font-black text-slate-950 shadow-[0_10px_32px_rgba(251,191,36,0.45)]">
                <span>🎁</span>
                <span>
                  {isAr
                    ? `مكافأة الدخول اليومية: +${dailyBonusBanner} توكن!`
                    : `Daily Login Bonus: +${dailyBonusBanner} Tokens!`}
                </span>
              </div>
            )}

            {/* Floating Golden Pro Shot Callout Badge */}
            {statusBanner && !isReplaying && dailyBonusBanner === null && (
              <div className="pointer-events-none absolute top-3 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-2xl border border-amber-300/65 bg-gradient-to-b from-slate-900/95 to-slate-950/95 px-4 py-1.5 text-xs font-black tracking-wide text-amber-200 shadow-[0_8px_28px_rgba(251,191,36,0.28)] backdrop-blur-md">
                {statusBanner}
              </div>
            )}

            {/* Ball-in-Hand Subtle Helper Badge */}
            {ballInHand && canHumanInteract && !statusBanner && !isReplaying && (
              <div className="pointer-events-none absolute bottom-3 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-xl border border-emerald-400/50 bg-emerald-950/85 px-3 py-1 text-[11px] font-bold text-emerald-200 shadow-lg">
                {isAr ? 'اسحب الكرة البيضاء وضعها في المكان المناسب' : 'Drag cue ball anywhere on the table'}
              </div>
            )}

            {/* Slow-Mo Replay Button (Optional on 2+ pot combo or Victory) */}
            {canReplay && !isReplaying && !winner && !trickResult && (
              <button
                type="button"
                onClick={startSlowMoReplay}
                className="absolute right-3 bottom-3 z-20 inline-flex h-10 items-center gap-1.5 rounded-xl border border-amber-300/60 bg-slate-950/90 px-3 text-xs font-bold text-amber-200 shadow-xl backdrop-blur-md transition hover:bg-amber-400 hover:text-slate-950"
              >
                <Film className="h-4 w-4" />
                <span>{isAr ? 'إعادة بطيئة' : 'Slow-Mo Replay'}</span>
              </button>
            )}

            {/* Active Slow-Mo Replay Overlay */}
            {isReplaying && (
              <div className="absolute inset-x-4 top-3 z-30 flex items-center justify-between">
                <div className="inline-flex items-center gap-2 rounded-xl border border-amber-400/60 bg-slate-950/90 px-3 py-1.5 text-xs font-black tracking-wide text-amber-300 shadow-xl">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span className="tabular-nums">0.32× SLOW-MO</span>
                </div>
                <button
                  type="button"
                  onClick={skipReplay}
                  className="inline-flex h-9 items-center gap-1 rounded-xl border border-slate-600 bg-slate-950/90 px-3 text-xs font-bold text-slate-100 hover:bg-slate-800"
                >
                  <SkipForward className="h-3.5 w-3.5" />
                  <span>{isAr ? 'تخطي' : 'Skip'}</span>
                </button>
              </div>
            )}
          </div>

          {/* Side Crystal Ball Rack — Translucent Channel on the Right Side of the Table */}
          <div
            className={`flex h-full shrink-0 items-center justify-center ${
              controlSide === 'right' ? 'order-2' : 'order-3'
            }`}
          >
            <CrystalBallRack pocketedIds={rackBalls} isAr={isAr} />
          </div>
        </div>

        {/* Launch Mode Selector Overlay */}
        {showLaunchModal && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center bg-[#0B1120]/90 p-3 backdrop-blur-md sm:p-5">
            <div className="max-h-[92dvh] w-full max-w-2xl space-y-4 overflow-y-auto overscroll-contain touch-pan-y rounded-3xl border border-[#1E293B] bg-[#0B1120] p-5 shadow-2xl sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-xl font-black tracking-tight text-white sm:text-2xl">
                    J Pool Pro
                  </h2>
                  <p className="mt-1 text-xs text-slate-400 sm:text-sm">
                    {isAr
                      ? 'اختر وضع اللعب وابدأ التحدي'
                      : 'Choose your mode and start playing'}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <CopyInviteLinkButton
                    lang={lang}
                    gameId="pool"
                    roomCode={opponentMode === 'online' ? mp.roomCode : null}
                    compact
                    className="h-9 rounded-xl"
                  />
                  <UnifiedFullscreenButton
                    lang={lang}
                    isFullscreen={standalone ? fs.isNative : fullscreen}
                    mode={fs.mode}
                    supportsNative={fs.supportsNative}
                    onClick={toggleFullscreen}
                    variant="subtle"
                    compact
                  />
                  <button
                    type="button"
                    onClick={() => setShowLaunchModal(false)}
                    aria-label={isAr ? 'إغلاق' : 'Close'}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#1E293B] bg-[#151F32] text-slate-300 hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Prominent Resume Match CTA when saved match exists */}
              {savedMatch && (
                <button
                  type="button"
                  onClick={handleResumeSavedMatch}
                  className="flex w-full items-center justify-between gap-3 rounded-2xl bg-[#F59E0B] px-4 py-3 text-start text-[#0B1120] shadow-lg transition hover:bg-[#FBBF24] active:scale-[0.99]"
                >
                  <div className="flex items-center gap-2.5">
                    <RotateCcw className="h-5 w-5 shrink-0" />
                    <div>
                      <span className="block text-sm font-black sm:text-base">
                        {isAr ? 'استكمال المباراة السابقة' : 'Resume Previous Match'}
                      </span>
                      <span className="block text-[11px] font-bold opacity-85">
                        {savedMatch.variant === '8ball'
                          ? isAr ? 'بطولة 8-Ball' : '8-Ball Pro'
                          : savedMatch.variant === '9ball'
                            ? isAr ? 'ساحة 9-Ball' : '9-Ball Speed'
                            : savedMatch.variant === 'blitz'
                              ? isAr ? 'بليتز 60 ثانية' : 'Blitz 60s'
                              : isAr ? `مرحلة المهارات #${savedMatch.trickStageNum}` : `Trickshot #${savedMatch.trickStageNum}`}
                        {' · '}
                        {formatClock(savedMatch.matchClockSec)}
                      </span>
                    </div>
                  </div>
                  <Play className="h-5 w-5 shrink-0 fill-current" />
                </button>
              )}

              {/* 4 Global Mode Cards (2x2 Grid) */}
              <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                <button
                  type="button"
                  onClick={() => handleSelectVariant('8ball')}
                  className="group flex flex-col justify-between rounded-2xl border border-[#1E293B] bg-[#151F32] p-3.5 text-start transition hover:border-[#F59E0B]"
                >
                  <div>
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0B1120] text-base font-black text-[#F59E0B] ring-1 ring-[#F59E0B]/40">
                      8
                    </div>
                    <h4 className="mt-2.5 text-xs font-black text-white sm:text-sm">
                      {isAr ? 'بطولة 8-Ball' : '8-Ball Pro'}
                    </h4>
                    <p className="mt-0.5 text-[10px] leading-relaxed text-slate-400 sm:text-[11px]">
                      {isAr
                        ? 'كاملة ضد مخططة مع تحديد جيب 8-Ball للفوز.'
                        : 'Solids vs. Stripes with call-pocket 8-ball.'}
                    </p>
                  </div>
                  <div className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg bg-[#F59E0B] px-3 py-1 text-[11px] font-black text-[#0B1120] group-hover:bg-[#FBBF24]">
                    <Play className="h-3 w-3 fill-current" />
                    <span>{isAr ? 'العب الآن' : 'Play'}</span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectVariant('9ball')}
                  className="group flex flex-col justify-between rounded-2xl border border-[#1E293B] bg-[#151F32] p-3.5 text-start transition hover:border-[#F59E0B]"
                >
                  <div>
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F59E0B] text-base font-black text-[#0B1120]">
                      9
                    </div>
                    <h4 className="mt-2.5 text-xs font-black text-white sm:text-sm">
                      {isAr ? 'ساحة 9-Ball' : '9-Ball Speed'}
                    </h4>
                    <p className="mt-0.5 text-[10px] leading-relaxed text-slate-400 sm:text-[11px]">
                      {isAr
                        ? 'أقل كرة رقماً أولاً؛ إدخال 9 يحسم الفوز.'
                        : 'Hit lowest ball first; sink the 9 to win.'}
                    </p>
                  </div>
                  <div className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg bg-[#F59E0B] px-3 py-1 text-[11px] font-black text-[#0B1120] group-hover:bg-[#FBBF24]">
                    <Zap className="h-3 w-3" />
                    <span>{isAr ? 'انطلق' : 'Start'}</span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectVariant('blitz')}
                  className="group flex flex-col justify-between rounded-2xl border border-[#1E293B] bg-[#151F32] p-3.5 text-start transition hover:border-[#F59E0B]"
                >
                  <div>
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0B1120] text-[#F59E0B] ring-1 ring-[#F59E0B]/40">
                      <Timer className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <h4 className="mt-2.5 text-xs font-black text-white sm:text-sm">
                      {isAr ? 'بليتز 60 ثانية' : 'Blitz 60s'}
                    </h4>
                    <p className="mt-0.5 text-[10px] leading-relaxed text-slate-400 sm:text-[11px]">
                      {isAr
                        ? 'كومبو x5 و+2ث لكل كرة! حطّم الرقم القياسي.'
                        : 'x5 combos & +2s per pot! Beat your record.'}
                    </p>
                  </div>
                  <div className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-bold text-[#F59E0B] tabular-nums">
                    <Flame className="h-3 w-3" aria-hidden="true" />
                    <span>{isAr ? `أفضل: ${blitzBest.bestScore}` : `Best: ${blitzBest.bestScore}`}</span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectVariant('trick')}
                  className="group flex flex-col justify-between rounded-2xl border border-[#1E293B] bg-[#151F32] p-3.5 text-start transition hover:border-[#F59E0B]"
                >
                  <div>
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0B1120] text-emerald-300 ring-1 ring-emerald-400/40">
                      <Trophy className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <h4 className="mt-2.5 text-xs font-black text-white sm:text-sm">
                      {isAr ? '150 مرحلة وتحدي' : '150 Trickshots'}
                    </h4>
                    <p className="mt-0.5 text-[10px] leading-relaxed text-slate-400 sm:text-[11px]">
                      {isAr
                        ? 'طاولات L، 8 جيوب، ليزر عاكس وقنابل بلازما!'
                        : 'L-tables, 8 pockets, lasers & bomb balls!'}
                    </p>
                  </div>
                  <div className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-bold text-emerald-300 tabular-nums">
                    <Star className="h-3 w-3 fill-current" aria-hidden="true" />
                    <span>{completedTrickCount}/150</span>
                    {isAr ? <ArrowLeft className="h-3 w-3" /> : <ArrowRight className="h-3 w-3" />}
                  </div>
                </button>
              </div>

              {/* Tiered City Arenas Strip with Scroll Arrows (100% Free Entry) */}
              <div className="space-y-2 border-t border-[#1E293B] pt-3">
                <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                  <span className="truncate text-slate-300">
                    {isAr ? '🏆 اختر الصالة (دخول مجاني 100% + صندوق فوز)' : '🏆 Select Arena (100% Free Entry + Victory Box)'}
                  </span>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="tabular-nums text-[#F59E0B]">
                      {isAr ? `رصيدك: ${profile.coins}` : `Coins: ${profile.coins}`}
                    </span>
                    <div className="flex items-center gap-1" dir="ltr">
                      <button
                        type="button"
                        onClick={() => scrollArenaStrip('left')}
                        aria-label={isAr ? 'تمرير لليسار' : 'Scroll arenas left'}
                        className="flex h-7 w-7 items-center justify-center rounded-full border border-[#1E293B] bg-[#151F32] text-slate-200 transition hover:border-[#F59E0B]/60 hover:text-white active:scale-95"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => scrollArenaStrip('right')}
                        aria-label={isAr ? 'تمرير لليمين' : 'Scroll arenas right'}
                        className="flex h-7 w-7 items-center justify-center rounded-full border border-[#1E293B] bg-[#151F32] text-slate-200 transition hover:border-[#F59E0B]/60 hover:text-white active:scale-95"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
                <div
                  ref={arenaStripRef}
                  className="flex gap-2 overflow-x-auto scroll-smooth py-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                >
                  {POOL_ARENAS.map((arena) => {
                    const arenaWins = profile.arenaWins || {};
                    const unlocked = isArenaUnlocked(arena.id, arenaWins);
                    const earned = isTrophyEarned(arena.id, arenaWins);
                    const winsHere = Math.min(arena.requiredWins, arenaWins[arena.id] ?? 0);
                    const pct = Math.min(100, Math.round((winsHere / arena.requiredWins) * 100));
                    const selected = selectedArenaId === arena.id;
                    return (
                      <button
                        key={arena.id}
                        type="button"
                        onClick={() => handleSelectArena(arena.id)}
                        className={`min-w-[160px] shrink-0 rounded-xl border p-2.5 text-start transition sm:min-w-[164px] ${
                          selected
                            ? 'border-[#F59E0B] bg-[#151F32] ring-2 ring-[#F59E0B]/60'
                            : !unlocked
                              ? 'border-[#1E293B] bg-[#0B1120] opacity-55'
                              : 'border-[#1E293B] bg-[#151F32] hover:border-[#F59E0B]/60'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <PoolTrophySvg
                            arenaId={arena.id}
                            unlocked={unlocked}
                            earned={earned}
                            className="h-9 w-9"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-[11px] font-black text-white">
                              {isAr ? arena.nameAr : arena.nameEn}
                            </div>
                            <div className="text-[9px] font-bold text-slate-400">
                              {!unlocked
                                ? isAr
                                  ? '🔒 مقفلة'
                                  : '🔒 Locked'
                                : earned
                                  ? isAr
                                    ? '✓ الكأس مُكتسب'
                                    : '✓ Trophy Won'
                                  : getDifficultyLabel(arena.aiDifficulty, isAr)}
                            </div>
                          </div>
                        </div>
                        <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-[#0B1120]">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{
                              width: `${pct}%`,
                              backgroundColor: earned ? '#F59E0B' : arena.accentColor,
                            }}
                          />
                        </div>
                        <div className="mt-1 flex items-center justify-between text-[10px] font-bold tabular-nums">
                          <span className="text-slate-300">
                            {isAr
                              ? `${winsHere}/${arena.requiredWins} فوز`
                              : `${winsHere}/${arena.requiredWins} wins`}
                          </span>
                          <span className="text-[#F59E0B]">
                            🏆 {arena.prizePot.toLocaleString()}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Quick Actions Footer */}
              <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[#1E293B] pt-4">
                <button
                  type="button"
                  onClick={() => setShowProfileModal(true)}
                  title={isAr ? 'بطاقة اللاعب والأوسمة' : 'Player Profile & Medallions'}
                  className="group flex items-center gap-2 rounded-xl border border-[#1E293B] bg-[#151F32] px-2.5 py-1.5 text-xs transition hover:border-[#F59E0B]/60"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#0B1120] ring-1 ring-[#F59E0B]/50">
                    <Crown className="h-3.5 w-3.5 text-[#F59E0B]" />
                  </span>
                  <span
                    className="font-bold group-hover:underline"
                    style={{color: rankInfo.color}}
                  >
                    {isAr ? rankInfo.labelAr : rankInfo.labelEn}
                  </span>
                  <span className="text-slate-600">·</span>
                  <span className="inline-flex items-center gap-1 font-bold tabular-nums text-[#F59E0B]">
                    <Coins className="h-3.5 w-3.5" />
                    {profile.coins}
                  </span>
                </button>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setArmoryInitialTab('cues');
                      setShowLaunchModal(false);
                      setShowArmory(true);
                    }}
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#F59E0B] px-3.5 text-xs font-black text-[#0B1120] transition hover:bg-[#FBBF24]"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>{isAr ? 'العصي' : 'Cues'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setArmoryInitialTab('tables');
                      setShowLaunchModal(false);
                      setShowArmory(true);
                    }}
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#1E293B] bg-[#151F32] px-3 text-xs font-bold text-[#F59E0B] hover:border-[#F59E0B]/60"
                  >
                    <Award className="h-3.5 w-3.5" />
                    <span>{isAr ? 'الطاولات' : 'Tables'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowLaunchModal(false);
                      handleSelectOpponent('local2p');
                    }}
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#1E293B] bg-[#151F32] px-3 text-xs font-bold text-slate-200 hover:border-[#F59E0B]/60"
                  >
                    <Users className="h-3.5 w-3.5 text-sky-300" />
                    <span>{isAr ? 'لاعبان (نفس الجهاز)' : '2 Players Local'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectOpponent('online')}
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#1E293B] bg-[#151F32] px-3 text-xs font-bold text-emerald-300 hover:border-emerald-400/60"
                  >
                    <Globe className="h-3.5 w-3.5" />
                    <span>{isAr ? 'تحدّي صديق أونلاين' : 'Play Friend Online'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Match Winner Overlay */}
        {winner && variant !== 'trick' && variant !== 'blitz' && (
          <div className="fixed inset-0 z-[105] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm">
            <div className="w-full max-w-sm space-y-4 rounded-3xl border border-amber-400/45 bg-[#08152E] p-6 text-center shadow-2xl">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-400/15 text-amber-300">
                <Trophy className="h-7 w-7" />
              </div>
              <div>
                <h4 className="text-xl font-black text-slate-50">
                  {opponentMode === 'online'
                    ? winner === myOnlineSeat
                      ? isAr
                        ? 'فوز بطولي مستحق!'
                        : 'Championship Victory!'
                      : isAr
                        ? 'فاز خصمك هذه الجولة'
                        : 'Opponent Won'
                    : opponentMode === 'local2p'
                      ? isAr
                        ? `فوز رائع للاعب ${winner}!`
                        : `Player ${winner} Wins!`
                      : winner === 1
                        ? isAr
                          ? 'فوز ملكي رائع!'
                          : 'Royal Victory!'
                        : isAr
                          ? 'فاز الذكاء الاصطناعي'
                          : 'AI Won This Rack'}
                </h4>
                <p className="mt-1 text-xs tabular-nums text-slate-400">
                  {isAr ? activeArena.nameAr : activeArena.nameEn} · {formatClock(matchClockSec)}
                </p>
              </div>

              {opponentMode === 'online' && mp.opponentName && (() => {
                const oppName = mp.opponentName;
                const alreadyFriend = (profile.friends || []).some(
                  (f) => f.name.toLowerCase() === oppName.trim().toLowerCase()
                );
                return (
                  <button
                    type="button"
                    disabled={alreadyFriend}
                    onClick={() => handleAddFriend(oppName)}
                    className={`mx-auto inline-flex h-8 items-center gap-1.5 rounded-xl border px-3 text-xs font-black transition ${
                      alreadyFriend
                        ? 'cursor-default border-emerald-400/40 bg-emerald-500/15 text-emerald-300'
                        : 'border-[#F59E0B]/50 bg-[#151F32] text-[#F59E0B] hover:bg-[#F59E0B] hover:text-[#0B1120]'
                    }`}
                  >
                    {alreadyFriend ? (
                      <UserCheck className="h-3.5 w-3.5" />
                    ) : (
                      <UserPlus className="h-3.5 w-3.5" />
                    )}
                    <span>
                      {alreadyFriend
                        ? isAr
                          ? `${oppName} في الأصدقاء`
                          : `${oppName} Added`
                        : isAr
                          ? `+ إضافة صديق (${oppName})`
                          : `+ Add Friend (${oppName})`}
                    </span>
                  </button>
                );
              })()}

              {lastReward && (
                <div className="flex items-center justify-center gap-3 rounded-xl border border-white/10 bg-slate-950/70 px-4 py-2 text-xs font-bold tabular-nums">
                  <span className="inline-flex items-center gap-1 text-amber-300">
                    <Coins className="h-3.5 w-3.5" />+{lastReward.coins.toLocaleString()}
                  </span>
                  <span className="inline-flex items-center gap-1 text-sky-300">
                    <Award className="h-3.5 w-3.5" />+{lastReward.xp} XP
                  </span>
                </div>
              )}

              <div className="flex flex-col gap-2">
                {lastReward?.box && (
                  <button
                    type="button"
                    onClick={() => setOpeningBox(lastReward.box!)}
                    className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 text-xs font-black text-slate-950 shadow-lg shadow-amber-500/30 transition hover:brightness-110"
                  >
                    <Gift className="h-4 w-4" />
                    <span>{isAr ? '🎁 افتح صندوق الفوز الآن!' : '🎁 Open Victory Box Now!'}</span>
                  </button>
                )}
                {canReplay && (
                  <button
                    type="button"
                    onClick={startSlowMoReplay}
                    className="flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-amber-400/45 bg-amber-500/15 text-xs font-bold text-amber-200 hover:bg-amber-500/25"
                  >
                    <Film className="h-4 w-4" />
                    <span>{isAr ? '🎬 مشاهدة الإعادة البطيئة' : '🎬 Watch Slow-Mo Replay'}</span>
                  </button>
                )}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setArmoryInitialTab('cues');
                      setShowArmory(true);
                    }}
                    className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 text-xs font-bold text-slate-200 hover:bg-slate-800"
                  >
                    <ShoppingBag className="h-3.5 w-3.5 text-amber-300" />
                    <span>{isAr ? 'المتجر' : 'Shop'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="flex h-11 flex-[1.5] items-center justify-center gap-1.5 rounded-xl bg-amber-400 text-xs font-black text-slate-950 hover:bg-amber-300"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>{isAr ? 'مباراة جديدة' : 'Play Again'}</span>
                  </button>
                </div>
                <button
                  type="button"
                  onClick={handleReturnToMainMenu}
                  className="flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-[#1E293B] bg-[#151F32] text-xs font-bold text-slate-200 transition hover:border-[#F59E0B]/50 hover:text-white"
                >
                  <Home className="h-3.5 w-3.5 text-[#F59E0B]" />
                  <span>{isAr ? 'القائمة الرئيسية' : 'Main Menu'}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Blitz 60s Survival Game Over Overlay */}
        {blitzOver && variant === 'blitz' && (
          <div className="fixed inset-0 z-[105] flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
            <div className="w-full max-w-sm space-y-4 rounded-3xl border border-orange-400/50 bg-[#120F24] p-6 text-center shadow-2xl">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-500/20 text-orange-300">
                <Flame className="h-7 w-7" />
              </div>
              <div>
                <h4 className="text-xl font-black text-orange-50">
                  {isAr ? 'انتهى وقت البليتز!' : 'Blitz Time Up!'}
                </h4>
                <p className="mt-1 text-3xl font-black tabular-nums text-amber-300">{blitzScore}</p>
                <div className="mt-2 flex items-center justify-center gap-3 text-xs font-bold tabular-nums text-slate-300">
                  <span>{isAr ? `الكرات: ${blitzPots}` : `Pots: ${blitzPots}`}</span>
                  <span>·</span>
                  <span>{isAr ? `الأفضل: ${blitzBest.bestScore}` : `Best: ${blitzBest.bestScore}`}</span>
                </div>
              </div>

              {lastReward && (
                <div className="flex items-center justify-center gap-3 rounded-xl border border-white/10 bg-slate-950/70 px-4 py-2 text-xs font-bold tabular-nums">
                  <span className="inline-flex items-center gap-1 text-amber-300">
                    <Coins className="h-3.5 w-3.5" />+{lastReward.coins}
                  </span>
                  <span className="inline-flex items-center gap-1 text-sky-300">
                    <Award className="h-3.5 w-3.5" />+{lastReward.xp} XP
                  </span>
                </div>
              )}

              <div className="flex flex-col gap-2">
                {lastReward?.box && (
                  <button
                    type="button"
                    onClick={() => setOpeningBox(lastReward.box!)}
                    className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 text-xs font-black text-slate-950 shadow-lg"
                  >
                    <Gift className="h-4 w-4" />
                    <span>{isAr ? '🎁 افتح صندوق المكافأة!' : '🎁 Open Reward Box!'}</span>
                  </button>
                )}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setArmoryInitialTab('tables');
                      setShowArmory(true);
                    }}
                    className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 text-xs font-bold text-slate-200"
                  >
                    <ShoppingBag className="h-3.5 w-3.5 text-amber-300" />
                    <span>{isAr ? 'المتجر' : 'Shop'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="flex h-11 flex-[1.5] items-center justify-center gap-1.5 rounded-xl bg-orange-400 text-xs font-black text-slate-950 hover:bg-orange-300"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>{isAr ? 'جولة جديدة' : 'Play Again'}</span>
                  </button>
                </div>
                <button
                  type="button"
                  onClick={handleReturnToMainMenu}
                  className="flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-[#1E293B] bg-[#151F32] text-xs font-bold text-slate-200 transition hover:border-orange-400/50 hover:text-white"
                >
                  <Home className="h-3.5 w-3.5 text-orange-300" />
                  <span>{isAr ? 'القائمة الرئيسية' : 'Main Menu'}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Trick-Shot Result Overlay */}
        {trickResult && variant === 'trick' && (
          <div className="fixed inset-0 z-[105] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm">
            <div className="w-full max-w-sm space-y-4 rounded-3xl border border-emerald-400/40 bg-[#0A162E] p-6 text-center shadow-2xl">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-300">
                <Target className="h-7 w-7" />
              </div>
              <div className="space-y-1">
                <h4 className="text-xl font-black text-slate-50">
                  {trickResult === 'win'
                    ? isAr
                      ? `ممتاز! اكتملت المرحلة ${trickStageNum}`
                      : `Stage ${trickStageNum} Cleared!`
                    : isAr
                      ? 'انتهت الضربات المتاحة'
                      : 'Out of Shots!'}
                </h4>
                <p className="text-xs tabular-nums text-slate-400">
                  {isAr
                    ? `الضربات: ${trickShotsUsed} · الهدف الذهبي: ${trickData.parShots}`
                    : `Shots: ${trickShotsUsed} · Par: ${trickData.parShots}`}
                </p>
              </div>
              {trickResult === 'win' && (
                <div className="flex items-center justify-center gap-2">
                  {[1, 2, 3].map((s) => {
                    const earned =
                      trickShotsUsed <= trickData.parShots
                        ? 3
                        : trickShotsUsed <= trickData.parShots + 2
                          ? 2
                          : 1;
                    return (
                      <Star
                        key={s}
                        className={`h-7 w-7 ${
                          s <= earned ? 'fill-amber-400 text-amber-300' : 'fill-slate-800 text-slate-700'
                        }`}
                      />
                    );
                  })}
                </div>
              )}
              {lastReward && (
                <div className="flex items-center justify-center gap-3 rounded-xl border border-white/10 bg-slate-950/70 px-4 py-2 text-xs font-bold tabular-nums">
                  <span className="inline-flex items-center gap-1 text-amber-300">
                    <Coins className="h-3.5 w-3.5" />+{lastReward.coins}
                  </span>
                  <span className="inline-flex items-center gap-1 text-sky-300">
                    <Award className="h-3.5 w-3.5" />+{lastReward.xp} XP
                  </span>
                </div>
              )}
              <div className="flex flex-col gap-2">
                {lastReward?.box && trickResult === 'win' && (
                  <button
                    type="button"
                    onClick={() => setOpeningBox(lastReward.box!)}
                    className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 text-xs font-black text-slate-950 shadow-lg"
                  >
                    <Gift className="h-4 w-4" />
                    <span>{isAr ? '🎁 افتح صندوق التحدي!' : '🎁 Open Stage Box!'}</span>
                  </button>
                )}
                {canReplay && trickResult === 'win' && (
                  <button
                    type="button"
                    onClick={startSlowMoReplay}
                    className="flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-amber-400/45 bg-amber-500/15 text-xs font-bold text-amber-200 hover:bg-amber-500/25"
                  >
                    <Film className="h-4 w-4" />
                    <span>{isAr ? '🎬 إعادة الضربة الحاسمة' : '🎬 Slow-Mo Final Shot'}</span>
                  </button>
                )}
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => loadTrickStage(trickStageNum)}
                    className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 text-xs font-bold text-slate-200 hover:bg-slate-800"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>{isAr ? 'إعادة' : 'Retry'}</span>
                  </button>
                  {trickResult === 'win' && (
                    <button
                      type="button"
                      onClick={() => loadTrickStage(trickStageNum < MAX_TRICK_STAGE ? trickStageNum + 1 : 1)}
                      className="flex h-11 flex-[1.5] items-center justify-center gap-1.5 rounded-xl bg-emerald-400 text-xs font-black text-slate-950 hover:bg-emerald-300"
                    >
                      <span>{isAr ? 'المرحلة التالية' : 'Next Stage'}</span>
                      {isAr ? <ArrowLeft className="h-4 w-4" /> : <ArrowRight className="h-4 w-4" />}
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={handleReturnToMainMenu}
                  className="flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-[#1E293B] bg-[#151F32] text-xs font-bold text-slate-200 transition hover:border-emerald-400/50 hover:text-white"
                >
                  <Home className="h-3.5 w-3.5 text-emerald-300" />
                  <span>{isAr ? 'القائمة الرئيسية' : 'Main Menu'}</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 150 Trick-Shot Stages Picker Modal */}
      {showStagePicker && (
        <div
          className="fixed inset-0 z-[115] flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="flex max-h-[84dvh] w-full max-w-xl flex-col overflow-hidden rounded-3xl border border-slate-700/60 bg-[#0A152C] shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
              <div>
                <h4 className="text-base font-bold text-slate-50">
                  {isAr ? 'مراحل مهارات البلياردو (1 – 150)' : 'Pool Trick-Shot Stages (1 – 150)'}
                </h4>
                <p className="text-xs tabular-nums text-slate-400">
                  {isAr ? `مُكتمل: ${completedTrickCount} من 150` : `Completed: ${completedTrickCount} of 150`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowStagePicker(false)}
                className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid grid-cols-5 gap-2 overflow-y-auto p-4 sm:grid-cols-6">
              {Array.from({length: MAX_TRICK_STAGE}).map((_, i) => {
                const n = i + 1;
                const info = poolProgress.completed[n];
                return (
                  <button
                    key={n}
                    type="button"
                    onClick={() => loadTrickStage(n)}
                    className={`flex flex-col items-center justify-center rounded-xl border py-2 text-xs font-bold tabular-nums transition ${
                      n === trickStageNum
                        ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                        : info
                          ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                          : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <span>{n}</span>
                    {info && (
                      <span className="mt-0.5 flex items-center gap-0.5">
                        {[1, 2, 3].map((s) => (
                          <span
                            key={s}
                            className={`h-1 w-1 rounded-full ${
                              s <= info.stars ? 'bg-amber-400' : 'bg-slate-700'
                            }`}
                          />
                        ))}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* 2-Tab Shop Modal (Luxury Tables & Legendary World Cues) */}
      <PoolArmoryModal
        open={showArmory}
        lang={lang}
        profile={profile}
        initialTab={armoryInitialTab}
        onSelectCue={handleSelectCue}
        onSelectTheme={handleSelectTheme}
        onUpgradeStat={handleUpgradeCueStat}
        onClose={() => setShowArmory(false)}
      />

      {/* Player Profile Card, World Civilizations Trophies & Friends Modal */}
      <PoolProfileModal
        open={showProfileModal}
        lang={lang}
        profile={profile}
        playerName={mp.playerName || (isAr ? 'لاعب JuzoorPlay' : 'JuzoorPlay Player')}
        onOpenCues={() => {
          setArmoryInitialTab('cues');
          setShowArmory(true);
        }}
        onRemoveFriend={handleRemoveFriend}
        onInviteFriend={() => {
          setShowProfileModal(false);
          handleSelectOpponent('online');
        }}
        onClose={() => setShowProfileModal(false)}
      />

      {/* Pre-Match 2.5s Dismissible VS Face-Off Overlay */}
      <PoolVsOverlay
        open={vsOverlay !== null}
        lang={lang}
        player={{
          name: mp.playerName || (isAr ? 'أنت' : 'You'),
          rankLabel: isAr ? rankInfo.labelAr : rankInfo.labelEn,
          rankColor: rankInfo.color,
          cueName: isAr
            ? CUE_SKINS[profile.equippedCue].nameAr
            : CUE_SKINS[profile.equippedCue].nameEn,
          variant: 'player',
        }}
        opponent={
          vsOverlay?.opponent ?? {
            name: isAr ? 'الخصم' : 'Opponent',
            rankLabel: isAr ? 'منافس' : 'Challenger',
            rankColor: '#38BDF8',
            cueName: isAr ? 'عصا تنين اليشم' : 'Jade Dragon Cue',
            variant: 'opponent',
          }
        }
        arenaTitleAr="ساحة النخبة"
        arenaTitleEn="Sovereign Arena"
        arenaSubtitleAr={activeArena.nameAr}
        arenaSubtitleEn={activeArena.nameEn}
        onComplete={() => setVsOverlay(null)}
      />

      {/* Animated Victory Box Reveal Modal */}
      <PoolVictoryBoxModal
        open={openingBox !== null}
        lang={lang}
        box={openingBox}
        onOpenBox={handleOpenVictoryBox}
        onClose={() => setOpeningBox(null)}
      />

      {/* Online Multiplayer Lobby Modal */}
      <MultiplayerLobbyModal
        open={showLobby}
        initialTab={lobbyTab}
        lang={lang}
        gameId="pool"
        gameTitle="J Pool Pro"
        isSupabaseReady={mp.isSupabaseReady}
        playerName={mp.playerName}
        onChangePlayerName={mp.setPlayerName}
        status={mp.status}
        roomCode={mp.roomCode}
        opponentName={mp.opponentName}
        lobbyPlayers={mp.lobbyPlayers}
        searchSecondsLeft={mp.searchSecondsLeft}
        errorMessage={mp.errorMessage}
        onOpenLobby={mp.openLobby}
        onCloseLobby={mp.closeLobby}
        onCreateRoom={mp.createPrivateRoom}
        onJoinRoom={mp.joinPrivateRoom}
        onChallengePlayer={mp.challengeLobbyPlayer}
        onStartQuickMatch={mp.startQuickMatch}
        onPlayAiInstead={() => {
          setShowLobby(false);
          handleSelectOpponent('ai');
        }}
        onLeaveRoom={mp.leaveRoom}
        onClose={() => setShowLobby(false)}
      />

      <HowToPlayModal
        open={showHowToPlay}
        gameId="pool"
        lang={lang}
        onClose={() => setShowHowToPlay(false)}
      />
    </div>
  );
}
