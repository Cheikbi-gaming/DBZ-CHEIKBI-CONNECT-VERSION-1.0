import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Coins,
  Compass,
  FolderOpen,
  LogOut,
  Music,
  Play,
  Settings,
  Shield,
  ShoppingBag,
  Sparkles,
  Swords,
  Trophy,
  User,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  CHARACTERS,
  getCharacterById,
  SHOP_EXCLUSIVE_CHARACTERS,
  STORY_CHARACTERS,
} from '../game/characters';
import { PreviewEngine } from '../game/PreviewEngine';
import { getCharacterProg } from '../game/saveSystem';
import { SHOP_ITEMS } from '../game/shopCatalog';
import { SONG_LIST, SongTrack, soundEngine } from '../game/SoundEngine';
import { STAGES } from '../game/stages';
import { SaveData, ScreenRoute } from '../game/types';

interface MainMenuProps {
  saveData: SaveData;
  onNavigate: (route: ScreenRoute) => void;
  onQuickBossRush: () => void;
  onQuickSurvival: () => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({
  saveData,
  onNavigate,
  onQuickBossRush,
  onQuickSurvival,
}) => {
  const previewRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<PreviewEngine | null>(null);
  const [heroCharId, setHeroCharId] = useState<string>('goku');
  const [heroFormIdx, setHeroFormIdx] = useState<number>(2);
  const [activeTrack, setActiveTrack] = useState<SongTrack>(
    soundEngine.getCurrentTrack() ?? 'title_theme'
  );
  const [muted, setMuted] = useState<boolean>(saveData.options.audio.muted);

  const heroChar = getCharacterById(heroCharId);
  const heroProg = getCharacterProg(saveData, heroCharId);
  const customAuraHex = heroProg.equippedAuraId
    ? SHOP_ITEMS.find((i) => i.id === heroProg.equippedAuraId)?.colorHex
    : undefined;

  useEffect(() => {
    const el = previewRef.current;
    if (!el) return;
    const engine = new PreviewEngine(
      el,
      heroCharId,
      Math.min(heroFormIdx, heroChar.forms.length - 1),
      customAuraHex,
      heroProg.equippedCostumeId
    );
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    engineRef.current?.setCharacter(
      heroCharId,
      Math.min(heroFormIdx, heroChar.forms.length - 1),
      customAuraHex,
      heroProg.equippedCostumeId
    );
  }, [heroCharId, heroFormIdx, heroChar.forms.length, customAuraHex, heroProg.equippedCostumeId]);

  const handleSelectTrack = (track: SongTrack) => {
    setActiveTrack(track);
    if (muted) {
      setMuted(false);
      soundEngine.setMuted(false);
    }
    soundEngine.selectUserTrack(track);
    soundEngine.playMenuClick();
  };

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
    if (!next) {
      soundEngine.startMusic(activeTrack);
    }
  };

  const cycleShowcaseHero = () => {
    const pool = [...saveData.unlockedStoryCharacters, ...saveData.purchasedShopCharacters];
    const idx = pool.indexOf(heroCharId);
    const nextId = pool[(idx + 1) % pool.length] ?? 'goku';
    const nextCfg = getCharacterById(nextId);
    setHeroCharId(nextId);
    setHeroFormIdx(Math.min(nextCfg.forms.length - 1, 2));
    soundEngine.playMenuClick();
  };

  const primaryModes: {
    route?: ScreenRoute;
    action?: () => void;
    title: string;
    subtitle: string;
    icon: React.ReactNode;
    accent: string;
  }[] = [
    {
      route: 'story',
      title: 'Story Mode',
      subtitle: '9 Chronological Sagas · Cutscenes & Unlocks',
      icon: <BookOpen className="w-5 h-5" />,
      accent: '#F59E0B',
    },
    {
      route: 'universe_map',
      title: 'Universe Map',
      subtitle: `Explore ${STAGES.length} Worlds & Gather 7 Dragon Balls`,
      icon: <Compass className="w-5 h-5" />,
      accent: '#06B6D4',
    },
    {
      route: 'free_setup',
      title: 'Free Battle',
      subtitle: `1v1, 3v3 & ${STAGES.length} Arenas · All ${CHARACTERS.length} Fighters Free`,
      icon: <Swords className="w-5 h-5" />,
      accent: '#38BDF8',
    },
    {
      route: 'training_setup',
      title: 'Training Mode',
      subtitle: 'Practice Combos, Infinite Ki & CPU Modes',
      icon: <Shield className="w-5 h-5" />,
      accent: '#10B981',
    },
    {
      action: onQuickBossRush,
      title: 'Boss Rush',
      subtitle: `5 Escalating Legends · Best Wave ${saveData.stats.bossRushBest}`,
      icon: <Sparkles className="w-5 h-5" />,
      accent: '#EF4444',
    },
    {
      action: onQuickSurvival,
      title: 'Survival Mode',
      subtitle: `Endurance Gauntlet · Best Wave ${saveData.stats.survivalBest}`,
      icon: <Play className="w-5 h-5" />,
      accent: '#A855F7',
    },
  ];

  const utilityNav: { route: ScreenRoute; label: string; icon: React.ReactNode }[] = [
    { route: 'shop', label: 'Shop', icon: <ShoppingBag className="w-4 h-4" /> },
    { route: 'collection', label: 'Character Collection', icon: <Users className="w-4 h-4" /> },
    { route: 'missions', label: 'Missions', icon: <Trophy className="w-4 h-4" /> },
    { route: 'profile', label: 'Player Profile', icon: <User className="w-4 h-4" /> },
    { route: 'options', label: 'Options', icon: <Settings className="w-4 h-4" /> },
    { route: 'save_load', label: 'Save and Load', icon: <FolderOpen className="w-4 h-4" /> },
    { route: 'exit', label: 'Exit Game', icon: <LogOut className="w-4 h-4" /> },
  ];

  return (
    <div
      className="relative w-full h-full overflow-y-auto overflow-x-hidden select-none bg-[#060911] text-slate-100"
      onPointerDown={() => {
        if (!muted && !soundEngine.getCurrentTrack()) {
          soundEngine.startMusic(activeTrack);
        }
      }}
    >
      {/* Atmospheric Energy Backdrop */}
      <div
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            'radial-gradient(circle at 75% 32%, rgba(245,158,11,0.16), transparent 46%), radial-gradient(circle at 22% 72%, rgba(56,189,248,0.14), transparent 52%), linear-gradient(135deg, #050811 0%, #0C1428 55%, #070A12 100%)',
        }}
      />

      <div className="relative z-10 max-w-7xl mx-auto min-h-full px-4 sm:px-8 py-6 flex flex-col justify-between gap-6">
        {/* Top Bar: Brand + Save Slot + Coins + Song Bar */}
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <p className="text-[11px] uppercase tracking-[0.26em] text-amber-400 font-semibold">
              Dragon Ball Ultimate Universe
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-white">
              DBZ CHEIKBI CONNECT
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              {saveData.playerName} · {saveData.activeTitle} · Save Slot {saveData.slotId}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Song Jukebox Control (41 Songs) */}
            <div className="flex items-center gap-2 bg-slate-900/90 border border-white/10 rounded-lg px-3 py-2">
              <Music className="w-4 h-4 text-sky-400 shrink-0" />
              <select
                aria-label="Background Song"
                value={activeTrack}
                onChange={(e) => handleSelectTrack(e.target.value as SongTrack)}
                className="bg-transparent text-xs text-slate-200 focus:outline-none cursor-pointer max-w-[190px]"
              >
                {SONG_LIST.map((t) => (
                  <option key={t.id} value={t.id} className="bg-slate-900 text-slate-100">
                    {t.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => {
                  const next = soundEngine.nextTrack();
                  setActiveTrack(next);
                  setMuted(false);
                }}
                className="px-2 py-0.5 rounded bg-sky-500/20 hover:bg-sky-500/35 text-[10px] font-semibold text-sky-300"
                title="Next Song"
              >
                Next
              </button>
              <button
                type="button"
                onClick={handleToggleMute}
                className="p-1 rounded hover:bg-white/10 text-slate-300"
                title={muted ? 'Unmute Song' : 'Mute Song'}
              >
                {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
              </button>
            </div>

            {/* Zeni Balance */}
            <div className="flex items-center gap-2 bg-slate-900/90 border border-amber-500/30 rounded-lg px-3.5 py-2">
              <Coins className="w-4 h-4 text-amber-400" />
              <span className="font-mono-num text-sm font-bold text-amber-300">
                {saveData.coins.toLocaleString()} Zeni
              </span>
            </div>
          </div>
        </header>

        {/* Center Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch flex-1">
          {/* Left Column: Primary Combat Modes + Full Menu Grid */}
          <div className="lg:col-span-7 flex flex-col gap-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {primaryModes.map((item, idx) => (
                <button
                  key={item.title}
                  type="button"
                  onClick={() => {
                    soundEngine.playMenuClick();
                    if (item.route) onNavigate(item.route);
                    else item.action?.();
                  }}
                  className={`group text-left rounded-xl border border-white/12 bg-slate-900/80 hover:bg-slate-800/90 hover:border-amber-400/50 transition-all px-4 py-4 flex items-center gap-3.5 ${
                    idx === 0
                      ? 'bg-gradient-to-r from-amber-500/15 via-slate-900/90 to-slate-900/80 border-amber-400/35'
                      : idx === 1
                      ? 'bg-gradient-to-r from-cyan-500/15 via-slate-900/90 to-slate-900/80 border-cyan-400/35'
                      : ''
                  }`}
                >
                  <div
                    className="w-11 h-11 rounded-lg flex items-center justify-center shrink-0 transition-transform group-hover:scale-105"
                    style={{
                      backgroundColor: `${item.accent}22`,
                      color: item.accent,
                      border: `1px solid ${item.accent}44`,
                    }}
                  >
                    {item.icon}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-display text-lg font-bold text-white tracking-wide">
                      {item.title}
                    </div>
                    <div className="text-xs text-slate-400 truncate">{item.subtitle}</div>
                  </div>
                </button>
              ))}
            </div>

            {/* All Requested Secondary Screens */}
            <div>
              <div className="text-[11px] uppercase tracking-[0.2em] text-slate-400 font-semibold mb-2.5">
                Universe & System Menu
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {utilityNav.map((nav) => (
                  <button
                    key={nav.route}
                    type="button"
                    onClick={() => {
                      soundEngine.playMenuClick();
                      onNavigate(nav.route);
                    }}
                    className="flex items-center gap-2.5 rounded-lg border border-white/10 bg-slate-900/75 hover:bg-slate-800 hover:border-sky-400/40 px-3.5 py-3 text-left transition-colors"
                  >
                    <span className="text-amber-400 shrink-0">{nav.icon}</span>
                    <span className="text-xs sm:text-sm font-medium text-slate-100 truncate">
                      {nav.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: Live 3D Fighter Showcase */}
          <div className="lg:col-span-5 rounded-2xl border border-white/12 bg-slate-950/75 flex flex-col overflow-hidden min-h-[340px]">
            <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
              <div>
                <div className="text-[11px] uppercase tracking-widest text-sky-400 font-semibold">
                  Active Showcase Fighter
                </div>
                <div className="font-display text-lg font-bold text-white">
                  {heroChar.name} ·{' '}
                  <span className="text-amber-400">
                    {heroChar.forms[Math.min(heroFormIdx, heroChar.forms.length - 1)].shortName}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={cycleShowcaseHero}
                className="text-xs font-medium px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-slate-100 transition-colors"
              >
                Switch Fighter
              </button>
            </div>

            <div ref={previewRef} className="relative flex-1 min-h-[260px]" />

            <div className="px-4 py-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 bg-slate-900/70 text-xs text-slate-300">
              <span>
                Lv <strong className="font-mono-num text-white">{heroProg.level}</strong> ·{' '}
                {heroChar.fightingStyle}
              </span>
              <div className="flex items-center gap-1.5 overflow-x-auto">
                {heroChar.forms.slice(0, 5).map((f, idx) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => {
                      setHeroFormIdx(idx);
                      soundEngine.playTransform();
                    }}
                    className={`px-2 py-1 rounded text-[11px] font-semibold transition-colors ${
                      Math.min(heroFormIdx, heroChar.forms.length - 1) === idx
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-white/10 text-slate-300 hover:bg-white/20'
                    }`}
                  >
                    {f.shortName}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Footer Stats Summary */}
        <footer className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400 border-t border-white/10 pt-3">
          <span>
            Story Progress:{' '}
            <strong className="font-mono-num text-slate-200">
              {saveData.completedStoryMissions.length}
            </strong>{' '}
            Missions · Story Fighters:{' '}
            <strong className="font-mono-num text-slate-200">
              {saveData.unlockedStoryCharacters.length}/{STORY_CHARACTERS.length}
            </strong>{' '}
            · Free Exclusives:{' '}
            <strong className="font-mono-num text-amber-300">
              {saveData.purchasedShopCharacters.length}/{SHOP_EXCLUSIVE_CHARACTERS.length}
            </strong>{' '}
            · Arenas: <strong className="font-mono-num text-sky-300">{STAGES.length}</strong>
          </span>
          <span>PC: WASD Fly · J/K Melee · U Ki Blast · E Charge · T Transform · 1/2 Beams</span>
        </footer>
      </div>
    </div>
  );
};
