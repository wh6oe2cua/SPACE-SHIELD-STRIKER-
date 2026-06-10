import React, { useState } from 'react';
import { RotateCcw, Home, Award, Send, AlertTriangle } from 'lucide-react';
import { ShipClass, SHIP_CLASSES } from '../types';
import { sfx } from '../audio';

interface GameOverProps {
  score: number;
  wave: number;
  enemiesKilled: number;
  shipClass: ShipClass;
  onSaveScore: (name: string) => void;
  onRestart: () => void;
  onGoHome: () => void;
  isNewRecord?: boolean;
}

export default function GameOver({
  score,
  wave,
  enemiesKilled,
  shipClass,
  onSaveScore,
  onRestart,
  onGoHome,
  isNewRecord = false,
}: GameOverProps) {
  const [name, setName] = useState('');
  const [saved, setSaved] = useState(false);
  const spec = SHIP_CLASSES[shipClass];

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSaveScore(name.slice(0, 15)); // Cap name at 15 characters
    setSaved(true);
    sfx.playPowerup();
  };

  return (
    <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-zinc-950/90 backdrop-blur-sm text-white select-none p-4 overflow-y-auto">
      <div className="w-full max-w-md bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-[0_0_50px_rgba(239,68,68,0.2)] flex flex-col gap-5 animate-scale-in">
        {/* Game Over Title block */}
        <div className="text-center">
          <div className="w-12 h-12 rounded-full bg-red-950/50 border border-red-500/30 flex items-center justify-center mx-auto mb-3 animate-pulse">
            <AlertTriangle className="w-6 h-6 text-red-500" />
          </div>
          <span className="text-[10px] tracking-[0.25em] font-mono text-red-500 font-bold uppercase">Mission Status</span>
          <h2 className="text-3xl font-black uppercase tracking-widest text-zinc-100 mt-1">ゲームオーバー</h2>
          <p className="text-xs text-zinc-400 mt-1">あなたの戦闘機が撃墜されました...</p>
        </div>

        {/* Scores & Statistics Panel */}
        <div className="bg-zinc-950/60 border border-zinc-850 rounded-xl p-4 flex flex-col gap-3 font-mono">
          <div className="flex justify-between items-center py-1">
            <span className="text-zinc-500 text-xs text-left">使用機体</span>
            <span className="text-sm font-bold" style={{ color: spec?.color }}>
              {spec?.className || shipClass}
            </span>
          </div>

          <div className="flex justify-between items-end border-b border-zinc-800 pb-2">
            <span className="text-zinc-500 text-xs text-left">最終スコア</span>
            <span className="text-2xl font-black text-cyan-400 animate-pulse">{score.toLocaleString()} <span className="text-xs text-zinc-400">PTS</span></span>
          </div>

          <div className="flex justify-between items-center py-1">
            <span className="text-zinc-500 text-xs text-left">到達ウェーブ (WAVE)</span>
            <span className="text-sm font-black text-orange-400">{wave}</span>
          </div>

          <div className="flex justify-between items-center py-1">
            <span className="text-zinc-500 text-xs text-left">撃破した敵機数</span>
            <span className="text-sm font-bold text-zinc-200">{enemiesKilled} 機</span>
          </div>
        </div>

        {/* High Score Submission Panel */}
        {isNewRecord && !saved ? (
          <div className="bg-gradient-to-r from-teal-950/30 to-indigo-950/30 border border-teal-500/20 rounded-xl p-4 flex flex-col gap-3">
            <div className="flex items-center gap-1.5 text-yellow-400">
              <Award className="w-5 h-5 animate-bounce-slow" />
              <span className="text-xs font-bold font-sans tracking-wide">ハイスコアランキングに進出！</span>
            </div>
            
            <form onSubmit={handleSave} className="flex gap-2">
              <input
                id="player-score-name"
                type="text"
                maxLength={15}
                placeholder="コマンダー名を入力してください"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="flex-1 bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-zinc-100 hover:border-zinc-700 focus:border-cyan-500 focus:outline-none transition-all placeholder:text-zinc-600 font-sans"
              />
              <button
                id="btn-submit-score"
                type="submit"
                disabled={!name.trim()}
                className="px-4 py-2 bg-gradient-to-r from-cyan-400 to-indigo-500 hover:from-cyan-300 hover:to-indigo-400 text-zinc-950 text-xs font-black rounded-lg transition-all flex items-center gap-1 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed uppercase shrink-0"
              >
                <Send className="w-3 h-3 text-zinc-950" />
                登録
              </button>
            </form>
          </div>
        ) : isNewRecord && saved ? (
          <div className="p-3 bg-zinc-950/80 border border-emerald-500/30 rounded-xl text-center text-xs text-emerald-400 font-sans flex flex-col items-center gap-2">
            <span>スコアをランキングに登録しました！ 🛰️</span>
            <button
              onClick={() => { sfx.playExplosion('small'); onGoHome(); }}
              className="mt-1 px-3 py-1 bg-emerald-950/60 hover:bg-emerald-900/60 border border-emerald-500/40 hover:border-emerald-400 text-emerald-300 font-black rounded-lg transition-all text-[11px] cursor-pointer"
            >
              ランキングを確認する
            </button>
          </div>
        ) : null}

        {/* Buttons List */}
        <div className="flex flex-col sm:flex-row gap-2.5 mt-2">
          {/* Restart button */}
          <button
            id="gameover-btn-restart"
            onClick={() => { sfx.playPowerup(); onRestart(); }}
            className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-gradient-to-r from-red-500 to-orange-500 hover:from-red-400 hover:to-orange-400 text-zinc-950 font-black tracking-widest cursor-pointer transition-all shadow-[0_0_15px_rgba(239,68,68,0.2)] text-base"
          >
            <RotateCcw className="w-4 h-4 fill-zinc-950" />
            <span>リトライ</span>
          </button>

          {/* Home button */}
          <button
            id="gameover-btn-home"
            onClick={() => { sfx.playExplosion('small'); onGoHome(); }}
            className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-200 transition-all font-bold text-sm cursor-pointer"
          >
            <Home className="w-4 h-4 text-zinc-400" />
            <span>メニューに戻る</span>
          </button>
        </div>
      </div>
    </div>
  );
}
