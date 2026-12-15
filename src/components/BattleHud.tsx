import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Flame,
  Heart,
  HelpCircle,
  Music,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Swords,
  Volume2,
  VolumeX,
  Wind,
  Zap,
} from 'lucide-react';
import { GameEngine } from '../game/GameEngine';
import { SONG_LIST, SongTrack, soundEngine } from '../game/SoundEngine';
import { ActiveBattleConfig, BattleHudSnapshot, SaveData } from '../game/types';

interface BattleHudProps {
  hud: BattleHudSnapshot;
  battleConfig: ActiveBattleConfig;
  saveData: SaveData;
  engine: GameEngine | null;
  onRematch: () => void;
  onNextWaveOrContinue?: () => void;
  onTeamTagNext?: () => void;
  onChallengeExploreGuardian?: () => void;
  onExitToMenu: () => void;
  hasNextWave: boolean;
  hasTeamBackup?: boolean;
  rewardSummary?: { coins: number; xp: number; unlockedCharName?: string } | null;
}

export const BattleHud: React.FC<BattleHudProps> = ({
  hud,
  battleConfig,
  saveData,
  engine,
  onRematch,
  onNextWaveOrContinue,
  onTeamTagNext,
  onChallengeExploreGuardian,
  onExitToMenu,
  hasNextWave,
  hasTeamBackup,
  rewardSummary,
}) => {
  const [muted, setMuted] = useState(soundEngine.isMuted());
  const [activeTrackId, setActiveTrackId] = useState<SongTrack>(
    () => soundEngine.getCurrentTrack() ?? 'bt3_dynamite_battle'
  );
  const trackName =
    SONG_LIST.find((s) => s.id === activeTrackId)?.label ?? 'BGM';
  const [showControlsHelp, setShowControlsHelp] = useState(false);
  const [isTouchViewport, setIsTouchViewport] = useState(false);
  const [stickOffset, setStickOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const stickOriginRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const cur = soundEngine.getCurrentTrack();
    if (cur) {
      setActiveTrackId(cur);
    }
  }, [battleConfig.mode, hud.phase]);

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

  const pHpPct = Math.max(0, Math.min(100, (hud.player.hp / hud.player.maxHp) * 100));
  const pKiPct = Math.max(0, Math.min(100, (hud.player.ki / hud.player.maxKi) * 100));
  const pStamPct = Math.max(0, Math.min(100, (hud.player.stamina / hud.player.maxStamina) * 100));
  const pZenkaiPct = Math.max(0, Math.min(100, hud.player.zenkaiGauge));

  const eHpPct = Math.max(0, Math.min(100, (hud.enemy.hp / hud.enemy.maxHp) * 100));
  const eKiPct = Math.max(0, Math.min(100, (hud.enemy.ki / hud.enemy.maxKi) * 100));

  const nextForm = hud.player.forms[hud.player.formIndex + 1];
  const canTransform = Boolean(nextForm && hud.player.ki >= nextForm.kiCost);
  const canSuper = hud.player.ki >= 150;
  const canUltimate = hud.player.isSparking || hud.player.ki >= 250;
  const canZenkai =
    battleConfig.mode === 'explore' ||
    (battleConfig.mode === 'training' && hud.trainingConfig?.unlimitedKi) ||
    hud.player.zenkaiGauge >= 25;

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
    if (!next) soundEngine.startMusic(activeTrackId);
  };

  const handleNextSong = () => {
    const id = soundEngine.nextTrack();
    setActiveTrackId(id);
    if (muted) {
      setMuted(false);
      soundEngine.setMuted(false);
    }
  };

  const handleSelectSong = (track: SongTrack) => {
    setActiveTrackId(track);
    if (muted) {
      setMuted(false);
      soundEngine.setMuted(false);
    }
    soundEngine.selectUserTrack(track);
  };

  const handleStickStart = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    stickOriginRef.current = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  };

  const handleStickMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!stickOriginRef.current) return;
    const maxRadius = 38;
    const dx = e.clientX - stickOriginRef.current.x;
    const dy = e.clientY - stickOriginRef.current.y;
    const len = Math.hypot(dx, dy);
    const clampedLen = Math.min(maxRadius, len);
    const angle = Math.atan2(dy, dx);
    const nx = Math.cos(angle) * (clampedLen / maxRadius);
    const ny = Math.sin(angle) * (clampedLen / maxRadius);
    setStickOffset({ x: nx * maxRadius, y: ny * maxRadius });
    const sens = saveData.options.controls.mobileSensitivity;
    engine?.setVirtualMove(
      Math.max(-1, Math.min(1, nx * sens)),
      Math.max(-1, Math.min(1, -ny * sens))
    );
  };

  const handleStickEnd = () => {
    stickOriginRef.current = null;
    setStickOffset({ x: 0, y: 0 });
    engine?.setVirtualMove(0, 0);
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-5 select-none">
      {/* Top Health / Ki / Timer Bar (Zero backdrop-blur over WebGL) */}
      <div className="flex items-start justify-between gap-2 sm:gap-4">
        {/* Player HUD */}
        <div className="w-[38%] sm:w-[41%] max-w-[440px] bg-[#080C16]/88 border border-white/15 rounded-xl p-2 sm:p-3">
          <div className="flex items-baseline justify-between gap-2 mb-1.5">
            <div className="min-w-0">
              <div className="font-display text-xs sm:text-base font-bold text-white truncate">
                {hud.player.name}
              </div>
              <div className="text-[10px] sm:text-xs text-amber-300 truncate">
                {hud.player.formName} · Lv <span className="font-mono-num">{hud.player.level}</span> ·{' '}
                {hud.player.fightingStyle}
              </div>
            </div>
            <div className="font-mono-num text-xs sm:text-sm font-bold text-emerald-300 shrink-0">
              {hud.player.hp.toLocaleString()}
            </div>
          </div>

          {/* HP Bar */}
          <div className="h-3 rounded bg-slate-950 border border-white/10 overflow-hidden mb-1">
            <div
              className="h-full transition-all duration-150"
              style={{
                width: `${pHpPct}%`,
                background:
                  pHpPct > 45
                    ? 'linear-gradient(90deg, #16A34A, #4ADE80)'
                    : pHpPct > 20
                    ? 'linear-gradient(90deg, #D97706, #FACC15)'
                    : 'linear-gradient(90deg, #DC2626, #F87171)',
              }}
            />
          </div>

          {/* Ki, Stamina & Zenkai */}
          <div className="grid grid-cols-3 gap-1.5">
            <div className="h-2 rounded bg-slate-950 overflow-hidden border border-white/10">
              <div
                className="h-full transition-all duration-100"
                style={{
                  width: `${pKiPct}%`,
                  background: hud.player.isSparking ? '#F59E0B' : '#38BDF8',
                }}
              />
            </div>
            <div className="h-2 rounded bg-slate-950 overflow-hidden border border-white/10">
              <div
                className="h-full bg-amber-400 transition-all duration-100"
                style={{ width: `${pStamPct}%` }}
              />
            </div>
            <div className="h-2 rounded bg-slate-950 overflow-hidden border border-white/10">
              <div
                className="h-full transition-all duration-100"
                style={{
                  width: `${pZenkaiPct}%`,
                  background: hud.player.isZenkai
                    ? 'linear-gradient(90deg, #FACC15, #EF4444)'
                    : '#FB923C',
                }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between text-[10px] text-slate-300 font-mono-num mt-1">
            <span>
              Ki {hud.player.ki}/{hud.player.maxKi}
            </span>
            <span className={hud.player.isZenkai ? 'text-yellow-300 font-bold' : 'text-orange-300'}>
              {hud.player.isZenkai ? 'ZENKAI ON' : `Zenkai ${pZenkaiPct}%`}
            </span>
            <span className="text-emerald-300">Senzu {hud.player.healCharges}</span>
          </div>
          {hud.player.isParalyzed && (
            <div className="mt-1 text-[10px] font-bold text-yellow-300 uppercase tracking-wider">
              ⚡ PARALYZED — PRESS COUNTER!
            </div>
          )}
        </div>

        {/* Center Timer + Wave + Camera/Pause */}
        <div className="pointer-events-auto flex flex-col items-center gap-1.5">
          <div className="bg-[#080C16]/90 border border-amber-400/40 rounded-xl px-2.5 sm:px-3.5 py-1.5 text-center">
            <div className="text-[9px] sm:text-[10px] uppercase tracking-widest text-amber-300 font-semibold">
              {battleConfig.mode === 'explore'
                ? 'Explore'
                : battleConfig.mode === 'training'
                ? 'Training'
                : hud.gauntletWave
                ? `Wave ${hud.gauntletWave}/${hud.gauntletTotal ?? '?'}`
                : battleConfig.mode.replace('_', ' ')}
            </div>
            <div className="font-mono-num text-lg sm:text-2xl font-bold text-white leading-tight">
              {battleConfig.mode === 'training' || battleConfig.mode === 'explore'
                ? '∞'
                : hud.timerSeconds}
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => engine?.toggleCameraMode()}
              className="p-1.5 rounded-lg bg-[#080C16]/90 border border-white/15 hover:bg-slate-800 text-sky-300"
              title="Toggle Lock-On / Free Flight Camera (Q)"
            >
              <Camera className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleNextSong}
              className="p-1.5 rounded-lg bg-[#080C16]/90 border border-white/15 hover:bg-slate-800 text-amber-300"
              title={`Next Song (${trackName})`}
            >
              <Music className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleToggleMute}
              className="p-1.5 rounded-lg bg-[#080C16]/90 border border-white/15 hover:bg-slate-800 text-slate-200"
              title="Mute / Unmute"
            >
              {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => setShowControlsHelp((s) => !s)}
              className="p-1.5 rounded-lg bg-[#080C16]/90 border border-white/15 hover:bg-slate-800 text-amber-300"
              title="Controls Reference"
            >
              <HelpCircle className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => engine?.togglePause()}
              className="p-1.5 rounded-lg bg-[#080C16]/90 border border-white/15 hover:bg-slate-800 text-white"
              title="Pause (Esc)"
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Enemy HUD */}
        <div className="w-[38%] sm:w-[41%] max-w-[440px] bg-[#080C16]/88 border border-white/15 rounded-xl p-2 sm:p-3 text-right">
          <div className="flex items-baseline justify-between gap-2 mb-1.5">
            <div className="font-mono-num text-xs sm:text-sm font-bold text-rose-300 shrink-0">
              {hud.enemy.hp.toLocaleString()}
            </div>
            <div className="min-w-0">
              <div className="font-display text-xs sm:text-base font-bold text-white truncate">
                {hud.enemy.name}
              </div>
              <div className="text-[10px] sm:text-xs text-rose-300 truncate">
                {hud.enemy.formName} · Lv <span className="font-mono-num">{hud.enemy.level}</span>
              </div>
            </div>
          </div>

          <div className="h-3 rounded bg-slate-950 border border-white/10 overflow-hidden mb-1">
            <div
              className="h-full ml-auto transition-all duration-150"
              style={{
                width: `${eHpPct}%`,
                background: 'linear-gradient(90deg, #FB7185, #DC2626)',
              }}
            />
          </div>

          <div className="h-2 rounded bg-slate-950 overflow-hidden border border-white/10">
            <div
              className="h-full ml-auto bg-purple-400 transition-all duration-100"
              style={{ width: `${eKiPct}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-[10px] text-slate-300 font-mono-num mt-1">
            <span>Dist {hud.distance}m</span>
            <span>Alt {hud.player.altitude}m</span>
            <span>{hud.player.speedKmh} km/h</span>
          </div>
          {hud.enemy.isParalyzed && (
            <div className="mt-1 text-[10px] font-bold text-yellow-300 uppercase tracking-wider">
              ⚡ TARGET PARALYZED!
            </div>
          )}
        </div>
      </div>

      {/* Explore Mode Control Strip */}
      {battleConfig.mode === 'explore' && (
        <div className="pointer-events-auto self-center bg-[#080C16]/92 border border-cyan-400/45 rounded-xl px-3 py-2 flex flex-wrap items-center justify-center gap-2 text-xs">
          <span className="text-cyan-300 font-semibold">Free Arena Exploration</span>
          {onChallengeExploreGuardian && (
            <button
              type="button"
              onClick={onChallengeExploreGuardian}
              className="px-3 py-1 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold flex items-center gap-1"
            >
              <Swords className="w-3.5 h-3.5" />
              Challenge {hud.enemy.name}
            </button>
          )}
          <button
            type="button"
            onClick={onExitToMenu}
            className="px-3 py-1 rounded bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold"
          >
            Universe Map
          </button>
        </div>
      )}

      {/* Training Mode Control Strip */}
      {battleConfig.mode === 'training' && hud.trainingConfig && (
        <div className="pointer-events-auto self-center bg-[#080C16]/90 border border-sky-400/40 rounded-xl px-3 py-2 flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() =>
              engine?.setTrainingConfig({ unlimitedKi: !hud.trainingConfig?.unlimitedKi })
            }
            className={`px-2.5 py-1 rounded font-semibold ${
              hud.trainingConfig.unlimitedKi ? 'bg-sky-500 text-slate-950' : 'bg-slate-800 text-slate-300'
            }`}
          >
            Unlimited Ki: {hud.trainingConfig.unlimitedKi ? 'ON' : 'OFF'}
          </button>
          <button
            type="button"
            onClick={() =>
              engine?.setTrainingConfig({ infiniteHp: !hud.trainingConfig?.infiniteHp })
            }
            className={`px-2.5 py-1 rounded font-semibold ${
              hud.trainingConfig.infiniteHp ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-300'
            }`}
          >
            Infinite HP: {hud.trainingConfig.infiniteHp ? 'ON' : 'OFF'}
          </button>
          {(['idle', 'guard', 'spar'] as const).map((cpu) => (
            <button
              key={cpu}
              type="button"
              onClick={() => engine?.setTrainingConfig({ cpuMode: cpu })}
              className={`px-2.5 py-1 rounded font-semibold capitalize ${
                hud.trainingConfig?.cpuMode === cpu
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-slate-800 text-slate-300'
              }`}
            >
              CPU: {cpu}
            </button>
          ))}
          <button
            type="button"
            onClick={() => engine?.resetTrainingPositions()}
            className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-white font-semibold"
          >
            Reset Positions
          </button>
        </div>
      )}

      {/* Center Announcements, Combo, Damage Popups & Beam Clash */}
      <div className="relative flex-1 flex flex-col items-center justify-center pointer-events-none">
        {hud.announcement && (
          <div
            key={hud.announcement.id}
            className="animate-flash-in text-center px-6 py-2.5 rounded-xl bg-[#070B14]/85 border border-white/15 mb-3"
          >
            <div
              className="font-display text-2xl sm:text-4xl font-bold tracking-wider"
              style={{ color: hud.announcement.color }}
            >
              {hud.announcement.title}
            </div>
            {hud.announcement.subtitle && (
              <div className="text-xs sm:text-sm text-slate-200 mt-0.5">
                {hud.announcement.subtitle}
              </div>
            )}
          </div>
        )}

        {hud.lastDamagePopup && (
          <div
            key={hud.lastDamagePopup.id}
            className="animate-hit-pop font-mono-num text-xl sm:text-3xl font-bold drop-shadow"
            style={{
              color: hud.lastDamagePopup.crit
                ? '#FACC15'
                : hud.lastDamagePopup.target === 'enemy'
                ? '#38BDF8'
                : '#FB7185',
            }}
          >
            {hud.lastDamagePopup.crit ? 'CRIT ' : ''}-{hud.lastDamagePopup.amount.toLocaleString()}
          </div>
        )}

        {hud.player.comboCount > 1 && (
          <div className="mt-2 font-display text-2xl sm:text-3xl font-bold text-amber-400">
            <span className="font-mono-num">{hud.player.comboCount}</span> HIT COMBO!
          </div>
        )}

        {hud.vanishDefensePrompt.active && (
          <div className="pointer-events-auto mt-3 w-[92%] max-w-md bg-[#080C16]/95 border-2 border-yellow-400 rounded-xl p-3.5 text-center">
            <div className="font-display font-bold text-yellow-300 text-sm tracking-wide">
              ⚡ ZENKAI VANISH PARALYSIS — DEFEND NOW!
            </div>
            <div className="text-xs text-slate-200 mt-0.5">
              Press <strong className="text-amber-300">{hud.vanishDefensePrompt.keyLabel}</strong> to parry &amp; break free!
            </div>
            <div className="h-2 rounded-full bg-slate-950 border border-white/15 overflow-hidden my-2">
              <div
                className="h-full bg-yellow-400 transition-all duration-75"
                style={{ width: `${Math.round(hud.vanishDefensePrompt.timeLeftRatio * 100)}%` }}
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onPointerDown={() => engine?.actionDefendVanish('guard')}
                className={`py-2 rounded-lg font-bold text-xs ${
                  hud.vanishDefensePrompt.requiredAction === 'guard'
                    ? 'bg-yellow-400 text-slate-950'
                    : 'bg-slate-800 text-slate-300'
                }`}
              >
                Guard ({saveData.options.controls.bindings.guard.replace('Key', '')})
              </button>
              <button
                type="button"
                onPointerDown={() => engine?.actionDefendVanish('vanish')}
                className={`py-2 rounded-lg font-bold text-xs ${
                  hud.vanishDefensePrompt.requiredAction === 'vanish'
                    ? 'bg-yellow-400 text-slate-950'
                    : 'bg-slate-800 text-slate-300'
                }`}
              >
                Vanish ({saveData.options.controls.bindings.vanish.replace('Key', '')})
              </button>
              <button
                type="button"
                onPointerDown={() => engine?.actionDefendVanish('dodge')}
                className={`py-2 rounded-lg font-bold text-xs ${
                  hud.vanishDefensePrompt.requiredAction === 'dodge'
                    ? 'bg-yellow-400 text-slate-950'
                    : 'bg-slate-800 text-slate-300'
                }`}
              >
                Dodge ({saveData.options.controls.bindings.dodge.replace('Key', '')})
              </button>
            </div>
          </div>
        )}

        {hud.beamClash.active && (
          <div className="pointer-events-auto mt-4 w-[90%] max-w-md bg-[#080C16]/92 border border-amber-400/60 rounded-xl p-4 text-center">
            <div className="font-display font-bold text-amber-300 text-sm mb-2">
              BEAM CLASH — TAP RUSH / SPACE!
            </div>
            <div className="flex justify-between text-[11px] font-semibold mb-1">
              <span style={{ color: hud.beamClash.playerColor }}>
                {hud.beamClash.playerBeamName}
              </span>
              <span style={{ color: hud.beamClash.enemyColor }}>
                {hud.beamClash.enemyBeamName}
              </span>
            </div>
            <div className="h-4 rounded-full bg-slate-950 border border-white/15 overflow-hidden">
              <div
                className="h-full transition-all duration-75"
                style={{
                  width: `${Math.round(hud.beamClash.progress * 100)}%`,
                  background: `linear-gradient(90deg, ${hud.beamClash.playerColor}, #FFFFFF)`,
                }}
              />
            </div>
            <button
              type="button"
              onClick={() => engine?.actionRush()}
              className="mt-2.5 px-5 py-1.5 rounded-lg bg-amber-500 text-slate-950 font-bold text-xs"
            >
              OVERPOWER!
            </button>
          </div>
        )}
      </div>

      {/* Bottom Bar: Desktop Action Strip OR Mobile Touch Virtual Joystick + Buttons */}
      {showMobilePad ? (
        <div className="pointer-events-auto flex items-end justify-between gap-2 pb-1">
          {/* Virtual Joystick + Ascend/Descend/Dash */}
          <div className="flex items-end gap-1.5">
            <div
              onPointerDown={handleStickStart}
              onPointerMove={handleStickMove}
              onPointerUp={handleStickEnd}
              onPointerCancel={handleStickEnd}
              className="relative w-22 h-22 sm:w-24 sm:h-24 rounded-full bg-[#080C16]/82 border-2 border-sky-400/50 touch-none flex items-center justify-center"
            >
              <div
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-sky-400/80 border border-white/60"
                style={{
                  transform: `translate(${stickOffset.x}px, ${stickOffset.y}px)`,
                }}
              />
            </div>
            <div className="flex flex-col gap-1">
              <button
                type="button"
                onPointerDown={() => engine?.setVirtualKey('Space', true)}
                onPointerUp={() => engine?.setVirtualKey('Space', false)}
                onPointerLeave={() => engine?.setVirtualKey('Space', false)}
                onPointerCancel={() => engine?.setVirtualKey('Space', false)}
                className="px-2 py-1.5 rounded-lg bg-[#080C16]/88 border border-white/20 text-[10px] font-bold text-white touch-none"
              >
                Up
              </button>
              <button
                type="button"
                onPointerDown={() => engine?.setVirtualKey('KeyC', true)}
                onPointerUp={() => engine?.setVirtualKey('KeyC', false)}
                onPointerLeave={() => engine?.setVirtualKey('KeyC', false)}
                onPointerCancel={() => engine?.setVirtualKey('KeyC', false)}
                className="px-2 py-1.5 rounded-lg bg-[#080C16]/88 border border-white/20 text-[10px] font-bold text-white touch-none"
              >
                Down
              </button>
              <button
                type="button"
                onPointerDown={() => engine?.setVirtualKey('MobileDash', true)}
                onPointerUp={() => engine?.setVirtualKey('MobileDash', false)}
                onPointerLeave={() => engine?.setVirtualKey('MobileDash', false)}
                onPointerCancel={() => engine?.setVirtualKey('MobileDash', false)}
                className="px-2 py-1.5 rounded-lg bg-amber-500 text-slate-950 text-[10px] font-bold touch-none"
              >
                Dash
              </button>
            </div>
          </div>

          {/* Mobile Combat Buttons (Instant PointerDown + Holdable Continuous Attacks) */}
          <div className="grid grid-cols-4 gap-1">
            <button
              type="button"
              onPointerDown={() => {
                engine?.setVirtualKey('MobileRush', true);
                engine?.actionRush();
              }}
              onPointerUp={() => engine?.setVirtualKey('MobileRush', false)}
              onPointerLeave={() => engine?.setVirtualKey('MobileRush', false)}
              onPointerCancel={() => engine?.setVirtualKey('MobileRush', false)}
              className="px-2 py-2.5 rounded-lg bg-amber-500 text-slate-950 font-bold text-[10px] touch-none"
            >
              Rush
            </button>
            <button
              type="button"
              onPointerDown={() => engine?.actionHeavy()}
              className="px-2 py-2.5 rounded-lg bg-orange-500 text-slate-950 font-bold text-[10px] touch-none"
            >
              Heavy
            </button>
            <button
              type="button"
              onPointerDown={() => {
                engine?.setVirtualKey('MobileKi', true);
                engine?.actionKiBlast();
              }}
              onPointerUp={() => engine?.setVirtualKey('MobileKi', false)}
              onPointerLeave={() => engine?.setVirtualKey('MobileKi', false)}
              onPointerCancel={() => engine?.setVirtualKey('MobileKi', false)}
              className="px-2 py-2.5 rounded-lg bg-sky-500 text-slate-950 font-bold text-[10px] touch-none"
            >
              Ki Blast
            </button>
            <button
              type="button"
              onPointerDown={() => engine?.setVirtualKey(saveData.options.controls.bindings.charge, true)}
              onPointerUp={() => engine?.setVirtualKey(saveData.options.controls.bindings.charge, false)}
              onPointerLeave={() => engine?.setVirtualKey(saveData.options.controls.bindings.charge, false)}
              onPointerCancel={() => engine?.setVirtualKey(saveData.options.controls.bindings.charge, false)}
              className="px-2 py-2.5 rounded-lg bg-cyan-600 text-white font-bold text-[10px] touch-none"
            >
              Charge
            </button>
            <button
              type="button"
              onPointerDown={() => engine?.setVirtualKey(saveData.options.controls.bindings.guard, true)}
              onPointerUp={() => engine?.setVirtualKey(saveData.options.controls.bindings.guard, false)}
              onPointerLeave={() => engine?.setVirtualKey(saveData.options.controls.bindings.guard, false)}
              onPointerCancel={() => engine?.setVirtualKey(saveData.options.controls.bindings.guard, false)}
              className="px-2 py-2.5 rounded-lg bg-slate-800 border border-white/20 text-white font-bold text-[10px] touch-none"
            >
              Guard
            </button>
            <button
              type="button"
              onPointerDown={() => engine?.actionDodge()}
              className="px-2 py-2.5 rounded-lg bg-slate-800 border border-white/20 text-white font-bold text-[10px] touch-none"
            >
              Dodge
            </button>
            <button
              type="button"
              onPointerDown={() => engine?.actionVanish()}
              className="px-2 py-2.5 rounded-lg bg-indigo-500 text-white font-bold text-[10px] touch-none"
            >
              Vanish
            </button>
            <button
              type="button"
              onPointerDown={() => engine?.actionTeleportRush()}
              className="px-1.5 py-2.5 rounded-lg bg-sky-600 text-white font-bold text-[10px] touch-none"
            >
              TP Rush
            </button>
            <button
              type="button"
              disabled={!canTransform}
              onPointerDown={() => engine?.actionTransform()}
              className={`px-1.5 py-2.5 rounded-lg font-bold text-[10px] touch-none ${
                canTransform ? 'bg-yellow-400 text-slate-950' : 'bg-slate-800 text-slate-500'
              }`}
            >
              Transform
            </button>
            <button
              type="button"
              disabled={!canSuper}
              onPointerDown={() => engine?.actionSuper(false)}
              className={`px-1.5 py-2.5 rounded-lg font-bold text-[10px] touch-none ${
                canSuper ? 'bg-sky-400 text-slate-950' : 'bg-slate-800 text-slate-500'
              }`}
            >
              Super
            </button>
            <button
              type="button"
              disabled={!canUltimate}
              onPointerDown={() => engine?.actionSuper(true)}
              className={`px-1.5 py-2.5 rounded-lg font-bold text-[10px] touch-none ${
                canUltimate ? 'bg-purple-500 text-white' : 'bg-slate-800 text-slate-500'
              }`}
            >
              Ultimate
            </button>
            <button
              type="button"
              disabled={!canZenkai}
              onPointerDown={() => engine?.actionZenkai()}
              className={`px-1.5 py-2.5 rounded-lg font-bold text-[10px] touch-none ${
                canZenkai ? 'bg-rose-600 text-white' : 'bg-slate-800 text-slate-500'
              }`}
            >
              Zenkai
            </button>
          </div>
        </div>
      ) : (
        /* Desktop Compact Action Bar */
        <div className="pointer-events-auto self-center bg-[#080C16]/88 border border-white/15 rounded-xl px-3 py-2 flex flex-wrap items-center justify-center gap-1.5 text-[11px]">
          <button
            type="button"
            onClick={() => engine?.actionRush()}
            className="px-2.5 py-1.5 rounded bg-slate-900 hover:bg-slate-800 border border-white/10 text-white flex items-center gap-1"
          >
            <Swords className="w-3.5 h-3.5 text-amber-400" />
            Rush ({saveData.options.controls.bindings.rush.replace('Key', '')})
          </button>
          <button
            type="button"
            onClick={() => engine?.actionHeavy()}
            className="px-2.5 py-1.5 rounded bg-slate-900 hover:bg-slate-800 border border-white/10 text-white"
          >
            Heavy ({saveData.options.controls.bindings.heavy.replace('Key', '')})
          </button>
          <button
            type="button"
            onClick={() => engine?.actionKiBlast()}
            className="px-2.5 py-1.5 rounded bg-slate-900 hover:bg-slate-800 border border-white/10 text-sky-300 flex items-center gap-1"
          >
            <Zap className="w-3.5 h-3.5" />
            Ki ({saveData.options.controls.bindings.kiBlast.replace('Key', '')})
          </button>
          <button
            type="button"
            onClick={() => engine?.actionDodge()}
            className="px-2.5 py-1.5 rounded bg-slate-900 hover:bg-slate-800 border border-white/10 text-slate-200 flex items-center gap-1"
          >
            <Wind className="w-3.5 h-3.5" />
            Dodge ({saveData.options.controls.bindings.dodge.replace('Key', '')})
          </button>
          <button
            type="button"
            onClick={() => engine?.actionGrab()}
            className="px-2.5 py-1.5 rounded bg-slate-900 hover:bg-slate-800 border border-white/10 text-rose-300"
          >
            Grab ({saveData.options.controls.bindings.grab.replace('Key', '')})
          </button>
          <button
            type="button"
            onClick={() => engine?.actionVanish()}
            className="px-2.5 py-1.5 rounded bg-slate-900 hover:bg-slate-800 border border-white/10 text-indigo-300"
          >
            Vanish ({saveData.options.controls.bindings.vanish.replace('Key', '')})
          </button>
          <button
            type="button"
            onClick={() => engine?.actionTeleportRush()}
            className="px-2.5 py-1.5 rounded bg-sky-600/85 hover:bg-sky-500 text-white font-semibold"
          >
            TP Rush (H)
          </button>
          <button
            type="button"
            disabled={!canZenkai}
            onClick={() => engine?.actionZenkai()}
            className={`px-2.5 py-1.5 rounded font-bold ${
              canZenkai
                ? 'bg-gradient-to-r from-amber-500 to-rose-600 text-white hover:opacity-90'
                : 'bg-slate-900 border border-white/10 text-slate-500'
            }`}
          >
            Zenkai (Z)
          </button>
          <button
            type="button"
            disabled={!canTransform}
            onClick={() => engine?.actionTransform()}
            className={`px-2.5 py-1.5 rounded font-bold flex items-center gap-1 ${
              canTransform
                ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                : 'bg-slate-900 border border-white/10 text-slate-500'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            {nextForm ? `Transform: ${nextForm.shortName} (T)` : 'Max Form'}
          </button>
          <button
            type="button"
            disabled={!canSuper}
            onClick={() => engine?.actionSuper(false)}
            className={`px-2.5 py-1.5 rounded font-semibold flex items-center gap-1 ${
              canSuper
                ? 'bg-sky-500 text-slate-950 hover:bg-sky-400'
                : 'bg-slate-900 border border-white/10 text-slate-500'
            }`}
          >
            <Flame className="w-3.5 h-3.5" />
            {hud.player.superName} (1)
          </button>
          <button
            type="button"
            disabled={!canUltimate}
            onClick={() => engine?.actionSuper(true)}
            className={`px-2.5 py-1.5 rounded font-semibold flex items-center gap-1 ${
              canUltimate
                ? 'bg-purple-500 text-white hover:bg-purple-400'
                : 'bg-slate-900 border border-white/10 text-slate-500'
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            {hud.player.ultimateName} (2)
          </button>
          <button
            type="button"
            onClick={() => engine?.actionHeal()}
            className="px-2.5 py-1.5 rounded bg-emerald-600/80 hover:bg-emerald-500 text-white flex items-center gap-1"
          >
            <Heart className="w-3.5 h-3.5" />
            Senzu ({hud.player.healCharges})
          </button>
        </div>
      )}

      {/* Controls Quick Modal */}
      {showControlsHelp && (
        <div className="pointer-events-auto fixed inset-0 z-40 bg-slate-950/88 flex items-center justify-center p-4">
          <div className="max-w-md w-full rounded-2xl border border-white/15 bg-slate-900 p-5 text-xs flex flex-col gap-3">
            <h3 className="font-display text-lg font-bold text-white">Combat Controls</h3>
            <div className="grid grid-cols-2 gap-2 text-slate-300">
              <span>Move / Fly: WASD</span>
              <span>Ascend / Descend: Space / C</span>
              <span>Dragon Dash: Hold Shift</span>
              <span>Charge Ki: Hold E</span>
              <span>Guard / Deflect: Hold L / F</span>
              <span>Continuous Rush / Heavy: Hold J / K</span>
              <span>Continuous Ki / Vanish: Hold U / V</span>
              <span>Teleport Rush Strike: H</span>
              <span>Zenkai Vanish Barrage: Z</span>
              <span>Dodge / Grab: B / G</span>
              <span>Transform: T</span>
              <span>Super / Ultimate: 1 / 2</span>
              <span>Senzu Heal: R</span>
              <span>Camera Lock / Free: Q</span>
            </div>
            <button
              type="button"
              onClick={() => setShowControlsHelp(false)}
              className="mt-2 w-full py-2 rounded-lg bg-amber-500 text-slate-950 font-bold"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Pause Overlay */}
      {hud.phase === 'paused' && (
        <div className="pointer-events-auto fixed inset-0 z-40 bg-slate-950/88 flex items-center justify-center p-4">
          <div className="max-w-sm w-full rounded-2xl border border-amber-400/40 bg-slate-900 p-6 flex flex-col gap-3 text-center">
            <h2 className="font-display text-2xl font-bold text-white">BATTLE PAUSED</h2>
            <div className="flex items-center gap-2 rounded-lg bg-slate-950 border border-white/15 px-3 py-2 text-left">
              <Music className="w-4 h-4 text-sky-400 shrink-0" />
              <select
                aria-label="Battle Song"
                value={activeTrackId}
                onChange={(e) => handleSelectSong(e.target.value as SongTrack)}
                className="w-full bg-transparent text-xs text-slate-100 focus:outline-none cursor-pointer"
              >
                {SONG_LIST.map((t) => (
                  <option key={t.id} value={t.id} className="bg-slate-900 text-slate-100">
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={() => engine?.togglePause()}
              className="w-full py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm flex items-center justify-center gap-2"
            >
              <Play className="w-4 h-4" />
              Resume Battle
            </button>
            <button
              type="button"
              onClick={onRematch}
              className="w-full py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-semibold text-sm flex items-center justify-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              Restart Match
            </button>
            <button
              type="button"
              onClick={onExitToMenu}
              className="w-full py-2.5 rounded-lg bg-slate-950 border border-white/15 hover:bg-slate-800 text-slate-300 font-semibold text-sm"
            >
              Return to Main Menu
            </button>
          </div>
        </div>
      )}

      {/* KO / Battle Complete Overlay */}
      {hud.phase === 'ko' && (
        <div className="pointer-events-auto fixed inset-0 z-40 bg-slate-950/90 flex items-center justify-center p-4">
          <div className="max-w-md w-full rounded-2xl border border-amber-400/50 bg-slate-900 p-6 flex flex-col gap-4 text-center">
            <div
              className={`font-display text-3xl font-bold ${
                hud.winner === 'player' ? 'text-amber-400' : 'text-rose-400'
              }`}
            >
              {hud.winner === 'player' ? 'VICTORY!' : 'DEFEAT'}
            </div>

            <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-950 border border-white/10 p-3 text-xs">
              <div>
                <div className="text-slate-400">Damage</div>
                <div className="font-mono-num font-bold text-white mt-0.5">
                  {hud.damageDealt.toLocaleString()}
                </div>
              </div>
              <div>
                <div className="text-slate-400">Max Combo</div>
                <div className="font-mono-num font-bold text-amber-300 mt-0.5">
                  {hud.maxComboAchieved}
                </div>
              </div>
              <div>
                <div className="text-slate-400">Forms Used</div>
                <div className="font-mono-num font-bold text-sky-300 mt-0.5">
                  {hud.transformationsUsed}
                </div>
              </div>
            </div>

            {rewardSummary && (
              <div className="rounded-xl bg-emerald-500/10 border border-emerald-400/35 p-3 text-xs text-emerald-300">
                Earned <strong className="font-mono-num">+{rewardSummary.coins} Zeni</strong> ·{' '}
                <strong className="font-mono-num">+{rewardSummary.xp} XP</strong>
                {rewardSummary.unlockedCharName && (
                  <div className="text-amber-300 font-bold mt-1">
                    Unlocked Character: {rewardSummary.unlockedCharName}!
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-col gap-2">
              {hud.winner === 'player' && hasNextWave && onNextWaveOrContinue && (
                <button
                  type="button"
                  onClick={onNextWaveOrContinue}
                  className="w-full py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-bold text-sm"
                >
                  Next Wave / Continue
                </button>
              )}
              {hud.winner === 'enemy' && hasTeamBackup && onTeamTagNext && (
                <button
                  type="button"
                  onClick={onTeamTagNext}
                  className="w-full py-2.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-display font-bold text-sm"
                >
                  Tag Next Team Fighter
                </button>
              )}
              <button
                type="button"
                onClick={onRematch}
                className="w-full py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-sm"
              >
                Rematch
              </button>
              <button
                type="button"
                onClick={onExitToMenu}
                className="w-full py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-semibold text-sm"
              >
                Return to Menu
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
