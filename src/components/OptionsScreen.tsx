import React, { useEffect, useState } from 'react';
import { ArrowLeft, Check, RotateCcw, Save, Volume2 } from 'lucide-react';
import { DEFAULT_OPTIONS } from '../game/saveSystem';
import { soundEngine } from '../game/SoundEngine';
import { Difficulty, GameOptions } from '../game/types';

interface OptionsScreenProps {
  options: GameOptions;
  onBack: () => void;
  onSaveOptions: (next: GameOptions) => void;
}

type OptionTab = 'graphics' | 'audio' | 'controls' | 'gameplay';

export const OptionsScreen: React.FC<OptionsScreenProps> = ({
  options,
  onBack,
  onSaveOptions,
}) => {
  const [tab, setTab] = useState<OptionTab>('graphics');
  const [draft, setDraft] = useState<GameOptions>(() => structuredClone(options));
  const [listeningKey, setListeningKey] = useState<keyof GameOptions['controls']['bindings'] | null>(
    null
  );
  const [savedNotice, setSavedNotice] = useState<string>('');

  useEffect(() => {
    if (!listeningKey) return;
    const onKey = (e: KeyboardEvent) => {
      e.preventDefault();
      if (e.code === 'Escape') {
        setListeningKey(null);
        return;
      }
      setDraft((prev) => ({
        ...prev,
        controls: {
          ...prev.controls,
          bindings: {
            ...prev.controls.bindings,
            [listeningKey]: e.code,
          },
        },
      }));
      setListeningKey(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [listeningKey]);

  const applyAndSave = () => {
    onSaveOptions(draft);
    soundEngine.applyOptions(draft.audio);
    if (!draft.audio.muted) {
      soundEngine.startMusic(soundEngine.getCurrentTrack() ?? 'title_theme');
    }
    soundEngine.playMenuClick();
    setSavedNotice('Settings saved & applied!');
    setTimeout(() => setSavedNotice(''), 2000);
  };

  const resetDefaults = () => {
    const fresh = structuredClone(DEFAULT_OPTIONS);
    setDraft(fresh);
    onSaveOptions(fresh);
    soundEngine.applyOptions(fresh.audio);
    soundEngine.playMenuClick();
    setSavedNotice('Defaults restored.');
  };

  const bindingLabels: { key: keyof GameOptions['controls']['bindings']; label: string }[] = [
    { key: 'rush', label: 'Light / Rush Attack' },
    { key: 'heavy', label: 'Heavy Smash' },
    { key: 'kiBlast', label: 'Ki Blast' },
    { key: 'charge', label: 'Charge Ki' },
    { key: 'guard', label: 'Guard / Deflect' },
    { key: 'dodge', label: 'Quick Dodge' },
    { key: 'vanish', label: 'Z-Vanish Teleport' },
    { key: 'grab', label: 'Guard-Break Grab' },
    { key: 'transform', label: 'Transform' },
    { key: 'super1', label: 'Super Attack' },
    { key: 'ultimate', label: 'Ultimate Attack' },
    { key: 'heal', label: 'Senzu Capsule Heal' },
  ];

  return (
    <div className="w-full h-full overflow-y-auto bg-[#070B14] text-slate-100 p-4 sm:p-6">
      <div className="max-w-5xl mx-auto flex flex-col gap-5">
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
                Graphics · Audio · Controls · Gameplay
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">OPTIONS</h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {savedNotice && (
              <span className="text-xs font-semibold text-emerald-400 flex items-center gap-1">
                <Check className="w-4 h-4" />
                {savedNotice}
              </span>
            )}
            <button
              type="button"
              onClick={resetDefaults}
              className="px-3.5 py-2 rounded-lg bg-slate-900 border border-white/10 hover:bg-slate-800 text-xs font-semibold flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
            <button
              type="button"
              onClick={applyAndSave}
              className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold flex items-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" />
              Apply & Save
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {(['graphics', 'audio', 'controls', 'gameplay'] as OptionTab[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => {
                soundEngine.playMenuClick();
                setTab(t);
              }}
              className={`px-4 py-2 rounded-lg text-xs font-semibold capitalize ${
                tab === t
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-slate-900 border border-white/10 text-slate-300'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="rounded-xl border border-white/10 bg-slate-900/80 p-5">
          {tab === 'graphics' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="font-semibold text-slate-300 block mb-1.5">Quality Preset</label>
                <select
                  value={draft.graphics.quality}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      graphics: {
                        ...draft.graphics,
                        quality: e.target.value as GameOptions['graphics']['quality'],
                      },
                    })
                  }
                  className="w-full bg-slate-950 border border-white/15 rounded-lg px-3 py-2 text-white"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="ultra">Ultra</option>
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-300 block mb-1.5">
                  Resolution Scale ({Math.round(draft.graphics.resolutionScale * 100)}%)
                </label>
                <input
                  type="range"
                  min={0.6}
                  max={1.25}
                  step={0.05}
                  value={draft.graphics.resolutionScale}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      graphics: { ...draft.graphics, resolutionScale: Number(e.target.value) },
                    })
                  }
                  className="w-full accent-amber-400"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-300 block mb-1.5">FPS Target</label>
                <div className="flex gap-2">
                  {([30, 60] as const).map((fps) => (
                    <button
                      key={fps}
                      type="button"
                      onClick={() =>
                        setDraft({ ...draft, graphics: { ...draft.graphics, fpsLimit: fps } })
                      }
                      className={`flex-1 py-2 rounded-lg font-mono-num font-bold ${
                        draft.graphics.fpsLimit === fps
                          ? 'bg-sky-500 text-slate-950'
                          : 'bg-slate-950 border border-white/10'
                      }`}
                    >
                      {fps} FPS
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-300 block mb-1.5">Effects Detail</label>
                <div className="flex gap-2">
                  {(['reduced', 'full'] as const).map((eff) => (
                    <button
                      key={eff}
                      type="button"
                      onClick={() =>
                        setDraft({ ...draft, graphics: { ...draft.graphics, effects: eff } })
                      }
                      className={`flex-1 py-2 rounded-lg capitalize font-semibold ${
                        draft.graphics.effects === eff
                          ? 'bg-sky-500 text-slate-950'
                          : 'bg-slate-950 border border-white/10'
                      }`}
                    >
                      {eff}
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex items-center justify-between bg-slate-950/70 border border-white/10 rounded-lg px-3.5 py-2.5">
                <span className="font-semibold text-slate-200">Dynamic Shadows</span>
                <input
                  type="checkbox"
                  checked={draft.graphics.shadows}
                  onChange={(e) =>
                    setDraft({ ...draft, graphics: { ...draft.graphics, shadows: e.target.checked } })
                  }
                  className="accent-amber-400 w-4 h-4"
                />
              </label>

              <label className="flex items-center justify-between bg-slate-950/70 border border-white/10 rounded-lg px-3.5 py-2.5">
                <span className="font-semibold text-slate-200">Anti-Aliasing</span>
                <input
                  type="checkbox"
                  checked={draft.graphics.antialias}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      graphics: { ...draft.graphics, antialias: e.target.checked },
                    })
                  }
                  className="accent-amber-400 w-4 h-4"
                />
              </label>
            </div>
          )}

          {tab === 'audio' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              {(
                [
                  { key: 'masterVolume', label: 'Master Volume' },
                  { key: 'musicVolume', label: 'Music & Songs Volume' },
                  { key: 'sfxVolume', label: 'Combat SFX Volume' },
                  { key: 'voiceVolume', label: 'Voice Shouts Volume' },
                ] as const
              ).map((v) => (
                <div key={v.key} className="bg-slate-950/70 border border-white/10 rounded-lg p-3.5">
                  <div className="flex justify-between font-semibold text-slate-200 mb-2">
                    <span>{v.label}</span>
                    <span className="font-mono-num text-amber-300">
                      {Math.round(draft.audio[v.key] * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={draft.audio[v.key]}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        audio: { ...draft.audio, [v.key]: Number(e.target.value) },
                      })
                    }
                    className="w-full accent-amber-400"
                  />
                </div>
              ))}

              <label className="flex items-center justify-between bg-slate-950/70 border border-white/10 rounded-lg px-3.5 py-3">
                <span className="font-semibold text-slate-200">Mute All Audio</span>
                <input
                  type="checkbox"
                  checked={draft.audio.muted}
                  onChange={(e) =>
                    setDraft({ ...draft, audio: { ...draft.audio, muted: e.target.checked } })
                  }
                  className="accent-rose-500 w-4 h-4"
                />
              </label>

              <button
                type="button"
                onClick={() => {
                  soundEngine.applyOptions(draft.audio);
                  soundEngine.startMusic('battle_rock');
                  soundEngine.playTransform();
                }}
                className="flex items-center justify-center gap-2 bg-sky-500/20 border border-sky-400/50 hover:bg-sky-500/30 rounded-lg px-4 py-3 font-semibold text-sky-300"
              >
                <Volume2 className="w-4 h-4" />
                Test Song & Transform SFX
              </button>
            </div>
          )}

          {tab === 'controls' && (
            <div className="flex flex-col gap-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="font-semibold text-slate-300 block mb-1">
                    Mobile Touch Controls
                  </label>
                  <select
                    value={draft.controls.showMobileControls}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        controls: {
                          ...draft.controls,
                          showMobileControls: e.target.value as 'auto' | 'always' | 'off',
                        },
                      })
                    }
                    className="w-full bg-slate-950 border border-white/15 rounded-lg px-3 py-2 text-white"
                  >
                    <option value="auto">Auto (Touch / Small Screen)</option>
                    <option value="always">Always Show On-Screen Pad</option>
                    <option value="off">Off (Keyboard Only)</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-300 block mb-1">
                    Camera Sensitivity ({draft.controls.cameraSensitivity.toFixed(1)}x)
                  </label>
                  <input
                    type="range"
                    min={0.4}
                    max={2.0}
                    step={0.1}
                    value={draft.controls.cameraSensitivity}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        controls: { ...draft.controls, cameraSensitivity: Number(e.target.value) },
                      })
                    }
                    className="w-full accent-amber-400 mt-2"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-300 block mb-1">
                    Mobile Stick Sensitivity ({draft.controls.mobileSensitivity.toFixed(1)}x)
                  </label>
                  <input
                    type="range"
                    min={0.5}
                    max={2.0}
                    step={0.1}
                    value={draft.controls.mobileSensitivity}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        controls: { ...draft.controls, mobileSensitivity: Number(e.target.value) },
                      })
                    }
                    className="w-full accent-amber-400 mt-2"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {bindingLabels.map((b) => {
                  const isListening = listeningKey === b.key;
                  return (
                    <div
                      key={b.key}
                      className="flex items-center justify-between bg-slate-950/75 border border-white/10 rounded-lg px-3 py-2"
                    >
                      <span className="text-slate-200 font-medium">{b.label}</span>
                      <button
                        type="button"
                        onClick={() => setListeningKey(b.key)}
                        className={`font-mono-num px-2.5 py-1 rounded text-[11px] font-bold ${
                          isListening
                            ? 'bg-amber-500 text-slate-950'
                            : 'bg-slate-800 text-sky-300 hover:bg-slate-700'
                        }`}
                      >
                        {isListening ? 'Press Key...' : draft.controls.bindings[b.key]}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'gameplay' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="font-semibold text-slate-300 block mb-1.5">
                  Default AI Difficulty
                </label>
                <select
                  value={draft.gameplay.difficulty}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      gameplay: { ...draft.gameplay, difficulty: e.target.value as Difficulty },
                    })
                  }
                  className="w-full bg-slate-950 border border-white/15 rounded-lg px-3 py-2 text-white"
                >
                  <option value="easy">Easy</option>
                  <option value="normal">Normal</option>
                  <option value="hard">Hard</option>
                  <option value="expert">Expert</option>
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-300 block mb-1.5">Language</label>
                <select
                  value={draft.gameplay.language}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      gameplay: {
                        ...draft.gameplay,
                        language: e.target.value as GameOptions['gameplay']['language'],
                      },
                    })
                  }
                  className="w-full bg-slate-950 border border-white/15 rounded-lg px-3 py-2 text-white"
                >
                  <option value="English">English</option>
                  <option value="Español">Español</option>
                  <option value="Français">Français</option>
                  <option value="日本語">日本語</option>
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-300 block mb-1.5">
                  Default Flight Camera
                </label>
                <select
                  value={draft.gameplay.cameraModeDefault}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      gameplay: {
                        ...draft.gameplay,
                        cameraModeDefault: e.target.value as 'lockon' | 'freefly',
                      },
                    })
                  }
                  className="w-full bg-slate-950 border border-white/15 rounded-lg px-3 py-2 text-white"
                >
                  <option value="lockon">Lock-On Combat Tracking</option>
                  <option value="freefly">Free Flight Open Sky</option>
                </select>
              </div>

              <label className="flex items-center justify-between bg-slate-950/70 border border-white/10 rounded-lg px-3.5 py-2.5">
                <span className="font-semibold text-slate-200">Cutscene Subtitles</span>
                <input
                  type="checkbox"
                  checked={draft.gameplay.subtitles}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      gameplay: { ...draft.gameplay, subtitles: e.target.checked },
                    })
                  }
                  className="accent-amber-400 w-4 h-4"
                />
              </label>

              <label className="flex items-center justify-between bg-slate-950/70 border border-white/10 rounded-lg px-3.5 py-2.5">
                <span className="font-semibold text-slate-200">Auto Ki Regeneration</span>
                <input
                  type="checkbox"
                  checked={draft.gameplay.autoKiCharge}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      gameplay: { ...draft.gameplay, autoKiCharge: e.target.checked },
                    })
                  }
                  className="accent-amber-400 w-4 h-4"
                />
              </label>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
