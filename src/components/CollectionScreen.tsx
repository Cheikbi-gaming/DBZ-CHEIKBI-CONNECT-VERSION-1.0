import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Plus, Sparkles } from 'lucide-react';
import { CHARACTERS, getCharacterById } from '../game/characters';
import { PreviewEngine } from '../game/PreviewEngine';
import { getCharacterProg } from '../game/saveSystem';
import { SHOP_ITEMS } from '../game/shopCatalog';
import { soundEngine } from '../game/SoundEngine';
import { SaveData } from '../game/types';
import {
  CaseSlotMark,
  CharacterCasesGrid,
  FormCasesStrip,
} from './CharacterCasesGrid';

interface CollectionScreenProps {
  saveData: SaveData;
  onBack: () => void;
  onUpgradeStat: (
    charId: string,
    stat: 'bonusHp' | 'bonusAttack' | 'bonusDefense' | 'bonusSpeed' | 'bonusKi'
  ) => void;
  onEquipGear: (
    charId: string,
    slot: 'equippedAuraId' | 'equippedCostumeId' | 'equippedAbilityId',
    itemId: string | undefined
  ) => void;
}

export const CollectionScreen: React.FC<CollectionScreenProps> = ({
  saveData,
  onBack,
  onUpgradeStat,
  onEquipGear,
}) => {
  const playableChars = CHARACTERS;

  const [selectedId, setSelectedId] = useState<string>(playableChars[0]?.id ?? 'goku');
  const [formIdx, setFormIdx] = useState<number>(0);

  const cfg = getCharacterById(selectedId);
  const prog = getCharacterProg(saveData, selectedId);
  const safeFormIdx = Math.min(formIdx, cfg.forms.length - 1);

  const customAuraHex = prog.equippedAuraId
    ? SHOP_ITEMS.find((i) => i.id === prog.equippedAuraId)?.colorHex
    : undefined;

  const previewRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<PreviewEngine | null>(null);

  useEffect(() => {
    const el = previewRef.current;
    if (!el) return;
    const engine = new PreviewEngine(
      el,
      selectedId,
      safeFormIdx,
      customAuraHex,
      prog.equippedCostumeId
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
      selectedId,
      safeFormIdx,
      customAuraHex,
      prog.equippedCostumeId
    );
  }, [selectedId, safeFormIdx, customAuraHex, prog.equippedCostumeId]);

  const ownedAuras = SHOP_ITEMS.filter(
    (i) => i.category === 'aura' && saveData.purchasedItems.includes(i.id)
  );
  const ownedCostumes = SHOP_ITEMS.filter(
    (i) => i.category === 'costume' && saveData.purchasedItems.includes(i.id)
  );
  const ownedAbilities = SHOP_ITEMS.filter(
    (i) => i.category === 'ability' && saveData.purchasedItems.includes(i.id)
  );

  const slotMarks: CaseSlotMark[] = useMemo(
    () => [
      {
        charId: selectedId,
        formIndex: safeFormIdx,
        label: `Lv${prog.level}`,
        ringClass: 'border-sky-400 ring-2 ring-sky-400/70',
        badgeBgClass: 'bg-sky-400 text-slate-950',
      },
    ],
    [selectedId, safeFormIdx, prog.level]
  );

  const xpNeeded = prog.level * 220;

  return (
    <div className="w-full h-full overflow-y-auto bg-[#070B14] text-slate-100 p-4 sm:p-6">
      <div className="max-w-[1440px] mx-auto flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                soundEngine.playMenuClick();
                onBack();
              }}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 border border-white/10 hover:bg-slate-800 text-xs font-semibold"
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </button>
            <div>
              <div className="text-[11px] uppercase tracking-[0.22em] text-sky-400 font-semibold">
                Sparking! ZERO Roster · RPG Loadouts
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
                CHARACTER COLLECTION
              </h2>
            </div>
          </div>

          <div className="text-xs text-slate-400">
            Unlocked Fighters:{' '}
            <strong className="font-mono-num text-white">{playableChars.length}</strong>
          </div>
        </div>

        {/* Top Split: 3D Model Showcase + RPG Stat Upgrades */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* 3D Model & Transformation Form Cases */}
          <div className="lg:col-span-6 rounded-xl border border-white/10 bg-slate-950/85 flex flex-col overflow-hidden">
            <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between gap-2">
              <div>
                <div className="font-display text-lg font-bold text-white">{cfg.name}</div>
                <div className="text-xs text-slate-400">
                  {cfg.title} · {cfg.fightingStyle} · {cfg.race}
                </div>
              </div>
              <div className="text-right text-xs">
                <div className="font-mono-num font-bold text-amber-300">Lv {prog.level}</div>
                {prog.statPoints > 0 && (
                  <div className="text-[10px] text-emerald-400 font-semibold">
                    +{prog.statPoints} pts ready
                  </div>
                )}
              </div>
            </div>

            <div ref={previewRef} className="min-h-[260px] flex-1" />

            <div className="p-3.5 border-t border-white/10 bg-slate-900/75">
              <div className="text-xs font-semibold text-slate-300 mb-2">
                Transformation Cases ({cfg.forms.length})
              </div>
              <FormCasesStrip
                character={cfg}
                selectedFormIndex={safeFormIdx}
                onSelectForm={setFormIdx}
                accentTone="amber"
              />
            </div>
          </div>

          {/* RPG Upgrades & Shop Equipment */}
          <div className="lg:col-span-6 rounded-xl border border-white/10 bg-slate-900/80 p-4 flex flex-col gap-4">
            <div>
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="font-bold text-white">
                  Level <span className="font-mono-num text-amber-300">{prog.level}</span>
                </span>
                <span className="font-mono-num text-slate-400">
                  {prog.xp} / {xpNeeded} XP
                </span>
              </div>
              <div className="h-2 rounded-full bg-slate-950 overflow-hidden border border-white/10">
                <div
                  className="h-full bg-sky-400"
                  style={{ width: `${Math.min(100, (prog.xp / xpNeeded) * 100)}%` }}
                />
              </div>
              <div className="text-xs text-emerald-400 font-semibold mt-2 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                Available Stat Points:{' '}
                <span className="font-mono-num">{prog.statPoints}</span>
              </div>
            </div>

            {/* Stat Allocation */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {(
                [
                  { key: 'bonusHp', label: 'Max Vitality', base: cfg.maxHp + prog.bonusHp * 1600 },
                  {
                    key: 'bonusAttack',
                    label: 'Strike Attack',
                    base: cfg.baseAttack + prog.bonusAttack * 4,
                  },
                  {
                    key: 'bonusDefense',
                    label: 'Guard Defense',
                    base: cfg.baseDefense + prog.bonusDefense * 4,
                  },
                  {
                    key: 'bonusSpeed',
                    label: 'Flight Speed',
                    base: cfg.baseSpeed + prog.bonusSpeed * 2,
                  },
                  {
                    key: 'bonusKi',
                    label: 'Starting Ki',
                    base: 240 + prog.bonusKi * 18,
                  },
                ] as const
              ).map((s) => (
                <div
                  key={s.key}
                  className="flex items-center justify-between rounded-lg bg-slate-950/75 border border-white/10 px-3 py-2 text-xs"
                >
                  <div>
                    <div className="text-slate-300 font-medium">{s.label}</div>
                    <div className="font-mono-num text-white font-bold">
                      {s.base.toLocaleString()}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={prog.statPoints <= 0}
                    onClick={() => {
                      soundEngine.playMenuClick();
                      onUpgradeStat(selectedId, s.key);
                    }}
                    className={`flex items-center gap-1 px-2.5 py-1.5 rounded font-semibold ${
                      prog.statPoints > 0
                        ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Upgrade
                  </button>
                </div>
              ))}
            </div>

            {/* Shop Loadout Equip */}
            <div className="border-t border-white/10 pt-3 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Custom Aura</label>
                <select
                  value={prog.equippedAuraId ?? ''}
                  onChange={(e) =>
                    onEquipGear(selectedId, 'equippedAuraId', e.target.value || undefined)
                  }
                  className="w-full bg-slate-950 border border-white/10 rounded px-2.5 py-1.5 text-xs text-white"
                >
                  <option value="">Default Form Aura</option>
                  {ownedAuras.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Custom Costume</label>
                <select
                  value={prog.equippedCostumeId ?? ''}
                  onChange={(e) =>
                    onEquipGear(selectedId, 'equippedCostumeId', e.target.value || undefined)
                  }
                  className="w-full bg-slate-950 border border-white/10 rounded px-2.5 py-1.5 text-xs text-white"
                >
                  <option value="">Default Character Outfit</option>
                  {ownedCostumes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Special Scroll</label>
                <select
                  value={prog.equippedAbilityId ?? ''}
                  onChange={(e) =>
                    onEquipGear(selectedId, 'equippedAbilityId', e.target.value || undefined)
                  }
                  className="w-full bg-slate-950 border border-white/10 rounded px-2.5 py-1.5 text-xs text-white"
                >
                  <option value="">None Equipped</option>
                  {ownedAbilities.map((ab) => (
                    <option key={ab.id} value={ab.id}>
                      {ab.name} ({ab.statTag})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Full-Width Character Cases Selector */}
        <div className="rounded-xl border border-white/10 bg-slate-900/80 p-4">
          <CharacterCasesGrid
            characters={playableChars}
            onSelectCharacter={(id) => {
              setSelectedId(id);
              setFormIdx(0);
            }}
            onSelectFormCase={(id, idx) => {
              setSelectedId(id);
              setFormIdx(idx);
            }}
            slotMarks={slotMarks}
            activeTargetLabel={`Inspecting: ${cfg.name}`}
            maxHeightClass="max-h-[380px]"
          />
        </div>
      </div>
    </div>
  );
};
