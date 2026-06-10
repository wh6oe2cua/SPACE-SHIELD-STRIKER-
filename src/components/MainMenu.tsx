import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Play, Volume2, VolumeX, Shield, ShieldAlert, Award, Star, Settings, ChevronRight, Zap, RefreshCw } from 'lucide-react';
import { SHIP_CLASSES, ShipClass, HighScore } from '../types';
import { sfx } from '../audio';

interface MainMenuProps {
  onStartGame: (shipClass: ShipClass) => void;
  highScores: HighScore[];
  onClearScores: () => void;
  initialTab?: 'ship' | 'leaderboard' | 'controls';
}

export default function MainMenu({ onStartGame, highScores, onClearScores, initialTab = 'ship' }: MainMenuProps) {
  const [selectedClass, setSelectedClass] = useState<ShipClass>('Vanguard');
  const [activeTab, setActiveTab] = useState<'ship' | 'leaderboard' | 'controls'>(initialTab);
  const [muted, setMuted] = useState(sfx.getMuteStatus());

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    // Start ambient BGM as soon as user interacts, if BGM is active
    sfx.startBgm();
    return () => {
      // Don't stop BGM if we're entering the game since the game also uses BGM,
      // but let's handle BGM transitions correctly.
    };
  }, []);

  const handleToggleMute = () => {
    const nextMuted = sfx.toggleMute();
    setMuted(nextMuted);
    if (!nextMuted) {
      sfx.playPowerup();
    }
  };

  const handleClassSelection = (className: ShipClass) => {
    setSelectedClass(className);
    sfx.playShoot(className === 'Vanguard' ? 'balanced' : className === 'Aegis' ? 'heavy' : 'homing');
  };

  const handleStart = () => {
    sfx.playPowerup();
    onStartGame(selectedClass);
  };

  const shipSpecs = SHIP_CLASSES[selectedClass];

  return (
    <div className="absolute inset-0 z-10 flex flex-col items-center justify-between bg-zinc-950 text-white p-4 overflow-y-auto select-none font-sans">
      {/* Dynamic Starfield Background inside menu */}
      <div className="absolute inset-0 pointer-events-none opacity-40 overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(ellipse_at_top,rgba(24,24,37,1),transparent)]" />
        <div className="stars-scrolling" />
      </div>

      {/* Header Panel */}
      <div className="relative w-full max-w-lg mt-6 text-center animate-fade-in">
        <div className="flex justify-between items-center px-4 mb-2">
          {/* Mute Control */}
          <button
            id="menu-btn-mute"
            onClick={handleToggleMute}
            className="p-2.5 rounded-lg bg-zinc-900 border border-zinc-800 hover:border-zinc-700 active:scale-95 transition-all text-zinc-400 hover:text-white"
            title="音声をミュート/ミュート解除"
          >
            {muted ? <VolumeX className="w-5 h-5 text-red-500" /> : <Volume2 className="w-5 h-5 text-cyan-400" />}
          </button>
          
          <div className="flex items-center gap-1.5 text-xs text-zinc-500 font-mono tracking-widest uppercase">
            <span>Ver 1.0.0</span>
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-500 animate-ping" />
          </div>
        </div>

        <h1 className="text-3xl md:text-4xl font-extrabold tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-indigo-200 to-pink-500 uppercase drop-shadow-[0_0_15px_rgba(6,182,212,0.15)] leading-tight">
          SPACE SHIELD STRIKER
        </h1>
      </div>

      {/* Navigation Tabs */}
      <div className="relative w-full max-w-lg flex bg-zinc-900/80 backdrop-blur border border-zinc-800 rounded-xl p-1 mt-6 z-20">
        <button
          id="menu-tab-ship"
          onClick={() => { setActiveTab('ship'); sfx.playShoot('balanced'); }}
          className={`flex-1 py-2 text-xs md:text-sm font-medium rounded-lg transition-all ${
            activeTab === 'ship'
              ? 'bg-gradient-to-r from-zinc-800 to-zinc-700 text-cyan-400 shadow-md border-b-2 border-cyan-500'
              : 'text-zinc-400 hover:text-white hover:bg-zinc-850'
          }`}
        >
          機体選択
        </button>
        <button
          id="menu-tab-leaderboard"
          onClick={() => { setActiveTab('leaderboard'); sfx.playShoot('balanced'); }}
          className={`flex-1 py-2 text-xs md:text-sm font-medium rounded-lg transition-all ${
            activeTab === 'leaderboard'
              ? 'bg-gradient-to-r from-zinc-800 to-zinc-700 text-cyan-400 shadow-md border-b-2 border-cyan-500'
              : 'text-zinc-400 hover:text-white hover:bg-zinc-850'
          }`}
        >
          ランキング
        </button>
        <button
          id="menu-tab-controls"
          onClick={() => { setActiveTab('controls'); sfx.playShoot('balanced'); }}
          className={`flex-1 py-2 text-xs md:text-sm font-medium rounded-lg transition-all ${
            activeTab === 'controls'
              ? 'bg-gradient-to-r from-zinc-800 to-zinc-700 text-cyan-400 shadow-md border-b-2 border-cyan-500'
              : 'text-zinc-400 hover:text-white hover:bg-zinc-850'
          }`}
        >
          操作方法
        </button>
      </div>

      {/* Main Panel Content */}
      <div className="relative w-full max-w-lg flex-1 flex flex-col justify-center my-6 z-10 min-h-[300px]">
        
        {/* TAB 1: SHIP FLEET SELECTION */}
        {activeTab === 'ship' && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="flex flex-col gap-5 w-full"
          >
            {/* Cards Selector */}
            <div className="grid grid-cols-3 gap-2.5">
              {(Object.keys(SHIP_CLASSES) as ShipClass[]).map((key) => {
                const spec = SHIP_CLASSES[key];
                const isSelected = selectedClass === key;
                return (
                  <button
                    id={`ship-select-${key}`}
                    key={key}
                    onClick={() => handleClassSelection(key)}
                    className={`relative p-3 rounded-xl border flex flex-col items-center gap-2 cursor-pointer transition-all duration-300 ${
                      isSelected
                        ? 'bg-zinc-900 border-2 shadow-lg scale-[1.03]'
                        : 'bg-zinc-950/50 border-zinc-800 hover:border-zinc-700 opacity-70'
                    }`}
                    style={{
                      borderColor: isSelected ? spec.color : undefined,
                      boxShadow: isSelected ? `0 0 15px ${spec.glowColor}` : undefined
                    }}
                  >
                    {/* Visual miniature representation */}
                    <div className="w-10 h-10 flex items-center justify-center relative">
                      <svg viewBox="0 0 40 40" className="w-full h-full filter drop-shadow-md">
                        {key === 'Vanguard' ? (
                          <path d="M20 5 L32 32 L20 25 L8 32 Z" fill={spec.color} stroke="#030712" strokeWidth="2" />
                        ) : key === 'Aegis' ? (
                          <path d="M20 5 C28 5, 34 10, 31 32 C28 27, 12 27, 9 32 C6 10, 12 5, 20 5 Z" fill={spec.color} stroke="#030712" strokeWidth="2" />
                        ) : (
                          <path d="M20 5 L35 25 L20 18 L5 25 Z M20 18 L30 35 L20 28 L10 35 Z" fill={spec.color} stroke="#030712" strokeWidth="2" />
                        )}
                        {/* Glow engine fire */}
                        <circle cx="20" cy="31" r="3" fill="#ff7700" className="animate-pulse" />
                      </svg>
                    </div>
                    <span className="text-xs font-bold tracking-wider">{spec.className}</span>
                  </button>
                );
              })}
            </div>

            {/* Spec Details */}
            <div className="bg-zinc-900/60 backdrop-blur border border-zinc-800/80 rounded-xl p-4 flex flex-col gap-3 min-h-[160px]">
              <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
                <span className="text-heading text-sm font-bold" style={{ color: shipSpecs.color }}>
                  {shipSpecs.name}
                </span>
                <span className="text-zinc-500 text-xs font-semibold uppercase">{shipSpecs.weaponName}</span>
              </div>
              <p className="text-xs text-zinc-400 leading-relaxed font-light">{shipSpecs.description}</p>

              {/* Attributes Progress Bars */}
              <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 mt-2">
                {/* Max HP */}
                <div className="flex flex-col gap-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-zinc-500">耐久値 (HP)</span>
                    <span className="text-zinc-300 font-bold">{shipSpecs.maxHp}</span>
                  </div>
                  <div className="h-1.5 w-full bg-zinc-950 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-350"
                      style={{
                        backgroundColor: shipSpecs.color,
                        width: `${(shipSpecs.maxHp / 150) * 100}%`
                      }}
                    />
                  </div>
                </div>

                {/* Max Shield */}
                <div className="flex flex-col gap-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-zinc-500">シールド (Shield)</span>
                    <span className="text-zinc-300 font-bold">{shipSpecs.maxShield}</span>
                  </div>
                  <div className="h-1.5 w-full bg-zinc-950 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-350"
                      style={{
                        backgroundColor: '#6366f1', // Deep indigo shield color
                        width: `${(shipSpecs.maxShield / 200) * 100}%`
                      }}
                    />
                  </div>
                </div>

                {/* Speed */}
                <div className="flex flex-col gap-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-zinc-500">移動速度 (Speed)</span>
                    <span className="text-zinc-300 font-bold">{(shipSpecs.speed * 10).toFixed(0)}</span>
                  </div>
                  <div className="h-1.5 w-full bg-zinc-950 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-350"
                      style={{
                        backgroundColor: '#059669', // Emeraldgreen
                        width: `${(shipSpecs.speed / 7) * 100}%`
                      }}
                    />
                  </div>
                </div>

                {/* Fire Rate */}
                <div className="flex flex-col gap-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-zinc-500">連射速度 (Fire Rate)</span>
                    <span className="text-zinc-300 font-bold">{(1000 / shipSpecs.baseFireRate).toFixed(1)}/s</span>
                  </div>
                  <div className="h-1.5 w-full bg-zinc-950 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-350"
                      style={{
                        backgroundColor: '#ea580c', // Orange fire
                        width: `${((250 - shipSpecs.baseFireRate) / 150) * 100}%`
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* TAB 2: LEADERBOARD */}
        {activeTab === 'leaderboard' && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="flex flex-col w-full h-full"
          >
            <div className="bg-zinc-900/60 backdrop-blur border border-zinc-800/80 rounded-xl p-4 flex flex-col justify-between flex-1">
              <div className="flex justify-between items-center mb-3 pb-1 border-b border-zinc-800">
                <div className="flex items-center gap-1.5 text-yellow-400">
                  <Award className="w-4 h-4" />
                  <span className="text-xs font-bold font-mono tracking-wider">TOP 5 ハイスコア</span>
                </div>
                {highScores.length > 0 && (
                  <button
                    id="btn-clear-scores"
                    onClick={onClearScores}
                    className="flex items-center gap-1 text-[10px] text-zinc-500 hover:text-red-400 hover:underline transition-all cursor-pointer font-mono"
                  >
                    <RefreshCw className="w-2.5 h-2.5" /> リセット
                  </button>
                )}
              </div>

              {highScores.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center p-6 text-center text-zinc-500">
                  <Star className="w-8 h-8 opacity-20 mb-2 stroke-[1.5]" />
                  <p className="text-xs font-light">
                    ハイスコアはまだありません。<br />最初のミッションをクリアして記録を残しましょう！
                  </p>
                </div>
              ) : (
                <div className="flex-1 overflow-y-auto max-h-[220px] divide-y divide-zinc-850">
                  {highScores.map((score, index) => {
                    const spec = SHIP_CLASSES[score.shipClass || 'Vanguard'];
                    return (
                      <div key={index} className="flex justify-between items-center py-2 text-xs">
                        <div className="flex items-center gap-3">
                          <span className={`font-mono font-bold w-4 text-center ${
                            index === 0 ? 'text-yellow-400 text-sm' : index === 1 ? 'text-zinc-300' : index === 2 ? 'text-amber-600' : 'text-zinc-500'
                          }`}>
                            {index + 1}
                          </span>
                          <div className="flex flex-col">
                            <span className="font-semibold text-zinc-200">{score.name}</span>
                            <span className="text-[9px] font-mono text-zinc-500">
                              {score.date}・{spec?.className || 'Vanguard'}
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-col items-end gap-1">
                          <span className="font-mono font-bold text-cyan-400">{score.score.toLocaleString()} PTS</span>
                          <span className="text-[9px] px-1 py-0.5 rounded bg-zinc-950 text-orange-400 border border-orange-950 font-mono scale-90 origin-right">
                            WAVE {score.wave}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </motion.div>
        )}

        {/* TAB 3: CONTROLS GUIDE */}
        {activeTab === 'controls' && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="flex flex-col w-full h-full"
          >
            <div className="bg-zinc-900/60 backdrop-blur border border-zinc-800/80 rounded-xl p-4 flex flex-col gap-3 flex-1 text-xs">
              <h3 className="font-bold border-b border-zinc-800 pb-2 text-cyan-500 flex items-center gap-1">
                <Settings className="w-4 h-4" /> 操作マニュアル
              </h3>

              <div className="flex flex-col gap-3 text-zinc-300 font-light leading-relaxed">
                <div className="flex items-start gap-2">
                  <div className="font-mono bg-zinc-950 border border-zinc-800 px-1.5 py-0.5 rounded text-cyan-400 font-bold shrink-0">W, A, S, D / 矢印キー</div>
                  <span>戦闘機の移動 (キーボード操作)</span>
                </div>
                <div className="flex items-start gap-2">
                  <div className="font-mono bg-zinc-950 border border-zinc-800 px-1.5 py-0.5 rounded text-cyan-200 font-bold shrink-0">自動射撃 (Auto Fire)</div>
                  <span>戦闘機は前方に弾を自動で連射します (マウスクリックでも射撃可能)。</span>
                </div>
                <div className="flex items-start gap-2">
                  <div className="font-mono bg-zinc-950 border border-zinc-800 px-1.5 py-0.5 rounded text-teal-400 font-bold shrink-0">マウス / タッチ移動</div>
                  <span>戦闘機をドラッグし、指やカーソルに追従させることができます。</span>
                </div>
                <div className="flex items-start gap-2">
                  <div className="font-mono bg-zinc-950 border border-zinc-800 px-1.5 py-0.5 rounded text-red-500 font-bold shrink-0">SPACE / Q / B</div>
                  <span><strong>重力ボム(BOMB)</strong>を発射！ 画面内の敵弾と全雑魚敵を完全に消滅させ、ボスに大ダメージを与えます。</span>
                </div>
              </div>

              <div className="mt-2 p-2 bg-indigo-950/20 border border-indigo-900/30 rounded-lg text-indigo-200 text-[11px] leading-relaxed flex items-start gap-2">
                <Shield className="w-4 h-4 shrink-0 text-indigo-400 mt-0.5 animate-pulse" />
                <div>
                  <strong>シールドについて:</strong> 耐久力(HP)の他に自動回復するシールドがあります。被弾するとまずシールドが減少し、シールド消滅時にHPが減ります。一定時間被弾しないと自動で急速回復します！
                </div>
              </div>
            </div>
          </motion.div>
        )}

      </div>

      {/* Play Launcher Button */}
      <div className="relative w-full max-w-lg mb-6 z-20">
        <button
          id="btn-play-game"
          onClick={handleStart}
          className="w-full flex items-center justify-center gap-3 py-4 text-base font-extrabold uppercase tracking-widest text-zinc-950 bg-gradient-to-r from-cyan-400 via-emerald-400 to-teal-400 hover:from-cyan-300 hover:to-teal-300 active:scale-98 transition-all rounded-xl shadow-[0_0_25px_rgba(52,211,153,0.3)] hover:shadow-[0_0_35px_rgba(52,211,153,0.5)] cursor-pointer"
        >
          <Play className="w-5 h-5 fill-slate-900" />
          <span>ミッション開始 (LAUNCH FIGHTER)</span>
          <ChevronRight className="w-5 h-5 animate-bounce-horizontal" />
        </button>
      </div>

      {/* Styled animation helper inside Tailwind */}
      <style>{`
        @keyframes scrollBg {
          from { background-position: 0 0; }
          to { background-position: 0 500px; }
        }
        .stars-scrolling {
          position: absolute;
          width: 100%;
          height: 100%;
          background-image: 
            radial-gradient(1.5px 1.5px at 15% 10%, #fff, transparent),
            radial-gradient(2px 2px at 40% 30%, #a21caf, transparent),
            radial-gradient(1px 1px at 70% 65%, #fff, transparent),
            radial-gradient(2px 2px at 85% 80%, #06b6d4, transparent);
          background-size: 300px 300px;
          animation: scrollBg 25s linear infinite;
        }
        @keyframes bounceHoriz {
          0%, 100% { transform: translateX(0); }
          50% { transform: translateX(4px); }
        }
        .animate-bounce-horizontal {
          animation: bounceHoriz 0.8s infinite;
        }
      `}</style>
    </div>
  );
}
