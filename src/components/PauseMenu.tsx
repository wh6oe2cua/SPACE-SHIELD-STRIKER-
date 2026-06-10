import React, { useState } from 'react';
import { Play, RotateCcw, Home, Volume2, VolumeX } from 'lucide-react';
import { sfx } from '../audio';

interface PauseMenuProps {
  onResume: () => void;
  onRestart: () => void;
  onGoHome: () => void;
}

export default function PauseMenu({ onResume, onRestart, onGoHome }: PauseMenuProps) {
  const [muted, setMuted] = useState(sfx.getMuteStatus());

  const handleToggleMute = () => {
    const nextMuted = sfx.toggleMute();
    setMuted(nextMuted);
    sfx.playShoot('balanced');
  };

  return (
    <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-zinc-950/85 backdrop-blur-sm text-white select-none p-4">
      <div className="w-full max-w-sm bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-[0_0_40px_rgba(0,0,0,0.8)] flex flex-col items-center gap-6 animate-scale-in">
        <div className="text-center">
          <span className="text-[10px] tracking-[0.2em] font-mono text-cyan-400 font-bold uppercase">Game Status</span>
          <h2 className="text-2xl font-extrabold uppercase tracking-widest text-zinc-100 mt-1">一時停止中</h2>
          <p className="text-xs text-zinc-500 mt-1">作戦を再開しますか？</p>
        </div>

        {/* Buttons List */}
        <div className="flex flex-col gap-3 w-full">
          {/* Resume button */}
          <button
            id="pause-btn-resume"
            onClick={() => { sfx.playPowerup(); onResume(); }}
            className="w-full flex items-center justify-center gap-2.5 py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-500 hover:from-cyan-400 hover:to-indigo-400 text-zinc-950 font-bold tracking-wider cursor-pointer transition-all"
          >
            <Play className="w-4 h-4 fill-zinc-950" />
            <span>ミッション再開</span>
          </button>

          {/* Restart button */}
          <button
            id="pause-btn-restart"
            onClick={() => { sfx.playPowerup(); onRestart(); }}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-zinc-850 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-700 text-zinc-200 transition-all font-medium text-sm cursor-pointer"
          >
            <RotateCcw className="w-4 h-4 text-zinc-400" />
            <span>再挑戦 (Restart)</span>
          </button>

          {/* Go Home button */}
          <button
            id="pause-btn-home"
            onClick={() => { sfx.playExplosion('small'); onGoHome(); }}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-zinc-950 hover:bg-zinc-900 border border-zinc-850 hover:border-zinc-800 text-zinc-400 hover:text-zinc-200 transition-all font-medium text-sm cursor-pointer"
          >
            <Home className="w-4 h-4 text-zinc-500" />
            <span>メニューに戻る</span>
          </button>
        </div>

        {/* Audio helper inside Pause Menu */}
        <div className="border-t border-zinc-850/80 w-full pt-4 flex justify-between items-center px-2 text-xs">
          <span className="text-zinc-500">音響設定</span>
          <button
            id="pause-btn-mute"
            onClick={handleToggleMute}
            className="flex items-center gap-2 px-3 py-1.5 bg-zinc-950 border border-zinc-850 rounded-lg text-zinc-400 hover:text-white transition-all cursor-pointer"
          >
            {muted ? (
              <>
                <VolumeX className="w-3.5 h-3.5 text-red-500" />
                <span>ミュート中</span>
              </>
            ) : (
              <>
                <Volume2 className="w-3.5 h-3.5 text-cyan-400" />
                <span>サウンドON</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
