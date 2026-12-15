import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Compass,
  Flame,
  Globe,
  Map as MapIcon,
  Sparkles,
  Swords,
  Users,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import { CHARACTERS, getCharacterById } from '../game/characters';
import { soundEngine } from '../game/SoundEngine';
import { ActiveBattleConfig, SaveData, StageId } from '../game/types';
import {
  DRAGON_BALL_NODES,
  UNIVERSE_LOCATIONS,
  UNIVERSE_SECTORS,
  UniverseLocation,
  UniverseSectorId,
} from '../game/universeMapData';
import { UniverseHudSnapshot, UniverseMapEngine } from '../game/UniverseMapEngine';
import { CharacterCasesGrid, FighterCaseEmblem, FormCasesStrip } from './CharacterCasesGrid';

interface UniverseMapScreenProps {
  saveData: SaveData;
  onBack: () => void;
  onLaunchBattle: (config: ActiveBattleConfig) => void;
  onEarnReward: (coins: number, xp: number, charId: string) => void;
}

export const UniverseMapScreen: React.FC<UniverseMapScreenProps> = ({
  saveData,
  onBack,
  onLaunchBattle,
  onEarnReward,
}) => {
  const hostRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<UniverseMapEngine | null>(null);

  const [selectedCharId, setSelectedCharId] = useState<string>('goku');
  const [hud, setHud] = useState<UniverseHudSnapshot | null>(null);
  const [showWorldMap, setShowWorldMap] = useState(false);
  const [showFighterPicker, setShowFighterPicker] = useState(false);
  const [activeSector, setActiveSector] = useState<UniverseSectorId | 'all'>('all');
  const [pickerFormIdx, setPickerFormIdx] = useState<number>(0);
  const [contextError, setContextError] = useState(false);

  const [isTouchViewport, setIsTouchViewport] = useState(false);
  const [stickOffset, setStickOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const stickOriginRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const checkTouch = () => {
      const hasTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
      setIsTouchViewport(hasTouch || window.innerWidth < 960);
    };
    checkTouch();
    window.addEventListener('resize', checkTouch);
    return () => window.removeEventListener('resize', checkTouch);
  }, []);

  const showMobilePad =
    saveData.options.controls.showMobileControls === 'always' ||
    (saveData.options.controls.showMobileControls === 'auto' && isTouchViewport);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const engine = new UniverseMapEngine({
      container: el,
      initialCharId: selectedCharId,
      initialFormIndex: 0,
      saveData,
      onHudUpdate: setHud,
      onCollectOrb: (coins, xp) => onEarnReward(coins, xp, selectedCharId),
      onCollectDragonBall: () => onEarnReward(300, 150, selectedCharId),
      onContextError: () => setContextError(true),
    });
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'KeyM') {
        setShowWorldMap((s) => !s);
      } else if (e.code === 'Escape') {
        setShowWorldMap(false);
        setShowFighterPicker(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const filteredLocations = useMemo(() => {
    if (activeSector === 'all') return UNIVERSE_LOCATIONS;
    return UNIVERSE_LOCATIONS.filter((l) => l.sector === activeSector);
  }, [activeSector]);

  const handleLandExplore = (loc: UniverseLocation) => {
    soundEngine.playTransform();
    onLaunchBattle({
      mode: 'explore',
      playerCharId: hud?.charId ?? selectedCharId,
      playerStartFormIndex: hud?.formIndex ?? 0,
      enemyCharId: loc.guardianCharId,
      enemyStartFormIndex: loc.guardianFormIndex,
      stageId: loc.stageId,
      difficulty: saveData.options.gameplay.difficulty,
    });
  };

  const handleChallengeGuardian = (loc: UniverseLocation) => {
    soundEngine.playMenuClick();
    onLaunchBattle({
      mode: 'free',
      playerCharId: hud?.charId ?? selectedCharId,
      playerStartFormIndex: hud?.formIndex ?? 0,
      enemyCharId: loc.guardianCharId,
      enemyStartFormIndex: loc.guardianFormIndex,
      stageId: loc.stageId,
      difficulty: saveData.options.gameplay.difficulty,
    });
  };

  const handleWarp = (stageId: StageId) => {
    engineRef.current?.warpToLocation(stageId);
    setShowWorldMap(false);
  };

  const handleSummonShenron = () => {
    engineRef.current?.triggerShenronWish();
    onEarnReward(2500, 1000, hud?.charId ?? selectedCharId);
  };

  const handleStickStart = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    stickOriginRef.current = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  };

  const handleStickMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!stickOriginRef.current) return;
    const maxRadius = 36;
    const dx = e.clientX - stickOriginRef.current.x;
    const dy = e.clientY - stickOriginRef.current.y;
    const len = Math.hypot(dx, dy);
    const clampedLen = Math.min(maxRadius, len);
    const angle = Math.atan2(dy, dx);
    const nx = Math.cos(angle) * (clampedLen / maxRadius);
    const ny = Math.sin(angle) * (clampedLen / maxRadius);
    setStickOffset({ x: nx * maxRadius, y: ny * maxRadius });
    const sens = saveData.options.controls.mobileSensitivity;
    engineRef.current?.setVirtualMove(
      Math.max(-1, Math.min(1, nx * sens)),
      Math.max(-1, Math.min(1, -ny * sens))
    );
  };

  const handleStickEnd = () => {
    stickOriginRef.current = null;
    setStickOffset({ x: 0, y: 0 });
    engineRef.current?.setVirtualMove(0, 0);
  };

  const nearestLoc = hud?.nearestLocation ?? null;
  const dbCount = hud?.collectedDragonBalls.length ?? 0;

  return (
    <div className="relative w-full h-[100dvh] overflow-hidden bg-[#040712] select-none">
      {/* Fullscreen 3D Cosmos Canvas */}
      <div ref={hostRef} className="w-full h-full" />

      {contextError && (
        <div className="fixed inset-0 z-50 bg-slate-950/95 flex items-center justify-center p-6 text-center">
          <div className="max-w-sm rounded-2xl border border-rose-500/40 bg-slate-900 p-5 flex flex-col gap-3">
            <h3 className="font-display text-lg font-bold text-rose-400">3D Context Interrupted</h3>
            <p className="text-xs text-slate-300">Tap Return to Menu and reopen Universe Map.</p>
            <button
              type="button"
              onClick={onBack}
              className="px-4 py-2 rounded-lg bg-amber-500 text-slate-950 font-bold text-xs"
            >
              Return to Menu
            </button>
          </div>
        </div>
      )}

      {/* HUD Overlay */}
      <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-2.5 sm:p-4">
        {/* Top Bar */}
        <div className="flex flex-wrap items-start justify-between gap-2">
          {/* Left: Back + Active Explorer + Switch */}
          <div className="pointer-events-auto flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                soundEngine.playMenuClick();
                onBack();
              }}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#080C16]/90 border border-white/15 hover:bg-slate-800 text-xs font-semibold text-white"
            >
              <ArrowLeft className="w-4 h-4" />
              Menu
            </button>

            <div className="bg-[#080C16]/90 border border-sky-400/35 rounded-xl px-3 py-1.5 flex items-center gap-2.5">
              <div>
                <div className="font-display text-xs sm:text-sm font-bold text-white leading-tight">
                  {hud?.charName ?? getCharacterById(selectedCharId).name}
                </div>
                <div className="text-[10px] sm:text-xs text-amber-300">
                  {hud?.formShortName ?? 'Base'} ·{' '}
                  <span className="font-mono-num">{hud?.speedKmh ?? 0} km/h</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowFighterPicker(true)}
                className="px-2.5 py-1 rounded-lg bg-sky-500/20 border border-sky-400/40 hover:bg-sky-500/30 text-[11px] font-semibold text-sky-200 flex items-center gap-1"
              >
                <Users className="w-3.5 h-3.5" />
                Switch
              </button>
            </div>
          </div>

          {/* Center: Dragon Ball Radar + Z-Orbs + Map Drawer */}
          <div className="pointer-events-auto flex flex-wrap items-center gap-2">
            <div className="bg-[#080C16]/90 border border-amber-400/40 rounded-xl px-3 py-1.5 flex items-center gap-2">
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5, 6, 7].map((star) => {
                  const found = hud?.collectedDragonBalls.includes(star);
                  return (
                    <span
                      key={star}
                      className={`w-4 h-4 sm:w-5 sm:h-5 rounded-full font-mono-num text-[10px] font-bold flex items-center justify-center border ${
                        found
                          ? 'bg-amber-400 text-slate-950 border-amber-200'
                          : 'bg-slate-900 text-slate-500 border-white/10'
                      }`}
                    >
                      {star}
                    </span>
                  );
                })}
              </div>
              {dbCount >= 7 && (
                <button
                  type="button"
                  onClick={handleSummonShenron}
                  className="px-2.5 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-bold text-[11px] animate-pulse"
                >
                  Summon Shenron!
                </button>
              )}
            </div>

            <div className="hidden sm:flex items-center gap-1.5 bg-[#080C16]/90 border border-white/15 rounded-xl px-3 py-1.5 text-xs font-mono-num text-sky-300">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              Orbs {hud?.zOrbsCollected ?? 0}/{hud?.zOrbsTotal ?? 48}
            </div>

            <button
              type="button"
              onClick={() => {
                soundEngine.playMenuClick();
                setShowWorldMap(true);
              }}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-xs"
            >
              <MapIcon className="w-4 h-4" />
              24 Worlds
            </button>
          </div>
        </div>

        {/* Center Announcements + Mini Cosmic Radar */}
        <div className="relative flex-1 flex flex-col items-center justify-center">
          {hud?.announcement && (
            <div
              key={hud.announcement.id}
              className="animate-flash-in text-center px-5 py-2 rounded-xl bg-[#070B14]/88 border border-white/15"
            >
              <div
                className="font-display text-lg sm:text-3xl font-bold tracking-wider"
                style={{ color: hud.announcement.color }}
              >
                {hud.announcement.title}
              </div>
              <div className="text-[11px] sm:text-xs text-slate-200">{hud.announcement.subtitle}</div>
            </div>
          )}

          {/* Compact 2D Cosmic Radar (Top-Right under header) */}
          {hud && (
            <div className="pointer-events-auto hidden md:block absolute top-3 right-0 w-36 h-36 rounded-full bg-[#060B18]/88 border border-sky-400/35 overflow-hidden">
              <div className="absolute inset-0 flex items-center justify-center opacity-20">
                <div className="w-24 h-24 rounded-full border border-sky-300" />
              </div>
              {UNIVERSE_LOCATIONS.map((loc) => {
                const rx = ((loc.position[0] - hud.playerX) / 280) * 58 + 72;
                const rz = ((loc.position[2] - hud.playerZ) / 280) * 58 + 72;
                if (rx < 6 || rx > 138 || rz < 6 || rz > 138) return null;
                return (
                  <button
                    key={loc.stageId}
                    type="button"
                    title={loc.name}
                    onClick={() => handleWarp(loc.stageId)}
                    className="absolute w-2.5 h-2.5 rounded-full -translate-x-1/2 -translate-y-1/2 hover:scale-150 transition-transform"
                    style={{
                      left: `${rx}px`,
                      top: `${rz}px`,
                      backgroundColor: loc.accentColor,
                    }}
                  />
                );
              })}
              {DRAGON_BALL_NODES.map((db) => {
                if (hud.collectedDragonBalls.includes(db.starCount)) return null;
                const rx = ((db.position[0] - hud.playerX) / 280) * 58 + 72;
                const rz = ((db.position[2] - hud.playerZ) / 280) * 58 + 72;
                if (rx < 6 || rx > 138 || rz < 6 || rz > 138) return null;
                return (
                  <div
                    key={db.starCount}
                    className="absolute w-2 h-2 rounded-full bg-amber-400 -translate-x-1/2 -translate-y-1/2"
                    style={{ left: `${rx}px`, top: `${rz}px` }}
                  />
                );
              })}
              {/* Player Center Arrow */}
              <div className="absolute left-1/2 top-1/2 w-2.5 h-2.5 rounded-full bg-white border border-sky-400 -translate-x-1/2 -translate-y-1/2" />
              <div className="absolute bottom-1.5 inset-x-0 text-center text-[9px] font-mono-num text-sky-300">
                RADAR
              </div>
            </div>
          )}

          {/* Proximity Planet Landing / Duel Card */}
          {nearestLoc && (
            <div className="pointer-events-auto mt-auto mb-2 w-full max-w-md rounded-2xl border border-sky-400/50 bg-[#080D1B]/95 p-3.5 flex flex-col gap-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-[10px] uppercase tracking-widest font-semibold text-sky-400">
                    {nearestLoc.sectorLabel} · {hud?.nearestDistance ?? 0}m
                  </div>
                  <div className="font-display text-base sm:text-lg font-bold text-white">
                    {nearestLoc.name}
                  </div>
                  <div className="text-[11px] text-slate-300">{nearestLoc.description}</div>
                </div>
                <Globe
                  className="w-6 h-6 shrink-0"
                  style={{ color: nearestLoc.accentColor }}
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleLandExplore(nearestLoc)}
                  className="py-2 px-3 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-display font-bold text-xs flex items-center justify-center gap-1.5"
                >
                  <Compass className="w-4 h-4" />
                  Explore Arena
                </button>
                <button
                  type="button"
                  onClick={() => handleChallengeGuardian(nearestLoc)}
                  className="py-2 px-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-xs flex items-center justify-center gap-1.5"
                >
                  <Swords className="w-4 h-4" />
                  Battle {getCharacterById(nearestLoc.guardianCharId).name}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Controls: Mobile Virtual Flight Stick OR Desktop Hint Strip */}
        {showMobilePad ? (
          <div className="pointer-events-auto flex items-end justify-between gap-2 pb-1">
            {/* Left Virtual Flight Stick + Ascend/Descend/Dash */}
            <div className="flex items-end gap-2">
              <div
                onPointerDown={handleStickStart}
                onPointerMove={handleStickMove}
                onPointerUp={handleStickEnd}
                onPointerCancel={handleStickEnd}
                className="relative w-24 h-24 rounded-full bg-[#080C16]/85 border-2 border-sky-400/50 touch-none flex items-center justify-center"
              >
                <div
                  className="w-10 h-10 rounded-full bg-sky-400/80 border border-white/60"
                  style={{ transform: `translate(${stickOffset.x}px, ${stickOffset.y}px)` }}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <button
                  type="button"
                  onPointerDown={() => engineRef.current?.setVirtualKey('Space', true)}
                  onPointerUp={() => engineRef.current?.setVirtualKey('Space', false)}
                  onPointerLeave={() => engineRef.current?.setVirtualKey('Space', false)}
                  className="px-2.5 py-2 rounded-lg bg-[#080C16]/88 border border-white/20 text-[11px] font-bold text-white touch-none"
                >
                  Ascend
                </button>
                <button
                  type="button"
                  onPointerDown={() => engineRef.current?.setVirtualKey('KeyC', true)}
                  onPointerUp={() => engineRef.current?.setVirtualKey('KeyC', false)}
                  onPointerLeave={() => engineRef.current?.setVirtualKey('KeyC', false)}
                  className="px-2.5 py-2 rounded-lg bg-[#080C16]/88 border border-white/20 text-[11px] font-bold text-white touch-none"
                >
                  Descend
                </button>
              </div>
            </div>

            {/* Right Touch Flight Actions */}
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onPointerDown={() => engineRef.current?.setVirtualKey('MobileDash', true)}
                onPointerUp={() => engineRef.current?.setVirtualKey('MobileDash', false)}
                onPointerLeave={() => engineRef.current?.setVirtualKey('MobileDash', false)}
                className="px-3 py-2.5 rounded-lg bg-amber-500 text-slate-950 font-bold text-xs touch-none flex items-center justify-center gap-1"
              >
                <Wind className="w-3.5 h-3.5" />
                Dash
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.fireSpaceBolt()}
                className="px-3 py-2.5 rounded-lg bg-sky-500 text-slate-950 font-bold text-xs flex items-center justify-center gap-1"
              >
                <Zap className="w-3.5 h-3.5" />
                Ki Blast
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.transformNext()}
                className="col-span-2 px-3 py-2.5 rounded-lg bg-yellow-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-1"
              >
                <Flame className="w-3.5 h-3.5" />
                Transform ({hud?.forms[(hud.formIndex + 1) % (hud.forms.length || 1)]?.shortName ?? 'Form'})
              </button>
            </div>
          </div>
        ) : (
          <div className="pointer-events-auto self-center bg-[#080C16]/90 border border-white/15 rounded-xl px-4 py-2 flex flex-wrap items-center justify-center gap-3 text-xs text-slate-300">
            <span>WASD: Fly</span>
            <span>Space / C: Up / Down</span>
            <span>Shift: Dragon Dash</span>
            <span>Drag Mouse: Look</span>
            <button
              type="button"
              onClick={() => engineRef.current?.transformNext()}
              className="px-2.5 py-1 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold flex items-center gap-1"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Transform (T)
            </button>
            <button
              type="button"
              onClick={() => engineRef.current?.fireSpaceBolt()}
              className="px-2.5 py-1 rounded bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold flex items-center gap-1"
            >
              <Zap className="w-3.5 h-3.5" />
              Ki Blast (U)
            </button>
          </div>
        )}
      </div>

      {/* 24-World Galaxy Sector Drawer Modal */}
      {showWorldMap && (
        <div className="fixed inset-0 z-40 bg-slate-950/92 flex items-center justify-center p-3 sm:p-6">
          <div className="max-w-5xl w-full max-h-[90dvh] rounded-2xl border border-sky-400/35 bg-[#0A1020] flex flex-col overflow-hidden">
            <div className="px-4 py-3.5 border-b border-white/10 flex items-center justify-between gap-3">
              <div>
                <div className="text-[10px] uppercase tracking-widest text-sky-400 font-semibold">
                  Dragon Ball Ultimate Universe
                </div>
                <h3 className="font-display text-lg sm:text-2xl font-bold text-white">
                  UNIVERSE SECTOR MAP (24 WORLDS)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowWorldMap(false)}
                className="p-2 rounded-lg bg-slate-900 border border-white/10 hover:bg-slate-800 text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-4 py-2.5 border-b border-white/10 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setActiveSector('all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                  activeSector === 'all'
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-slate-900 text-slate-300 border border-white/10'
                }`}
              >
                All Sectors (24)
              </button>
              {UNIVERSE_SECTORS.map((sec) => (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => setActiveSector(sec.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                    activeSector === sec.id
                      ? 'bg-sky-500 text-slate-950'
                      : 'bg-slate-900 text-slate-300 border border-white/10'
                  }`}
                >
                  {sec.label}
                </button>
              ))}
            </div>

            <div className="p-4 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredLocations.map((loc) => {
                const guardian = getCharacterById(loc.guardianCharId);
                return (
                  <div
                    key={loc.stageId}
                    className="rounded-xl border border-white/10 bg-slate-900/80 p-3.5 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="text-[10px] font-semibold uppercase tracking-wider"
                          style={{ color: loc.accentColor }}
                        >
                          {loc.sectorLabel}
                        </span>
                        <span
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{ backgroundColor: loc.planetColor }}
                        />
                      </div>
                      <div className="font-display text-base font-bold text-white mt-0.5">
                        {loc.name}
                      </div>
                      <p className="text-xs text-slate-400 mt-1">{loc.description}</p>
                      <div className="text-[11px] text-amber-300 mt-1.5">
                        Guardian: {guardian.name}
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleWarp(loc.stageId)}
                        className="py-1.5 px-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-[11px] font-semibold"
                      >
                        Fly Here
                      </button>
                      <button
                        type="button"
                        onClick={() => handleLandExplore(loc)}
                        className="py-1.5 px-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-[11px] font-bold"
                      >
                        Explore
                      </button>
                      <button
                        type="button"
                        onClick={() => handleChallengeGuardian(loc)}
                        className="py-1.5 px-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-bold"
                      >
                        Battle
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Free Fighter Cases Picker Modal */}
      {showFighterPicker && (
        <div className="fixed inset-0 z-40 bg-slate-950/92 flex items-center justify-center p-3 sm:p-5">
          <div className="max-w-6xl w-full max-h-[90dvh] rounded-2xl border border-amber-400/35 bg-[#0A1020] flex flex-col overflow-hidden">
            <div className="px-4 py-3.5 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-12 h-12 rounded-lg border border-amber-400/40 bg-slate-950 shrink-0 p-1">
                  <FighterCaseEmblem
                    character={getCharacterById(hud?.charId ?? selectedCharId)}
                    form={
                      getCharacterById(hud?.charId ?? selectedCharId).forms[
                        Math.min(
                          pickerFormIdx,
                          getCharacterById(hud?.charId ?? selectedCharId).forms.length - 1
                        )
                      ]
                    }
                  />
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] uppercase tracking-widest text-amber-400 font-semibold">
                    Sparking! ZERO Explorer Cases ({CHARACTERS.length} Fighters Free)
                  </div>
                  <h3 className="font-display text-base sm:text-xl font-bold text-white truncate">
                    {getCharacterById(hud?.charId ?? selectedCharId).name} · CHOOSE EXPLORER
                  </h3>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playTransform();
                    setShowFighterPicker(false);
                  }}
                  className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-xs"
                >
                  Fly Now
                </button>
                <button
                  type="button"
                  onClick={() => setShowFighterPicker(false)}
                  className="p-2 rounded-lg bg-slate-900 border border-white/10 hover:bg-slate-800 text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="px-4 py-2.5 border-b border-white/10 bg-slate-900/70">
              <div className="text-[11px] font-semibold text-slate-400 mb-1.5">
                Transformation Form Cases
              </div>
              <FormCasesStrip
                character={getCharacterById(hud?.charId ?? selectedCharId)}
                selectedFormIndex={pickerFormIdx}
                onSelectForm={(idx) => {
                  const cid = hud?.charId ?? selectedCharId;
                  setPickerFormIdx(idx);
                  engineRef.current?.setCharacter(cid, idx);
                }}
                accentTone="amber"
              />
            </div>

            <div className="p-4 overflow-y-auto">
              <CharacterCasesGrid
                characters={CHARACTERS}
                onSelectCharacter={(cid) => {
                  setSelectedCharId(cid);
                  setPickerFormIdx(0);
                  engineRef.current?.setCharacter(cid, 0);
                }}
                onSelectFormCase={(cid, idx) => {
                  setSelectedCharId(cid);
                  setPickerFormIdx(idx);
                  engineRef.current?.setCharacter(cid, idx);
                }}
                slotMarks={[
                  {
                    charId: hud?.charId ?? selectedCharId,
                    formIndex: pickerFormIdx,
                    label: 'FLY',
                    ringClass: 'border-amber-400 ring-2 ring-amber-400/70',
                    badgeBgClass: 'bg-amber-400 text-slate-950',
                  },
                ]}
                activeTargetLabel={`Active: ${getCharacterById(hud?.charId ?? selectedCharId).name}`}
                maxHeightClass="max-h-[46dvh]"
                compact
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
