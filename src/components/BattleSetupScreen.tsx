import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowLeftRight,
  Globe,
  Play,
  Shuffle,
  Swords,
  Users,
  X,
} from 'lucide-react';
import { CHARACTERS, getCharacterById } from '../game/characters';
import { PreviewEngine } from '../game/PreviewEngine';
import { getCharacterProg } from '../game/saveSystem';
import { SHOP_ITEMS } from '../game/shopCatalog';
import { soundEngine } from '../game/SoundEngine';
import { getStageById, STAGES } from '../game/stages';
import { ActiveBattleConfig, Difficulty, SaveData, StageId } from '../game/types';
import {
  CaseSlotMark,
  CharacterCasesGrid,
  FighterCaseEmblem,
  FormCasesStrip,
  getFormDP,
} from './CharacterCasesGrid';

interface BattleSetupScreenProps {
  mode: 'free' | 'training';
  saveData: SaveData;
  onBack: () => void;
  onStartBattle: (config: ActiveBattleConfig) => void;
}

type PickSlot = 'p1' | 'p2' | 'ally2' | 'ally3';

export const BattleSetupScreen: React.FC<BattleSetupScreenProps> = ({
  mode,
  saveData,
  onBack,
  onStartBattle,
}) => {
  const [playerCharId, setPlayerCharId] = useState<string>(CHARACTERS[0]?.id ?? 'goku');
  const [playerFormIdx, setPlayerFormIdx] = useState<number>(0);
  const [enemyCharId, setEnemyCharId] = useState<string>('vegeta');
  const [enemyFormIdx, setEnemyFormIdx] = useState<number>(0);
  const [stageId, setStageId] = useState<StageId>('rocky_mountains');
  const [difficulty, setDifficulty] = useState<Difficulty>(saveData.options.gameplay.difficulty);
  const [battleFormat, setBattleFormat] = useState<'1v1' | '3v3'>('1v1');
  const [teamAlly2, setTeamAlly2] = useState<string>('piccolo');
  const [teamAlly3, setTeamAlly3] = useState<string>('gohan');

  const [activePickSlot, setActivePickSlot] = useState<PickSlot>('p1');
  const [showStageModal, setShowStageModal] = useState(false);

  const previewRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<PreviewEngine | null>(null);

  const playerCfg = getCharacterById(playerCharId);
  const enemyCfg = getCharacterById(enemyCharId);
  const ally2Cfg = getCharacterById(teamAlly2);
  const ally3Cfg = getCharacterById(teamAlly3);

  const safePlayerFormIdx = Math.min(playerFormIdx, playerCfg.forms.length - 1);
  const safeEnemyFormIdx = Math.min(enemyFormIdx, enemyCfg.forms.length - 1);
  const playerForm = playerCfg.forms[safePlayerFormIdx];
  const enemyForm = enemyCfg.forms[safeEnemyFormIdx];

  const playerDp = getFormDP(playerCfg, playerForm);
  const enemyDp = getFormDP(enemyCfg, enemyForm);
  const teamDpTotal =
    battleFormat === '3v3'
      ? playerDp +
        getFormDP(ally2Cfg, ally2Cfg.forms[0]) +
        getFormDP(ally3Cfg, ally3Cfg.forms[0])
      : playerDp;

  const playerProg = getCharacterProg(saveData, playerCharId);
  const stageCfg = getStageById(stageId);

  const inspectedPreview = useMemo(() => {
    if (activePickSlot === 'p2') {
      return {
        slotLabel: '2P OPPONENT (3D)',
        charId: enemyCharId,
        cfg: enemyCfg,
        formIdx: safeEnemyFormIdx,
        customAuraHex: undefined as string | undefined,
        equippedCostumeId: undefined as string | undefined,
      };
    }
    if (activePickSlot === 'ally2' && battleFormat === '3v3') {
      const p = getCharacterProg(saveData, teamAlly2);
      return {
        slotLabel: 'ALLY 2 (3D)',
        charId: teamAlly2,
        cfg: ally2Cfg,
        formIdx: 0,
        customAuraHex: p.equippedAuraId
          ? SHOP_ITEMS.find((i) => i.id === p.equippedAuraId)?.colorHex
          : undefined,
        equippedCostumeId: p.equippedCostumeId,
      };
    }
    if (activePickSlot === 'ally3' && battleFormat === '3v3') {
      const p = getCharacterProg(saveData, teamAlly3);
      return {
        slotLabel: 'ALLY 3 (3D)',
        charId: teamAlly3,
        cfg: ally3Cfg,
        formIdx: 0,
        customAuraHex: p.equippedAuraId
          ? SHOP_ITEMS.find((i) => i.id === p.equippedAuraId)?.colorHex
          : undefined,
        equippedCostumeId: p.equippedCostumeId,
      };
    }
    return {
      slotLabel: '1P FIGHTER (3D)',
      charId: playerCharId,
      cfg: playerCfg,
      formIdx: safePlayerFormIdx,
      customAuraHex: playerProg.equippedAuraId
        ? SHOP_ITEMS.find((i) => i.id === playerProg.equippedAuraId)?.colorHex
        : undefined,
      equippedCostumeId: playerProg.equippedCostumeId,
    };
  }, [
    activePickSlot,
    battleFormat,
    enemyCharId,
    enemyCfg,
    safeEnemyFormIdx,
    teamAlly2,
    ally2Cfg,
    teamAlly3,
    ally3Cfg,
    playerCharId,
    playerCfg,
    safePlayerFormIdx,
    playerProg.equippedAuraId,
    playerProg.equippedCostumeId,
    saveData,
  ]);

  useEffect(() => {
    const el = previewRef.current;
    if (!el) return;
    const engine = new PreviewEngine(
      el,
      inspectedPreview.charId,
      inspectedPreview.formIdx,
      inspectedPreview.customAuraHex,
      inspectedPreview.equippedCostumeId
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
      inspectedPreview.charId,
      inspectedPreview.formIdx,
      inspectedPreview.customAuraHex,
      inspectedPreview.equippedCostumeId
    );
  }, [
    inspectedPreview.charId,
    inspectedPreview.formIdx,
    inspectedPreview.customAuraHex,
    inspectedPreview.equippedCostumeId,
  ]);

  const handleSelectFormCase = (charId: string, formIdx: number) => {
    if (activePickSlot === 'p1') {
      setPlayerCharId(charId);
      setPlayerFormIdx(formIdx);
    } else if (activePickSlot === 'p2') {
      setEnemyCharId(charId);
      setEnemyFormIdx(formIdx);
    } else if (activePickSlot === 'ally2') {
      setTeamAlly2(charId);
    } else if (activePickSlot === 'ally3') {
      setTeamAlly3(charId);
    }
  };

  const handleSwapMatchup = () => {
    soundEngine.playMenuClick();
    setPlayerCharId(enemyCharId);
    setPlayerFormIdx(safeEnemyFormIdx);
    setEnemyCharId(playerCharId);
    setEnemyFormIdx(safePlayerFormIdx);
  };

  const handleRandomize = () => {
    soundEngine.playTransform();
    const p1 = CHARACTERS[Math.floor(Math.random() * CHARACTERS.length)];
    const p2 = CHARACTERS[Math.floor(Math.random() * CHARACTERS.length)];
    const st = STAGES[Math.floor(Math.random() * STAGES.length)];
    setPlayerCharId(p1.id);
    setPlayerFormIdx(Math.floor(Math.random() * p1.forms.length));
    setEnemyCharId(p2.id);
    setEnemyFormIdx(Math.floor(Math.random() * p2.forms.length));
    setStageId(st.id);
  };

  const handleLaunch = () => {
    soundEngine.playMenuClick();
    if (mode === 'free' && battleFormat === '3v3') {
      const opp2 =
        CHARACTERS[(CHARACTERS.findIndex((c) => c.id === enemyCharId) + 3) % CHARACTERS.length].id;
      const opp3 =
        CHARACTERS[(CHARACTERS.findIndex((c) => c.id === enemyCharId) + 7) % CHARACTERS.length].id;
      onStartBattle({
        mode: 'free',
        playerCharId,
        playerStartFormIndex: safePlayerFormIdx,
        enemyCharId,
        enemyStartFormIndex: safeEnemyFormIdx,
        stageId,
        difficulty,
        teamQueue: [teamAlly2, teamAlly3],
        enemyQueue: [opp2, opp3],
        gauntletWave: 1,
        gauntletTotal: 3,
      });
      return;
    }

    onStartBattle({
      mode,
      playerCharId,
      playerStartFormIndex: safePlayerFormIdx,
      enemyCharId,
      enemyStartFormIndex: safeEnemyFormIdx,
      stageId,
      difficulty,
    });
  };

  const slotMarks: CaseSlotMark[] = useMemo(() => {
    const marks: CaseSlotMark[] = [
      {
        charId: playerCharId,
        formIndex: safePlayerFormIdx,
        label: '1P',
        ringClass: 'border-sky-400 ring-2 ring-sky-400/75 shadow-[0_0_16px_rgba(56,189,248,0.45)]',
        badgeBgClass: 'bg-sky-400 text-slate-950',
      },
      {
        charId: enemyCharId,
        formIndex: safeEnemyFormIdx,
        label: '2P',
        ringClass: 'border-rose-500 ring-2 ring-rose-500/75 shadow-[0_0_16px_rgba(244,63,94,0.45)]',
        badgeBgClass: 'bg-rose-500 text-white',
      },
    ];
    if (mode === 'free' && battleFormat === '3v3') {
      marks.push(
        {
          charId: teamAlly2,
          formIndex: 0,
          label: 'A2',
          ringClass: 'border-emerald-400 ring-1 ring-emerald-400/60',
          badgeBgClass: 'bg-emerald-400 text-slate-950',
        },
        {
          charId: teamAlly3,
          formIndex: 0,
          label: 'A3',
          ringClass: 'border-amber-400 ring-1 ring-amber-400/60',
          badgeBgClass: 'bg-amber-400 text-slate-950',
        }
      );
    }
    return marks;
  }, [
    playerCharId,
    safePlayerFormIdx,
    enemyCharId,
    safeEnemyFormIdx,
    teamAlly2,
    teamAlly3,
    mode,
    battleFormat,
  ]);

  const targetHint =
    activePickSlot === 'p1'
      ? 'Picking 1P Fighter'
      : activePickSlot === 'p2'
        ? 'Picking 2P Opponent'
        : activePickSlot === 'ally2'
          ? 'Picking Ally 2'
          : 'Picking Ally 3';

  return (
    <div
      className="w-full h-full overflow-y-auto lg:overflow-hidden text-slate-100 flex flex-col"
      style={{
        background:
          'radial-gradient(ellipse at 50% 18%, rgba(30,64,175,0.28) 0%, #060B18 58%, #03060D 100%)',
      }}
    >
      {/* Top Sparking! ZERO Command Strip */}
      <div className="border-b border-white/10 bg-[#050914]/92 px-3 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              soundEngine.playMenuClick();
              onBack();
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 border border-white/15 hover:bg-slate-800 text-xs font-semibold whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back
          </button>

          <div className="hidden sm:block">
            <div className="text-[10px] uppercase tracking-[0.2em] text-amber-400 font-semibold leading-none">
              {mode === 'training' ? 'Hyperbolic Training' : 'Sparking! ZERO Roster'}
            </div>
            <div className="font-display text-base sm:text-lg font-bold text-white leading-tight">
              {mode === 'training' ? 'TRAINING SELECT' : 'CHARACTER SELECT'}
            </div>
          </div>

          {mode === 'free' && (
            <div className="flex rounded-lg border border-white/15 bg-slate-950 p-0.5 ml-1">
              <button
                type="button"
                onClick={() => {
                  setBattleFormat('1v1');
                  if (activePickSlot === 'ally2' || activePickSlot === 'ally3') {
                    setActivePickSlot('p1');
                  }
                }}
                className={`px-2.5 py-1 rounded text-xs font-bold whitespace-nowrap ${
                  battleFormat === '1v1' ? 'bg-sky-400 text-slate-950' : 'text-slate-300'
                }`}
              >
                1v1
              </button>
              <button
                type="button"
                onClick={() => setBattleFormat('3v3')}
                className={`px-2.5 py-1 rounded text-xs font-bold whitespace-nowrap ${
                  battleFormat === '3v3' ? 'bg-sky-400 text-slate-950' : 'text-slate-300'
                }`}
              >
                3v3 Team
              </button>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              soundEngine.playMenuClick();
              setShowStageModal(true);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/15 hover:border-amber-400 bg-slate-900 text-xs font-semibold"
          >
            <Globe className="w-3.5 h-3.5 text-sky-400 shrink-0" />
            <span className="max-w-[130px] truncate text-white">{stageCfg.name}</span>
          </button>

          <div className="flex rounded-lg border border-white/10 bg-slate-950 p-0.5">
            {(['easy', 'normal', 'hard', 'expert'] as Difficulty[]).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDifficulty(d)}
                className={`px-2 py-1 rounded text-[11px] font-semibold capitalize ${
                  difficulty === d ? 'bg-amber-500 text-slate-950 font-bold' : 'text-slate-400'
                }`}
              >
                {d}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleRandomize}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-white/15 hover:border-amber-400 text-xs font-semibold text-slate-200"
          >
            <Shuffle className="w-3.5 h-3.5 text-amber-400" />
            Random
          </button>

          <button
            type="button"
            onClick={handleLaunch}
            className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-sm whitespace-nowrap shadow-[0_0_20px_rgba(245,158,11,0.35)]"
          >
            <Play className="w-4 h-4 fill-current" />
            Start Battle
          </button>
        </div>
      </div>

      {/* Main 3-Column Fighting Select: [1P Poster]  [CENTER CASES GRID]  [2P Poster + 3D] */}
      <div className="max-w-[1560px] w-full mx-auto px-3 sm:px-4 py-3 flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3">
        {/* LEFT COLUMN: 1P Selected Fighter Poster & Transformations */}
        <div
          className={`lg:col-span-3 rounded-xl border bg-[#0A1122]/90 p-3.5 flex flex-col justify-between gap-2.5 lg:overflow-y-auto transition-colors ${
            activePickSlot !== 'p2' ? 'border-sky-400/80' : 'border-white/12'
          }`}
        >
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Users className="w-4 h-4 text-sky-400" />
                <span className="font-display text-xs font-bold uppercase tracking-wider text-sky-400">
                  1P Fighter · DP {teamDpTotal}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setActivePickSlot('p1')}
                className={`px-2.5 py-1 rounded text-[10px] font-bold ${
                  activePickSlot === 'p1'
                    ? 'bg-sky-400 text-slate-950'
                    : 'bg-slate-950 border border-white/15 text-slate-300 hover:text-white'
                }`}
              >
                {activePickSlot === 'p1' ? 'Picking 1P' : 'Pick 1P'}
              </button>
            </div>

            {/* Big 1P Anime Poster Card */}
            <div className="relative aspect-[4/3.6] w-full rounded-xl border-2 border-sky-400/60 overflow-hidden bg-slate-950">
              <FighterCaseEmblem character={playerCfg} form={playerForm} closeup />
              <div className="absolute top-2 left-2 px-2 py-0.5 rounded bg-black/75 border border-amber-400/40 font-mono-num text-xs font-black text-amber-300">
                DP {playerDp}
              </div>
              <div className="absolute top-2 right-2 px-2 py-0.5 rounded bg-sky-400 text-slate-950 font-display text-[10px] font-extrabold">
                1P · Lv {playerProg.level}
              </div>
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black via-black/80 to-transparent px-3 pt-5 pb-2">
                <div className="font-display text-lg font-bold text-white leading-tight truncate">
                  {playerCfg.name}
                </div>
                <div className="text-xs text-sky-300 font-semibold truncate">{playerForm.name}</div>
              </div>
            </div>

            {/* 1P Stats & Moves */}
            <div className="grid grid-cols-3 gap-1.5 text-center">
              <div className="rounded-lg bg-slate-950 border border-white/10 py-1.5 px-1">
                <div className="text-[9px] text-slate-400 uppercase">HP</div>
                <div className="font-mono-num text-xs font-bold text-white">
                  {(playerCfg.maxHp + playerProg.bonusHp * 1600).toLocaleString()}
                </div>
              </div>
              <div className="rounded-lg bg-slate-950 border border-white/10 py-1.5 px-1">
                <div className="text-[9px] text-slate-400 uppercase">ATK</div>
                <div className="font-mono-num text-xs font-bold text-amber-300">
                  {Math.round((playerCfg.baseAttack + playerProg.bonusAttack * 4) * playerForm.powerMult)}
                </div>
              </div>
              <div className="rounded-lg bg-slate-950 border border-white/10 py-1.5 px-1">
                <div className="text-[9px] text-slate-400 uppercase">SPD</div>
                <div className="font-mono-num text-xs font-bold text-sky-300">
                  {Math.round((playerCfg.baseSpeed + playerProg.bonusSpeed * 2) * playerForm.speedMult)}
                </div>
              </div>
            </div>

            <div className="text-[11px] text-slate-300 bg-slate-950/75 border border-white/10 rounded-lg px-2.5 py-2">
              <div className="truncate">
                <span className="text-slate-400">Super:</span> {playerForm.superName}
              </div>
              <div className="truncate mt-0.5">
                <span className="text-amber-400 font-semibold">Ultimate:</span>{' '}
                {playerForm.ultimateName}
              </div>
            </div>

            <div>
              <div className="text-[11px] font-semibold text-slate-400 mb-1.5">
                Forms ({playerCfg.forms.length})
              </div>
              <FormCasesStrip
                character={playerCfg}
                selectedFormIndex={safePlayerFormIdx}
                onSelectForm={(idx) => {
                  setActivePickSlot('p1');
                  setPlayerFormIdx(idx);
                }}
                accentTone="sky"
              />
            </div>
          </div>

          {mode === 'free' && battleFormat === '3v3' && (
            <div className="grid grid-cols-2 gap-1.5 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => setActivePickSlot('ally2')}
                className={`flex items-center gap-1.5 rounded-lg border p-1.5 text-left ${
                  activePickSlot === 'ally2'
                    ? 'border-emerald-400 bg-emerald-500/15'
                    : 'border-white/10 bg-slate-950/80'
                }`}
              >
                <div className="w-7 h-7 shrink-0 rounded overflow-hidden">
                  <FighterCaseEmblem character={ally2Cfg} closeup />
                </div>
                <div className="min-w-0">
                  <div className="text-[9px] font-bold text-emerald-400 uppercase">Ally 2</div>
                  <div className="text-[10px] font-bold text-white truncate">{ally2Cfg.name}</div>
                </div>
              </button>
              <button
                type="button"
                onClick={() => setActivePickSlot('ally3')}
                className={`flex items-center gap-1.5 rounded-lg border p-1.5 text-left ${
                  activePickSlot === 'ally3'
                    ? 'border-amber-400 bg-amber-500/15'
                    : 'border-white/10 bg-slate-950/80'
                }`}
              >
                <div className="w-7 h-7 shrink-0 rounded overflow-hidden">
                  <FighterCaseEmblem character={ally3Cfg} closeup />
                </div>
                <div className="min-w-0">
                  <div className="text-[9px] font-bold text-amber-400 uppercase">Ally 3</div>
                  <div className="text-[10px] font-bold text-white truncate">{ally3Cfg.name}</div>
                </div>
              </button>
            </div>
          )}
        </div>

        {/* CENTER HERO: ALL FIGHTER CASES GRID (IMMEDIATELY VISIBLE!) */}
        <div className="lg:col-span-6 rounded-xl border border-white/15 bg-[#080E1C]/95 p-3.5 flex flex-col gap-2.5 min-h-[440px] lg:min-h-0">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2 shrink-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-display text-xs font-bold uppercase tracking-wider text-slate-300 mr-1">
                Select For:
              </span>
              <button
                type="button"
                onClick={() => setActivePickSlot('p1')}
                className={`px-3 py-1 rounded-lg text-xs font-bold ${
                  activePickSlot === 'p1'
                    ? 'bg-sky-400 text-slate-950'
                    : 'bg-slate-950 border border-white/10 text-slate-300'
                }`}
              >
                1P · {playerCfg.name}
              </button>
              <button
                type="button"
                onClick={() => setActivePickSlot('p2')}
                className={`px-3 py-1 rounded-lg text-xs font-bold ${
                  activePickSlot === 'p2'
                    ? 'bg-rose-500 text-white'
                    : 'bg-slate-950 border border-white/10 text-slate-300'
                }`}
              >
                2P · {enemyCfg.name}
              </button>
              <button
                type="button"
                onClick={handleSwapMatchup}
                title="Swap 1P and 2P"
                className="px-2.5 py-1 rounded-lg bg-slate-950 border border-white/10 hover:border-amber-400 text-xs font-semibold text-slate-300 flex items-center gap-1"
              >
                <ArrowLeftRight className="w-3 h-3 text-amber-400" />
                Swap
              </button>
            </div>

            <span className="font-mono-num text-[11px] text-emerald-400 font-semibold">
              {CHARACTERS.length} Fighters · Free
            </span>
          </div>

          <CharacterCasesGrid
            characters={CHARACTERS}
            onSelectCharacter={(cid) => handleSelectFormCase(cid, 0)}
            onSelectFormCase={handleSelectFormCase}
            slotMarks={slotMarks}
            activeTargetLabel={targetHint}
            maxHeightClass="flex-1 min-h-0"
            columnsClass="grid-cols-3 sm:grid-cols-4 md:grid-cols-5 xl:grid-cols-5 gap-2"
            defaultViewMode="grouped"
          />
        </div>

        {/* RIGHT COLUMN: 2P Opponent Poster + Live 3D Showcase */}
        <div
          className={`lg:col-span-3 rounded-xl border bg-[#0A1122]/90 p-3.5 flex flex-col justify-between gap-2.5 lg:overflow-y-auto transition-colors ${
            activePickSlot === 'p2' ? 'border-rose-500/80' : 'border-white/12'
          }`}
        >
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Swords className="w-4 h-4 text-rose-400" />
                <span className="font-display text-xs font-bold uppercase tracking-wider text-rose-400">
                  2P Opponent · DP {enemyDp}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setActivePickSlot('p2')}
                className={`px-2.5 py-1 rounded text-[10px] font-bold ${
                  activePickSlot === 'p2'
                    ? 'bg-rose-500 text-white'
                    : 'bg-slate-950 border border-white/15 text-slate-300 hover:text-white'
                }`}
              >
                {activePickSlot === 'p2' ? 'Picking 2P' : 'Pick 2P'}
              </button>
            </div>

            {/* Compact 2P Poster Header */}
            <div className="flex items-center gap-2.5 rounded-xl border border-rose-500/40 bg-slate-950/90 p-2">
              <div className="w-16 h-16 rounded-lg overflow-hidden border border-rose-400/50 shrink-0">
                <FighterCaseEmblem character={enemyCfg} form={enemyForm} closeup />
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-display text-base font-bold text-white truncate">
                  {enemyCfg.name}
                </div>
                <div className="text-xs text-rose-300 font-semibold truncate">{enemyForm.name}</div>
                <div className="text-[10px] text-slate-400 truncate mt-0.5">
                  {enemyForm.ultimateName}
                </div>
              </div>
            </div>

            <div>
              <div className="text-[11px] font-semibold text-slate-400 mb-1.5">
                2P Forms ({enemyCfg.forms.length})
              </div>
              <FormCasesStrip
                character={enemyCfg}
                selectedFormIndex={safeEnemyFormIdx}
                onSelectForm={(idx) => {
                  setActivePickSlot('p2');
                  setEnemyFormIdx(idx);
                }}
                accentTone="rose"
              />
            </div>
          </div>

          {/* Live 3D Model Showcase for Active Selected Slot */}
          <div className="rounded-xl border border-white/10 bg-slate-950/90 flex flex-col overflow-hidden flex-1 min-h-[190px]">
            <div className="px-3 py-1.5 border-b border-white/10 flex items-center justify-between bg-slate-900/80">
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
                {inspectedPreview.slotLabel}
              </span>
              <span className="text-[11px] font-semibold text-white truncate max-w-[140px]">
                {inspectedPreview.cfg.name}
              </span>
            </div>
            <div ref={previewRef} className="flex-1 min-h-[160px]" />
          </div>
        </div>
      </div>

      {/* 24-Arena Stage Modal */}
      {showStageModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/92 flex items-center justify-center p-4">
          <div className="max-w-4xl w-full max-h-[85dvh] rounded-2xl border border-amber-400/35 bg-[#0A1020] flex flex-col overflow-hidden">
            <div className="px-4 py-3.5 border-b border-white/10 flex items-center justify-between">
              <div>
                <div className="text-[10px] uppercase tracking-widest text-sky-400 font-semibold">
                  Interactive 3D Battlefields
                </div>
                <h3 className="font-display text-lg font-bold text-white">
                  SELECT ARENA STAGE ({STAGES.length} ARENAS)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowStageModal(false)}
                className="p-2 rounded-lg bg-slate-900 border border-white/10 hover:bg-slate-800 text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
              {STAGES.map((st) => {
                const active = st.id === stageId;
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playMenuClick();
                      setStageId(st.id);
                      setShowStageModal(false);
                    }}
                    className={`text-left rounded-xl border p-3 transition-all flex items-center gap-3 ${
                      active
                        ? 'bg-amber-500/20 border-amber-400 text-white'
                        : 'bg-slate-900/80 border-white/10 text-slate-300 hover:border-white/30'
                    }`}
                  >
                    <span
                      className="w-4 h-10 rounded-sm shrink-0 border border-white/20"
                      style={{
                        background: `linear-gradient(180deg, ${st.skyTop}, ${st.groundPrimary})`,
                      }}
                    />
                    <div className="min-w-0">
                      <div className="font-display text-sm font-bold text-white truncate">
                        {st.name}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">{st.subtitle}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
