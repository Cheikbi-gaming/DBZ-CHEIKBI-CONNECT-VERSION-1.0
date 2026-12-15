import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Check, Coins, History, Lock, ShoppingBag } from 'lucide-react';
import { getCharacterById, SHOP_EXCLUSIVE_CHARACTERS } from '../game/characters';
import { PreviewEngine } from '../game/PreviewEngine';
import { SHOP_ITEMS } from '../game/shopCatalog';
import { soundEngine } from '../game/SoundEngine';
import { SaveData, ShopItem } from '../game/types';
import { CharacterPosterCase } from './CharacterCasesGrid';

interface ShopScreenProps {
  saveData: SaveData;
  onBack: () => void;
  onPurchaseItem: (item: ShopItem) => void;
}

type ShopTab = 'character' | 'aura' | 'costume' | 'ability' | 'victory' | 'history';

export const ShopScreen: React.FC<ShopScreenProps> = ({
  saveData,
  onBack,
  onPurchaseItem,
}) => {
  const [tab, setTab] = useState<ShopTab>('character');
  const [selectedItem, setSelectedItem] = useState<ShopItem>(SHOP_ITEMS[0]);
  const [confirmItem, setConfirmItem] = useState<ShopItem | null>(null);

  const previewRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<PreviewEngine | null>(null);

  const previewCharId = selectedItem.charId ?? 'goku';
  const previewAura = selectedItem.category === 'aura' ? selectedItem.colorHex : undefined;
  const previewCostume = selectedItem.category === 'costume' ? selectedItem.id : undefined;

  useEffect(() => {
    const el = previewRef.current;
    if (!el) return;
    const engine = new PreviewEngine(el, previewCharId, 0, previewAura, previewCostume);
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    engineRef.current?.setCharacter(previewCharId, 0, previewAura, previewCostume);
  }, [previewCharId, previewAura, previewCostume]);

  const isOwned = (item: ShopItem) => {
    if (item.category === 'character' && item.charId) {
      return saveData.purchasedShopCharacters.includes(item.charId);
    }
    return saveData.purchasedItems.includes(item.id);
  };

  const filteredItems = SHOP_ITEMS.filter((i) => i.category === tab);

  return (
    <div className="w-full h-full overflow-y-auto bg-[#070B14] text-slate-100 p-4 sm:p-6">
      <div className="max-w-7xl mx-auto flex flex-col gap-5">
        {/* Header */}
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
              <div className="text-[11px] uppercase tracking-[0.22em] text-amber-400 font-semibold">
                In-Game Zeni Store · No Real Money
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
                CAPSULE CORP SHOP
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 bg-slate-900 border border-amber-500/35 rounded-lg px-4 py-2">
            <Coins className="w-4 h-4 text-amber-400" />
            <span className="font-mono-num text-sm font-bold text-amber-300">
              {saveData.coins.toLocaleString()} Zeni
            </span>
          </div>
        </div>

        {/* Category Tabs */}
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'character', label: `Exclusive Fighters (${SHOP_EXCLUSIVE_CHARACTERS.length})` },
              { id: 'aura', label: 'Auras' },
              { id: 'costume', label: 'Costumes' },
              { id: 'ability', label: 'Special Abilities' },
              { id: 'victory', label: 'Victory FX' },
              { id: 'history', label: 'Purchase History' },
            ] as { id: ShopTab; label: string }[]
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                soundEngine.playMenuClick();
                setTab(t.id);
                const first = SHOP_ITEMS.find((i) => i.category === t.id);
                if (first) setSelectedItem(first);
              }}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                tab === t.id
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-slate-900 border border-white/10 text-slate-300 hover:bg-slate-800'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Catalog List or History */}
          <div className="lg:col-span-7">
            {tab === 'history' ? (
              <div className="rounded-xl border border-white/10 bg-slate-900/80 p-4 flex flex-col gap-2">
                <h3 className="font-display font-bold text-white flex items-center gap-2 mb-2">
                  <History className="w-4 h-4 text-sky-400" />
                  Purchase Receipts ({saveData.purchaseHistory.length})
                </h3>
                {saveData.purchaseHistory.length === 0 ? (
                  <p className="text-xs text-slate-400 py-6 text-center">
                    No purchases yet. Earn Zeni in Story Mode, Free Battle, Boss Rush, or Missions!
                  </p>
                ) : (
                  saveData.purchaseHistory.map((r, i) => (
                    <div
                      key={`${r.id}_${i}`}
                      className="flex items-center justify-between rounded-lg bg-slate-950/75 border border-white/10 px-3.5 py-2.5 text-xs"
                    >
                      <div>
                        <div className="font-semibold text-white">{r.itemName}</div>
                        <div className="text-slate-400 capitalize">
                          {r.category} · {new Date(r.timestamp).toLocaleDateString()}
                        </div>
                      </div>
                      <span className="font-mono-num text-amber-300 font-bold">
                        -{r.price.toLocaleString()} Zeni
                      </span>
                    </div>
                  ))
                )}
              </div>
            ) : tab === 'character' ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {filteredItems.map((item) => {
                  const owned = isOwned(item);
                  const active = selectedItem.id === item.id;
                  const charCfg = getCharacterById(item.charId ?? 'goku');
                  return (
                    <CharacterPosterCase
                      key={item.id}
                      character={charCfg}
                      selected={active}
                      slotMarks={
                        active
                          ? [
                              {
                                charId: charCfg.id,
                                label: owned ? 'OWNED' : 'FREE',
                                ringClass: 'border-amber-400 ring-2 ring-amber-400/75',
                                badgeBgClass: 'bg-amber-400 text-slate-950',
                              },
                            ]
                          : []
                      }
                      footerLabel={owned ? 'Free / Unlocked' : item.price === 0 ? 'FREE' : `${item.price} Z`}
                      onClick={() => setSelectedItem(item)}
                    />
                  );
                })}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {filteredItems.map((item) => {
                  const owned = isOwned(item);
                  const active = selectedItem.id === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        soundEngine.playMenuClick();
                        setSelectedItem(item);
                      }}
                      className={`text-left rounded-xl border p-3.5 transition-all ${
                        active
                          ? 'bg-amber-500/15 border-amber-400/70'
                          : 'bg-slate-900/80 border-white/10 hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="font-display font-bold text-sm text-white">
                          {item.name}
                        </div>
                        {owned ? (
                          <span className="text-[11px] font-semibold text-emerald-400 flex items-center gap-1 shrink-0">
                            <Check className="w-3.5 h-3.5" />
                            Free / Owned
                          </span>
                        ) : (
                          <span className="font-mono-num text-xs font-bold text-amber-300 shrink-0">
                            {item.price === 0 ? 'FREE' : `${item.price.toLocaleString()} Z`}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-400 mt-1 line-clamp-2">
                        {item.description}
                      </div>
                      {item.statTag && (
                        <div className="text-[11px] text-sky-300 font-mono-num mt-1.5">
                          {item.statTag}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Live 3D Item Inspector */}
          <div className="lg:col-span-5 rounded-xl border border-white/10 bg-slate-950/80 flex flex-col overflow-hidden">
            <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between">
              <div>
                <div className="text-[11px] uppercase tracking-widest text-amber-400 font-semibold">
                  {selectedItem.category === 'character'
                    ? 'Free Battle & Training Exclusive'
                    : 'Equippable Upgrade'}
                </div>
                <div className="font-display text-lg font-bold text-white">{selectedItem.name}</div>
              </div>
              <ShoppingBag className="w-5 h-5 text-amber-400" />
            </div>

            <div ref={previewRef} className="min-h-[250px] flex-1" />

            <div className="p-4 border-t border-white/10 bg-slate-900/80 flex flex-col gap-3">
              {selectedItem.charId ? (
                (() => {
                  const cfg = getCharacterById(selectedItem.charId);
                  return (
                    <div className="grid grid-cols-4 gap-2 text-center bg-slate-950 rounded-lg p-2.5 border border-white/10">
                      <div>
                        <div className="text-[10px] text-slate-400">HP</div>
                        <div className="font-mono-num text-xs font-bold text-white">
                          {cfg.maxHp.toLocaleString()}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-400">ATK</div>
                        <div className="font-mono-num text-xs font-bold text-amber-300">
                          {cfg.baseAttack}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-400">DEF</div>
                        <div className="font-mono-num text-xs font-bold text-sky-300">
                          {cfg.baseDefense}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-400">SPD</div>
                        <div className="font-mono-num text-xs font-bold text-emerald-300">
                          {cfg.baseSpeed}
                        </div>
                      </div>
                    </div>
                  );
                })()
              ) : (
                <p className="text-xs text-slate-300">{selectedItem.description}</p>
              )}

              {selectedItem.category === 'character' && (
                <p className="text-[11px] text-slate-400">
                  Note: Shop-exclusive fighters are playable in Free Battle, Training, Boss Rush, and
                  Survival — never Story Mode.
                </p>
              )}

              {(() => {
                const owned = isOwned(selectedItem);
                const canAfford = saveData.coins >= selectedItem.price;
                return (
                  <button
                    type="button"
                    disabled={owned || !canAfford}
                    onClick={() => {
                      soundEngine.playMenuClick();
                      setConfirmItem(selectedItem);
                    }}
                    className={`w-full py-2.5 rounded-lg font-display font-bold text-sm flex items-center justify-center gap-2 transition-colors ${
                      owned
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 cursor-default'
                        : canAfford
                        ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {owned ? (
                      <>
                        <Check className="w-4 h-4" />
                        Permanently Unlocked
                      </>
                    ) : canAfford ? (
                      <>Purchase for {selectedItem.price.toLocaleString()} Zeni</>
                    ) : (
                      <>
                        <Lock className="w-4 h-4" />
                        Need {(selectedItem.price - saveData.coins).toLocaleString()} More Zeni
                      </>
                    )}
                  </button>
                );
              })()}
            </div>
          </div>
        </div>
      </div>

      {/* Purchase Confirmation Modal */}
      {confirmItem && (
        <div className="fixed inset-0 z-50 bg-slate-950/88 flex items-center justify-center p-4">
          <div className="max-w-md w-full rounded-2xl border border-amber-400/40 bg-slate-900 p-6 flex flex-col gap-4">
            <h3 className="font-display text-xl font-bold text-white">Confirm Purchase</h3>
            <p className="text-sm text-slate-300">
              Unlock <strong className="text-white">{confirmItem.name}</strong> for{' '}
              <strong className="font-mono-num text-amber-300">
                {confirmItem.price.toLocaleString()} Zeni
              </strong>
              ?
            </p>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setConfirmItem(null)}
                className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onPurchaseItem(confirmItem);
                  soundEngine.playTransform();
                  setConfirmItem(null);
                }}
                className="px-5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-xs font-bold text-slate-950"
              >
                Purchase
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
