import React, { useState, useEffect } from 'react';
import MainMenu from './components/MainMenu';
import GameCanvas from './components/GameCanvas';
import PauseMenu from './components/PauseMenu';
import GameOver from './components/GameOver';
import { ShipClass, HighScore } from './types';
import { sfx } from './audio';

type GameScreenType = 'MENU' | 'PLAYING' | 'PAUSED' | 'GAMEOVER';

const DEFAULT_HIGH_SCORES: HighScore[] = [
  { name: 'ACE_SOLO', score: 12000, shipClass: 'Aegis', date: '6/01 12:00', wave: 4 },
  { name: 'STRIKER_X', score: 8500, shipClass: 'Vanguard', date: '6/05 18:30', wave: 3 },
  { name: 'NOVA_PILOT', score: 5000, shipClass: 'Phantom', date: '6/09 09:15', wave: 2 },
];

export default function App() {
  const [screen, setScreen] = useState<GameScreenType>('MENU');
  const [selectedShipClass, setSelectedShipClass] = useState<ShipClass>('Vanguard');
  const [highScores, setHighScores] = useState<HighScore[]>([]);
  const [menuTab, setMenuTab] = useState<'ship' | 'leaderboard' | 'controls'>('ship');
  
  // Game ending parameters refs
  const [sessionScore, setSessionScore] = useState(0);
  const [sessionWave, setSessionWave] = useState(1);
  const [sessionEnemiesKilled, setSessionEnemiesKilled] = useState(0);
  const [isNewRecord, setIsNewRecord] = useState(false);

  // Load High Scores from LocalStorage on mount
  useEffect(() => {
    const raw = localStorage.getItem('striker_high_scores');
    if (raw) {
      try {
        setHighScores(JSON.parse(raw));
      } catch (e) {
        setHighScores([]);
      }
    } else {
      // Seed default high scores
      setHighScores(DEFAULT_HIGH_SCORES);
      localStorage.setItem('striker_high_scores', JSON.stringify(DEFAULT_HIGH_SCORES));
    }
  }, []);

  const handleStartGame = (shipClass: ShipClass) => {
    setSelectedShipClass(shipClass);
    setSessionScore(0);
    setSessionWave(1);
    setSessionEnemiesKilled(0);
    setIsNewRecord(false);
    setMenuTab('ship'); // Default tab when returning later
    
    // Stop Menu BGM and play sound
    sfx.stopBgm();
    sfx.playPowerup();
    
    setScreen('PLAYING');
    
    // Restart BGM inside game context
    setTimeout(() => {
      sfx.startBgm();
    }, 400);
  };

  const handleGameOver = (score: number, wave: number, enemiesKilled: number) => {
    setSessionScore(score);
    setSessionWave(wave);
    setSessionEnemiesKilled(enemiesKilled);
    
    sfx.stopBgm();
    
    // Check if score is a new personal record
    const isRecord = checkIsHighScore(score);
    setIsNewRecord(isRecord);
    
    setScreen('GAMEOVER');
  };

  const checkIsHighScore = (score: number): boolean => {
    if (score <= 0) return false;
    if (highScores.length < 5) return true;
    // Check if current score beats minimum high score
    const minScore = highScores[highScores.length - 1].score;
    return score > minScore;
  };

  const handleSaveScore = (name: string) => {
    const nextRecord: HighScore = {
      name: name || 'COMMANDER',
      score: sessionScore,
      shipClass: selectedShipClass,
      date: new Date().toLocaleDateString('ja-JP', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }),
      wave: sessionWave
    };

    const updated = [...highScores, nextRecord]
      .sort((a, b) => b.score - a.score)
      .slice(0, 5); // Keep top 5

    setHighScores(updated);
    localStorage.setItem('striker_high_scores', JSON.stringify(updated));
    setMenuTab('leaderboard');
  };

  const handleClearScores = () => {
    if (window.confirm('ランキング記録をすべてリセットしますか？')) {
      setHighScores([]);
      localStorage.removeItem('striker_high_scores');
      sfx.playExplosion('small');
    }
  };

  const handleRestart = () => {
    sfx.stopBgm();
    sfx.playPowerup();
    setScreen('PLAYING');
    setTimeout(() => {
      sfx.startBgm();
    }, 400);
  };

  const handleGoHome = () => {
    sfx.stopBgm();
    setScreen('MENU');
    setTimeout(() => {
      sfx.startBgm();
    }, 400);
  };

  const handlePauseToggle = (isPaused: boolean) => {
    if (isPaused) {
      setScreen('PAUSED');
    } else {
      setScreen('PLAYING');
    }
  };

  return (
    <div className="relative w-screen h-screen bg-zinc-950 flex items-center justify-center overflow-hidden">
      
      {/* 1. Main Menu Screen */}
      {screen === 'MENU' && (
        <MainMenu
          onStartGame={handleStartGame}
          highScores={highScores}
          onClearScores={handleClearScores}
          initialTab={menuTab}
        />
      )}

      {/* 2. Playing States */}
      {(screen === 'PLAYING' || screen === 'PAUSED') && (
        <GameCanvas
          shipClass={selectedShipClass}
          onGameOver={handleGameOver}
          onPauseToggle={handlePauseToggle}
          isPaused={screen === 'PAUSED'}
          highScore={highScores.length > 0 ? highScores[0].score : 0}
        />
      )}

      {/* 3. Pause overlay on top */}
      {screen === 'PAUSED' && (
        <PauseMenu
          onResume={() => setScreen('PLAYING')}
          onRestart={handleRestart}
          onGoHome={handleGoHome}
        />
      )}

      {/* 4. Game Over Stat details */}
      {screen === 'GAMEOVER' && (
        <GameOver
          score={sessionScore}
          wave={sessionWave}
          enemiesKilled={sessionEnemiesKilled}
          shipClass={selectedShipClass}
          onSaveScore={handleSaveScore}
          onRestart={handleRestart}
          onGoHome={handleGoHome}
          isNewRecord={isNewRecord}
        />
      )}

    </div>
  );
}
