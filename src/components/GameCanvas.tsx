import React, { useEffect, useRef, useState } from 'react';
import { ShipClass, SHIP_CLASSES, Player, Enemy, EnemyType, Bullet, PowerUp, GameParticle, Boss, PowerUpType } from '../types';
import { sfx } from '../audio';
import { Shield, ShieldAlert, Award, Star, Zap, Volume2, VolumeX, Pause, Play, AlertOctagon } from 'lucide-react';

interface GameCanvasProps {
  shipClass: ShipClass;
  onGameOver: (score: number, wave: number, enemiesKilled: number) => void;
  onPauseToggle: (isPaused: boolean) => void;
  isPaused: boolean;
  highScore?: number;
}

const LOGICAL_WIDTH = 600;
const LOGICAL_HEIGHT = 800;

export default function GameCanvas({ shipClass, onGameOver, onPauseToggle, isPaused, highScore = 0 }: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // High-frequency game HUD parameters mapped to React state for quick pause overlays/stats
  const [scoreStat, setScoreStat] = useState(0);
  const [highScoreStat, setHighScoreStat] = useState(highScore);
  const [waveStat, setWaveStat] = useState(1);
  const [bombStat, setBombStat] = useState(3);
  const [muted, setMuted] = useState(sfx.getMuteStatus());
  const [testMode, setTestMode] = useState(false);

  // Real-time synchronization of high score when player passes it
  useEffect(() => {
    if (scoreStat > highScoreStat) {
      setHighScoreStat(scoreStat);
    }
  }, [scoreStat, highScoreStat]);

  // Input states refs to avoid React re-render lags
  const keysRef = useRef<Record<string, boolean>>({});
  const mouseRef = useRef<{ x: number; y: number; isDown: boolean }>({ x: 300, y: 700, isDown: false });
  const touchActiveRef = useRef<boolean>(false);

  // Mutable Game State refs
  const stateRef = useRef<{
    player: Player;
    enemies: Enemy[];
    bullets: Bullet[];
    powerups: PowerUp[];
    particles: GameParticle[];
    boss: Boss | null;
    activeWave: number;
    waveProgress: number; // 0 to 100
    enemiesKilled: number;
    spawnTimer: number;
    fireTimer: number;
    shieldRechargeTimer: number;
    lastTime: number;
    screenShake: number;
    bossIncoming: boolean;
    bossIncomingTimer: number;
    gameEnded: boolean;
    flashTime: number; // Screenspace flash upon damage/bombs
    bombTriggered: boolean;
    stageClearActive: boolean;
    stageClearTimer: number;
    isTestMode: boolean;
  }>({
    player: {
      x: 300,
      y: 700,
      width: 44,
      height: 44,
      hp: SHIP_CLASSES[shipClass].maxHp,
      maxHp: SHIP_CLASSES[shipClass].maxHp,
      shield: SHIP_CLASSES[shipClass].maxShield,
      maxShield: SHIP_CLASSES[shipClass].maxShield,
      speed: SHIP_CLASSES[shipClass].speed,
      score: 0,
      bombs: 3,
      weaponLevel: 1,
      baseWeaponLevel: 1,
      shipClass: shipClass,
      shieldRechargeCooldown: 0,
    },
    enemies: [],
    bullets: [],
    powerups: [],
    particles: [],
    boss: null,
    activeWave: 1,
    waveProgress: 0,
    enemiesKilled: 0,
    spawnTimer: 0,
    fireTimer: 0,
    shieldRechargeTimer: 0,
    lastTime: 0,
    screenShake: 0,
    bossIncoming: false,
    bossIncomingTimer: 0,
    gameEnded: false,
    flashTime: 0,
    bombTriggered: false,
    stageClearActive: false,
    stageClearTimer: 0,
    isTestMode: false,
  });

  // Toggle Mute Action from Canvas Interface
  const handleToggleMute = () => {
    const nextMuted = sfx.toggleMute();
    setMuted(nextMuted);
    if (!nextMuted) {
      sfx.playPowerup();
    }
  };

  // Toggle Test Mode (Invincibility / God mode)
  const handleToggleTestMode = () => {
    const nextVal = !testMode;
    setTestMode(nextVal);
    stateRef.current.isTestMode = nextVal;
    sfx.playPowerup();
  };

  // Keyboard and mouse events handling
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      keysRef.current[code] = true;

      // Handle bomb deployment
      if (code === 'Space' || code === 'KeyQ' || code === 'KeyB') {
        e.preventDefault();
        triggerBomb();
      }

      // Handle pause shortcut
      if (code === 'Escape' || code === 'KeyP') {
        e.preventDefault();
        onPauseToggle(!isPaused);
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };

    const handleCanvasMouse = (e: MouseEvent) => {
      if (!canvasRef.current) return;
      const rect = canvasRef.current.getBoundingClientRect();
      const styleWidth = rect.width;
      const styleHeight = rect.height;

      // Convert page coordinates to logical coordinate space
      const logicalX = ((e.clientX - rect.left) / styleWidth) * LOGICAL_WIDTH;
      const logicalY = ((e.clientY - rect.top) / styleHeight) * LOGICAL_HEIGHT;

      mouseRef.current.x = Math.max(20, Math.min(LOGICAL_WIDTH - 20, logicalX));
      mouseRef.current.y = Math.max(30, Math.min(LOGICAL_HEIGHT - 30, logicalY));
    };

    const handleCanvasMouseDown = (e: MouseEvent) => {
      mouseRef.current.isDown = true;
    };

    const handleCanvasMouseUp = () => {
      mouseRef.current.isDown = false;
    };

    // Touch layout
    const handleCanvasTouch = (e: TouchEvent) => {
      if (!canvasRef.current || e.touches.length === 0) return;
      e.preventDefault();
      touchActiveRef.current = true;
      const rect = canvasRef.current.getBoundingClientRect();
      const styleWidth = rect.width;
      const styleHeight = rect.height;

      const touch = e.touches[0];
      const logicalX = ((touch.clientX - rect.left) / styleWidth) * LOGICAL_WIDTH;
      const logicalY = ((touch.clientY - rect.top) / styleHeight) * LOGICAL_HEIGHT;

      mouseRef.current.x = Math.max(20, Math.min(LOGICAL_WIDTH - 20, logicalX));
      mouseRef.current.y = Math.max(30, Math.min(LOGICAL_HEIGHT - 30, logicalY));
    };

    const handleCanvasTouchStart = (e: TouchEvent) => {
      e.preventDefault();
      touchActiveRef.current = true;
      mouseRef.current.isDown = true;
      handleCanvasTouch(e);
    };

    const handleCanvasTouchEnd = () => {
      touchActiveRef.current = false;
      mouseRef.current.isDown = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    const canvas = canvasRef.current;
    if (canvas) {
      canvas.addEventListener('mousemove', handleCanvasMouse);
      canvas.addEventListener('mousedown', handleCanvasMouseDown);
      canvas.addEventListener('mouseup', handleCanvasMouseUp);
      canvas.addEventListener('touchmove', handleCanvasTouch, { passive: false });
      canvas.addEventListener('touchstart', handleCanvasTouchStart, { passive: false });
      canvas.addEventListener('touchend', handleCanvasTouchEnd, { passive: false });
    }

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      if (canvas) {
        canvas.removeEventListener('mousemove', handleCanvasMouse);
        canvas.removeEventListener('mousedown', handleCanvasMouseDown);
        canvas.removeEventListener('mouseup', handleCanvasMouseUp);
        canvas.removeEventListener('touchmove', handleCanvasTouch);
        canvas.removeEventListener('touchstart', handleCanvasTouchStart);
        canvas.removeEventListener('touchend', handleCanvasTouchEnd);
      }
    };
  }, [isPaused, onPauseToggle]);

  // Handle Resize and Scaling
  useEffect(() => {
    const handleResize = () => {
      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (!canvas || !container) return;

      const containerWidth = container.clientWidth;
      const containerHeight = container.clientHeight;

      // Keep strict vertical aspect ratio (3:4)
      let targetWidth = containerWidth;
      let targetHeight = (containerWidth * 4) / 3;

      if (targetHeight > containerHeight) {
        targetHeight = containerHeight;
        targetWidth = (containerHeight * 3) / 4;
      }

      canvas.width = targetWidth;
      canvas.height = targetHeight;
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    // Extra triggers to guarantee alignment on initial renders
    setTimeout(handleResize, 100);

    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  // Trigger Gravity Mega BOMB
  const triggerBomb = () => {
    const game = stateRef.current;
    if (game.player.bombs <= 0 || game.gameEnded || isPaused) return;

    game.player.bombs--;
    setBombStat(game.player.bombs);
    game.screenShake = 35;
    game.flashTime = 25; // 25 frames flash duration

    sfx.playBomb();

    // Spawn massive beautiful particle rings
    for (let angle = 0; angle < Math.PI * 2; angle += 0.08) {
      const vx = Math.cos(angle) * 8;
      const vy = Math.sin(angle) * 8;
      game.particles.push({
        id: Math.random().toString(),
        x: game.player.x,
        y: game.player.y,
        vx,
        vy,
        color: '#f43f5e',
        size: 5 + Math.random() * 4,
        alpha: 1.0,
        decay: 0.015,
        shape: 'line'
      });
    }

    // Set bombTriggered to true to process damage within update loop scope
    game.bombTriggered = true;
  };

  // Helper: Spawn massive debris explosion particles
  const spawnDebrisExplosion = (x: number, y: number, color: string, amount = 15) => {
    const game = stateRef.current;
    for (let i = 0; i < amount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.5 + Math.random() * 5.0;
      game.particles.push({
        id: Math.random().toString(),
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color: color,
        size: 2 + Math.random() * 3,
        alpha: 1.0,
        decay: 0.02 + Math.random() * 0.03,
      });
    }
  };

  // Game Loop Main Logic
  useEffect(() => {
    let animationId: number;

    const game = stateRef.current;
    game.lastTime = performance.now();

    const loop = (timestamp: number) => {
      if (isPaused || game.gameEnded) {
        animationId = requestAnimationFrame(loop);
        return;
      }

      const dt = timestamp - game.lastTime;
      game.lastTime = timestamp;

      update(Math.min(dt, 50)); // Clamp dt to prevent teleport leaks on tab freezes
      render();

      animationId = requestAnimationFrame(loop);
    };

    // Sub-modules: Game Mechanics Update
    const update = (dt: number) => {
      const game = stateRef.current;
      const player = game.player;

      // 1. Screenshake cooling down
      if (game.screenShake > 0) {
        game.screenShake -= 0.8;
      }
      if (game.flashTime > 0) {
        game.flashTime--;
      }

      // 2. Shield Automatic Regeneration
      if (player.shieldRechargeCooldown > 0) {
        player.shieldRechargeCooldown -= dt;
      } else if (player.shield < player.maxShield) {
        // Regenerate shield slowly over time
        player.shield = Math.min(player.maxShield, player.shield + 0.08 * dt);
      }

      // 3. Update Player Spaceship Position (Keyboard Input)
      let dx = 0;
      let dy = 0;

      if (keysRef.current['KeyA'] || keysRef.current['ArrowLeft']) dx = -1;
      if (keysRef.current['KeyD'] || keysRef.current['ArrowRight']) dx = 1;
      if (keysRef.current['KeyW'] || keysRef.current['ArrowUp']) dy = -1;
      if (keysRef.current['KeyS'] || keysRef.current['ArrowDown']) dy = 1;

      if (dx !== 0 && dy !== 0) {
        // Normalize speed coordinate diagonals
        const len = Math.sqrt(dx * dx + dy * dy);
        dx /= len;
        dy /= len;
      }

      // Smooth dragging or traditional keyboard keys
      if (touchActiveRef.current || mouseRef.current.isDown) {
        // Linear interpolation drag
        const targetX = mouseRef.current.x;
        const targetY = mouseRef.current.y;
        player.x += (targetX - player.x) * 0.22;
        player.y += (targetY - player.y) * 0.22;
      } else {
        player.x += dx * player.speed * (dt / 16);
        player.y += dy * player.speed * (dt / 16);
      }

      // Bounds Clamping
      player.x = Math.max(player.width / 2, Math.min(LOGICAL_WIDTH - player.width / 2, player.x));
      player.y = Math.max(player.height / 2, Math.min(LOGICAL_HEIGHT - player.height / 2, player.y));

      // 4. Fire Player Weapons Automatically
      game.fireTimer += dt;
      const specs = SHIP_CLASSES[shipClass];
      if (game.fireTimer >= specs.baseFireRate) {
        game.fireTimer = 0;
        firePlayerWeapon();
      }

      // 5. Spawn Enemies based on Wavestate and Progress
      updateWaveSystems(dt);

      // 6. Projectiles and Bullets physics
      updateBullets(dt);

      // 7. Enemy Cohorts physics
      updateEnemies(dt);

      // 8. Powerup Drops physics and Magnet drawing
      updatePowerups(dt);

      // Process Bomb Damage in Game Loop scope
      if (game.bombTriggered) {
        game.bombTriggered = false;

        // Heavy damage to all regular enemies on screen (instantly defeat them in one shot)
        for (let i = game.enemies.length - 1; i >= 0; i--) {
          const enemy = game.enemies[i];
          enemy.hp = 0;
          handleEnemyDestruction(enemy);
          game.enemies.splice(i, 1);
        }

        // Heavy damage to Boss if active and in fight state
        if (game.boss && game.boss.state === 'fight') {
          const boss = game.boss;
          const damage = Math.max(1000, boss.maxHp * 0.35); // 35% of boss max HP, or at least 1000 damage
          boss.hp -= damage;
          spawnDebrisExplosion(boss.x, boss.y, '#f43f5e', 24);

          if (boss.hp <= 0) {
            handleBossDestruction();
          }
        }

        game.bullets = []; // Clear all active enemy bullets
      }

      // 9. Particle visuals
      updateParticles(dt);

      // 10. Check Collisions
      checkCollisions();
    };

    // Sub-module: Weapon Bullet Spray Patterns
    const firePlayerWeapon = () => {
      const game = stateRef.current;
      const player = game.player;
      const level = player.weaponLevel;
      const specs = SHIP_CLASSES[shipClass];

      // Play appropriate sound category
      sfx.playShoot(shipClass === 'Vanguard' ? 'balanced' : shipClass === 'Aegis' ? 'heavy' : 'homing');

      // Bullets container
      switch (shipClass) {
        case 'Vanguard': // Balanced Spread Pattern
          if (level === 1) {
            spawnBullet(player.x, player.y - 15, 0, -12, true, specs.color);
          } else if (level === 2) {
            spawnBullet(player.x - 8, player.y - 12, 0, -12, true, specs.color);
            spawnBullet(player.x + 8, player.y - 12, 0, -12, true, specs.color);
          } else if (level === 3) {
            spawnBullet(player.x, player.y - 15, 0, -12, true, specs.color);
            spawnBullet(player.x - 12, player.y - 10, -2, -11.5, true, specs.color);
            spawnBullet(player.x + 12, player.y - 10, 2, -11.5, true, specs.color);
          } else if (level === 4) {
            spawnBullet(player.x - 6, player.y - 15, -0.5, -12, true, specs.color);
            spawnBullet(player.x + 6, player.y - 15, 0.5, -12, true, specs.color);
            spawnBullet(player.x - 16, player.y - 8, -3.5, -11, true, specs.color);
            spawnBullet(player.x + 16, player.y - 8, 3.5, -11, true, specs.color);
          } else {
            // Level 5 (Premium Multi-Spread + Heavy forward laser)
            spawnBullet(player.x, player.y - 18, 0, -14, true, '#fff', 35); // Heavy linear
            spawnBullet(player.x - 8, player.y - 15, -1, -12, true, specs.color);
            spawnBullet(player.x + 8, player.y - 15, 1, -12, true, specs.color);
            spawnBullet(player.x - 18, player.y - 10, -4, -11, true, specs.color);
            spawnBullet(player.x + 18, player.y - 10, 4, -11, true, specs.color);
            // Side micro missiles
            spawnBullet(player.x - 22, player.y, -1, -4, true, '#f43f5e', 12);
            spawnBullet(player.x + 22, player.y, 1, -4, true, '#f43f5e', 12);
          }
          break;

        case 'Aegis': // Heavy Wide-Angle Cluster Pattern
          if (level === 1) {
            spawnBullet(player.x, player.y - 15, 0, -9, true, specs.color, 18);
          } else if (level === 2) {
            spawnBullet(player.x - 12, player.y - 12, -1.5, -9, true, specs.color, 18);
            spawnBullet(player.x + 12, player.y - 12, 1.5, -9, true, specs.color, 18);
          } else if (level === 3) {
            spawnBullet(player.x, player.y - 15, 0, -10, true, specs.color, 18);
            spawnBullet(player.x - 16, player.y - 8, -3, -8.5, true, specs.color, 18);
            spawnBullet(player.x + 16, player.y - 8, 3, -8.5, true, specs.color, 18);
          } else if (level === 4) {
            // 5 shots spread
            for (let i = -2; i <= 2; i++) {
              spawnBullet(player.x + i * 8, player.y - 12, i * 2.5, -8.5, true, specs.color, 18);
            }
          } else {
            // Level 5 (Shield barrier bullets + gigantic spray)
            for (let i = -3; i <= 3; i++) {
              spawnBullet(player.x + i * 6, player.y - 15, i * 2.5, -9, true, specs.color, 20);
            }
            // Protective orbs
            spawnBullet(player.x - 25, player.y - 10, -5, -6, true, '#a855f7', 15);
            spawnBullet(player.x + 25, player.y - 10, 5, -6, true, '#a855f7', 15);
          }
          break;

        case 'Phantom': // Rapid Plasma Streams & Homing Orbs
          if (level === 1) {
            spawnBullet(player.x, player.y - 15, 0, -15, true, specs.color, 10);
          } else if (level === 2) {
            spawnBullet(player.x - 6, player.y - 15, 0, -16, true, specs.color, 10);
            spawnBullet(player.x + 6, player.y - 15, 0, -16, true, specs.color, 10);
          } else if (level === 3) {
            spawnBullet(player.x - 8, player.y - 15, -0.5, -16, true, specs.color, 10);
            spawnBullet(player.x + 8, player.y - 15, 0.5, -16, true, specs.color, 10);
            spawnBullet(player.x, player.y - 18, 0, -18, true, '#a855f7', 12);
          } else if (level === 4) {
            spawnBullet(player.x - 10, player.y - 15, -0.8, -16, true, specs.color, 10);
            spawnBullet(player.x + 10, player.y - 15, 0.8, -16, true, specs.color, 10);
            spawnBullet(player.x - 4, player.y - 18, 0, -18, true, '#a855f7', 12);
            spawnBullet(player.x + 4, player.y - 18, 0, -18, true, '#a855f7', 12);
          } else {
            // Level 5 (Homing plasma missiles)
            spawnBullet(player.x - 12, player.y - 15, -1, -16, true, specs.color, 10);
            spawnBullet(player.x + 12, player.y - 15, 1, -16, true, specs.color, 10);
            spawnBullet(player.x - 4, player.y - 18, 0, -18, true, '#3b82f6', 12);
            spawnBullet(player.x + 4, player.y - 18, 0, -18, true, '#3b82f6', 12);
            // Ultra homing plasma orbs!
            spawnBullet(player.x - 20, player.y, -3, -10, true, '#f43f5e', 8, true);
            spawnBullet(player.x + 20, player.y, 3, -10, true, '#f43f5e', 8, true);
          }
          break;
      }
    };

    const spawnBullet = (x: number, y: number, vx: number, vy: number, isPlayer: boolean, color: string, damage = 14, isHoming = false) => {
      const game = stateRef.current;
      game.bullets.push({
        id: Math.random().toString(),
        x,
        y,
        vx,
        vy,
        width: isPlayer ? (damage > 20 ? 8 : 4) : 6,
        height: isPlayer ? (damage > 20 ? 20 : 12) : 6,
        isPlayer,
        damage,
        color,
        isHoming,
      });
    };

    // Sub-module: Wave Systems, Progress, and Boss Spawns
    const updateWaveSystems = (dt: number) => {
      const game = stateRef.current;
      if (game.gameEnded) return;

      // Handle Stage Clear state
      if (game.stageClearActive) {
        game.stageClearTimer -= dt;
        if (game.stageClearTimer <= 0) {
          game.stageClearActive = false;
          game.activeWave++;
          setWaveStat(game.activeWave);
          game.waveProgress = 0; // Reset progress
          game.enemies = []; // Clear stray enemies
          game.bullets = []; // Clear active enemy bullets

          // Stage Reset Logic: 
          // 1. Regular powerups (weaponLevel modifiers) do not carry over to the next stage
          // We reset player weaponLevel to the permanent baseWeaponLevel (which is only increased by picking up Boss Rewards)
          game.player.weaponLevel = game.player.baseWeaponLevel;

          // 2. Clear regular powerup drops from the stage. 
          // Only Boss powerups (marked with isBossReward) can drift and carry over to the next stage so the player can still collect them.
          game.powerups = game.powerups.filter(item => item.isBossReward === true);
        }
        return;
      }

      // Increment wave progress if boss isn't present
      if (!game.boss && !game.bossIncoming) {
        // Slow development speed of wave progress
        game.waveProgress += 0.03 * (dt / 16);
        if (game.waveProgress >= 100) {
          game.waveProgress = 100;
          triggerBossEntrance();
        }
      }

      // Handle boss warning alerts
      if (game.bossIncoming) {
        game.bossIncomingTimer -= dt;
        if (game.bossIncomingTimer <= 0) {
          game.bossIncoming = false;
          spawnBossEntity();
        }
      }

      // Enemy standard spawner - dynamically adjusted to maintain ~7 enemies on screen
      game.spawnTimer += dt;
      const baseInterval = Math.max(600, 1600 - game.activeWave * 120);
      const enemyCount = game.enemies.length;

      // Adjust spawn intervals depending on active enemy counts to target roughly 7
      let spawnInterval = baseInterval;
      if (enemyCount < 4) {
        spawnInterval = baseInterval * 0.45; // Spawn much faster if screen is empty
      } else if (enemyCount < 7) {
        spawnInterval = baseInterval * 0.8;  // Slightly faster to reach our 7-enemy target
      } else if (enemyCount >= 9) {
        spawnInterval = baseInterval * 2.0;  // Slow down significantly if too crowded
      }

      if (game.spawnTimer >= spawnInterval && !game.boss && !game.bossIncoming && game.waveProgress < 95) {
        game.spawnTimer = 0;
        // Spawn 1 or 2 enemies based on current density
        const spawnCount = enemyCount < 5 ? 2 : 1;
        for (let s = 0; s < spawnCount; s++) {
          spawnEnemyCohort();
        }
      }
    };

    const triggerBossEntrance = () => {
      const game = stateRef.current;
      game.bossIncoming = true;
      game.bossIncomingTimer = 4000; // 4 seconds of alarm sirens!
      sfx.playExplosion('large');
      sfx.playHpWarning(); // Sfx chime beep
    };

    const spawnBossEntity = () => {
      const game = stateRef.current;
      const bossHp = 3500 + game.activeWave * 1500; // Escalates dramatically
      game.boss = {
        x: LOGICAL_WIDTH / 2,
        y: -100, // Starts off-screen and enters majestically
        width: 160,
        height: 100,
        hp: bossHp,
        maxHp: bossHp,
        state: 'entering',
        phase: 1,
        attackTimer: 0,
        movementTimer: 0,
      };
      // Spawn Boss particles & explosion cues
      spawnDebrisExplosion(LOGICAL_WIDTH / 2, 100, '#ef4444', 30);
    };

    const spawnEnemyCohort = () => {
      const game = stateRef.current;
      const wave = game.activeWave;

      // Pick random enemy archetypes based on wave level
      const rand = Math.random() * 100;
      let type: EnemyType = 'Drone';

      if (rand < 45) {
        type = 'Drone'; // Standard fodder
      } else if (rand < 70) {
        type = 'Scout'; // Side-to-side sweeping
      } else if (rand < 85) {
        type = 'Striker'; // Kamikaze charges
      } else {
        type = 'Cruiser'; // Heavy bullet tanks
      }

      // Let's drop occasional Elite ships at wave 2+
      if (wave >= 2 && Math.random() < 0.15) {
        type = 'Elite';
      }

      let width = 36;
      let height = 36;
      let hp = 14 + wave * 6;
      let scoreValue = 100;
      let color = '#a855f7'; // purple default

      switch (type) {
        case 'Drone':
          width = 30;
          height = 30;
          hp = 12 + wave * 4;
          scoreValue = 100;
          color = '#ec4899'; // Pink
          break;
        case 'Scout':
          width = 34;
          height = 30;
          hp = 20 + wave * 5;
          scoreValue = 150;
          color = '#3b82f6'; // Blue
          break;
        case 'Striker':
          width = 28;
          height = 32;
          hp = 10 + wave * 3;
          scoreValue = 180;
          color = '#eab308'; // Amber/Yellow
          break;
        case 'Cruiser':
          width = 54;
          height = 48;
          hp = 50 + wave * 15;
          scoreValue = 350;
          color = '#22c55e'; // Emerald Green
          break;
        case 'Elite':
          width = 44;
          height = 44;
          hp = 40 + wave * 10;
          scoreValue = 500;
          color = '#f97316'; // Orange
          break;
      }

      // Horizontal position bounds
      const spawnX = Math.random() * (LOGICAL_WIDTH - width * 2) + width;
      const speedY = type === 'Striker' ? 5.5 : type === 'Cruiser' ? 1.0 : 2.0;
      const speedX = type === 'Scout' ? (Math.random() > 0.5 ? 1.5 : -1.5) : 0;

      game.enemies.push({
        id: Math.random().toString(),
        type,
        x: spawnX,
        y: -height,
        width,
        height,
        hp,
        maxHp: hp,
        speedX,
        speedY,
        scoreValue,
        shootCooldown: Math.random() * 1500, // randomized initial fire delay
        patternTimer: 0,
        color,
      });
    };

    // Sub-module: Physics and Update Loops of bullets, enemies, particles
    const updateBullets = (dt: number) => {
      const game = stateRef.current;
      const player = game.player;

      for (let i = game.bullets.length - 1; i >= 0; i--) {
        const bullet = game.bullets[i];

        // Homing bullet logic
        if (bullet.isPlayer && bullet.isHoming) {
          // Find closest enemy or boss
          let target: { x: number; y: number } | null = null;
          let closestDist = 999999;

          if (game.boss) {
            target = game.boss;
          } else {
            game.enemies.forEach((enemy) => {
              const dx = enemy.x - bullet.x;
              const dy = enemy.y - bullet.y;
              const dist = dx * dx + dy * dy;
              if (dist < closestDist) {
                closestDist = dist;
                target = enemy;
              }
            });
          }

          if (target) {
            // Adjust bullet velocity toward target gradually
            const dx = target.x - bullet.x;
            const dy = target.y - bullet.y;
            const angle = Math.atan2(dy, dx);
            // Lerp velocity vectors
            const speed = 12;
            bullet.vx += (Math.cos(angle) * speed - bullet.vx) * 0.12;
            bullet.vy += (Math.sin(angle) * speed - bullet.vy) * 0.12;
          }
        }

        // Apply velocities
        bullet.x += bullet.vx * (dt / 16);
        bullet.y += bullet.vy * (dt / 16);

        // Delete bullet if out of boundaries
        if (
          bullet.y < -30 ||
          bullet.y > LOGICAL_HEIGHT + 30 ||
          bullet.x < -30 ||
          bullet.x > LOGICAL_WIDTH + 30
        ) {
          game.bullets.splice(i, 1);
        }
      }
    };

    const updateEnemies = (dt: number) => {
      const game = stateRef.current;
      const player = game.player;

      // Standard Enemies
      for (let i = game.enemies.length - 1; i >= 0; i--) {
        const enemy = game.enemies[i];
        enemy.patternTimer += dt;

        // Apply movement variations
        if (enemy.type === 'Scout') {
          // Bounces on screen walls
          if (enemy.x - enemy.width / 2 <= 10 || enemy.x + enemy.width / 2 >= LOGICAL_WIDTH - 10) {
            enemy.speedX = -enemy.speedX;
          }
          enemy.x += enemy.speedX * (dt / 16);
          enemy.y += enemy.speedY * (dt / 16);
        } else if (enemy.type === 'Striker') {
          // Fast dive after a small pause at spawn
          if (enemy.patternTimer < 800) {
            enemy.y += 0.8 * (dt / 16);
          } else {
            // Charges down fast with slight horizontal alignment to player
            const dx = player.x - enemy.x;
            enemy.x += Math.sign(dx) * 1.5 * (dt / 16);
            enemy.y += enemy.speedY * 1.3 * (dt / 16);
          }
        } else if (enemy.type === 'Elite') {
          // Hover-shoot mechanic: stops at Y: 180 and weaves left/right
          if (enemy.y < 180) {
            enemy.y += 1.8 * (dt / 16);
          } else {
            enemy.x += Math.sin(enemy.patternTimer / 400) * 1.5 * (dt / 16);
          }
        } else {
          // Standard Drones & Cruisers moving downwards
          enemy.y += enemy.speedY * (dt / 16);
        }

        // Drop out of screen buffer boundary
        if (enemy.y > LOGICAL_HEIGHT + 50) {
          game.enemies.splice(i, 1);
          continue;
        }

        // Enemy shooting engine
        enemy.shootCooldown -= dt;
        if (enemy.shootCooldown <= 0) {
          enemy.shootCooldown = enemy.type === 'Cruiser' ? 1800 : enemy.type === 'Elite' ? 1200 : 2500;
          fireEnemyWeapon(enemy);
        }
      }

      // Boss updates
      if (game.boss) {
        const boss = game.boss;
        boss.attackTimer += dt;
        boss.movementTimer += dt;

        if (boss.state === 'entering') {
          // Slow descend to coordinate 160
          if (boss.y < 160) {
            boss.y += 1.2 * (dt / 16);
          } else {
            boss.state = 'fight';
            sfx.playPowerup();
          }
        } else if (boss.state === 'fight') {
          // Float side-to-side
          boss.x = LOGICAL_WIDTH / 2 + Math.sin(boss.movementTimer / 1200) * 180;
          boss.y = 160 + Math.cos(boss.movementTimer / 800) * 30;

          // Attack routines depending on current health percentages
          const hpPercent = boss.hp / boss.maxHp;

          if (hpPercent > 0.65) {
            // Phase 1: Dynamic circular sweeps (12-way ring with faster intervals)
            if (boss.attackTimer >= 1400) {
              boss.attackTimer = 0;
              sfx.playEnemyShoot();
              // Fire ring of 12 bullets
              for (let angle = 0; angle < Math.PI * 2; angle += Math.PI / 6) {
                spawnBullet(boss.x, boss.y + 30, Math.cos(angle) * 3.5, Math.sin(angle) * 3.5, false, '#ec4899', 15);
              }
            }
          } else if (hpPercent > 0.3) {
            // Phase 2: Directed 5-way spray + faster intervals
            if (boss.phase === 1) {
              boss.phase = 2;
              spawnDebrisExplosion(boss.x, boss.y, '#ef4444', 25);
              sfx.playExplosion('large');
            }
            if (boss.attackTimer >= 900) {
              boss.attackTimer = 0;
              sfx.playEnemyShoot();
              // 5-way spray toward player direction
              const angleToPlayer = Math.atan2(player.y - boss.y, player.x - boss.x);
              for (let offset = -0.5; offset <= 0.5; offset += 0.25) {
                const finalAngle = angleToPlayer + offset;
                spawnBullet(boss.x, boss.y + 30, Math.cos(finalAngle) * 4.5, Math.sin(finalAngle) * 4.5, false, '#a855f7', 15);
              }
            }
          } else {
            // Phase 3: Chaos 4-Way Bullet Spiral + Targeted shots (Extreme speed)
            if (boss.phase === 2) {
              boss.phase = 3;
              spawnDebrisExplosion(boss.x, boss.y, '#f59e0b', 30);
              sfx.playExplosion('large');
            }
            if (boss.attackTimer >= 250) {
              boss.attackTimer = 0;
              sfx.playEnemyShoot();
              // Continuously spinning 4-way spirals
              const twistAngle = (boss.movementTimer / 80) % (Math.PI * 2);
              spawnBullet(boss.x - 30, boss.y + 20, Math.cos(twistAngle) * 4.0, Math.sin(twistAngle) * 4.0, false, '#f59e0b', 15);
              spawnBullet(boss.x + 30, boss.y + 20, Math.cos(twistAngle + Math.PI) * 4.0, Math.sin(twistAngle + Math.PI) * 4.0, false, '#22c55e', 15);
              spawnBullet(boss.x, boss.y + 40, Math.cos(twistAngle + Math.PI / 2) * 4.0, Math.sin(twistAngle + Math.PI / 2) * 4.0, false, '#ec4899', 15);
              spawnBullet(boss.x, boss.y, Math.cos(twistAngle - Math.PI / 2) * 4.0, Math.sin(twistAngle - Math.PI / 2) * 4.0, false, '#3b82f6', 15);
            }
          }
        } else if (boss.state === 'dying') {
          // Spawn continuous fire burst graphics on timer then destroy
          boss.y += 0.3 * (dt / 16);
          if (Math.random() < 0.25) {
            const rx = boss.x + (Math.random() * 120 - 60);
            const ry = boss.y + (Math.random() * 80 - 40);
            spawnDebrisExplosion(rx, ry, Math.random() > 0.5 ? '#ef4444' : '#eab308', 6);
            sfx.playExplosion('small');
            game.screenShake = 6;
          }
        }
      }
    };

    const fireEnemyWeapon = (enemy: Enemy) => {
      const game = stateRef.current;
      const player = game.player;

      if (enemy.y < 30) return; // Don't shoot while outside bounds

      sfx.playEnemyShoot();

      const angleToPlayer = Math.atan2(player.y - enemy.y, player.x - enemy.x);

      switch (enemy.type) {
        case 'Scout':
          // Fires standard downward fast beam
          spawnBullet(enemy.x, enemy.y + 10, 0, 5, false, '#3b82f6', 15);
          break;
        case 'Cruiser':
          // Heavy double targeted shot
          spawnBullet(enemy.x - 12, enemy.y + 15, Math.cos(angleToPlayer) * 4, Math.sin(angleToPlayer) * 4, false, '#10b981', 20);
          spawnBullet(enemy.x + 12, enemy.y + 15, Math.cos(angleToPlayer) * 4, Math.sin(angleToPlayer) * 4, false, '#10b981', 20);
          break;
        case 'Elite':
          // Circular 5-shot pattern
          for (let i = -2; i <= 2; i++) {
            const angle = angleToPlayer + i * 0.25;
            spawnBullet(enemy.x, enemy.y + 12, Math.cos(angle) * 4, Math.sin(angle) * 4, false, '#f97316', 16);
          }
          break;
        default:
          // Drone directs single shot toward player
          spawnBullet(enemy.x, enemy.y + 10, Math.cos(angleToPlayer) * 3.5, Math.sin(angleToPlayer) * 3.5, false, '#ec4899', 12);
          break;
      }
    };

    // Sub-module: Powerup drop items logic
    const updatePowerups = (dt: number) => {
      const game = stateRef.current;
      const player = game.player;

      for (let i = game.powerups.length - 1; i >= 0; i--) {
        const item = game.powerups[i];

        // Magnet attraction vector
        const dx = player.x - item.x;
        const dy = player.y - item.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        // Activates closer, or always active if Magnet upgrade was collected
        const magnetRange = 160;
        if (dist < magnetRange) {
          const speed = 7.5;
          item.x += (dx / dist) * speed * (dt / 16);
          item.y += (dy / dist) * speed * (dt / 16);
        } else {
          item.y += item.vy * (dt / 16); // Normal descend
        }

        // Boundaries check
        if (item.y > LOGICAL_HEIGHT + 30) {
          game.powerups.splice(i, 1);
        }
      }
    };

    const updateParticles = (dt: number) => {
      const game = stateRef.current;
      for (let i = game.particles.length - 1; i >= 0; i--) {
        const p = game.particles[i];

        p.x += p.vx * (dt / 16);
        p.y += p.vy * (dt / 16);
        p.alpha -= p.decay * (dt / 16);

        if (p.alpha <= 0) {
          game.particles.splice(i, 1);
        }
      }
    };

    // Sub-module: High-Speed Collision Math
    const checkCollisions = () => {
      const game = stateRef.current;
      const player = game.player;

      if (game.gameEnded) return;

      // AABB Intersections formula helper
      const checkAABB = (r1: { x: number; y: number; width: number; height: number }, r2: { x: number; y: number; width: number; height: number }) => {
        return (
          r1.x - r1.width / 2 < r2.x + r2.width / 2 &&
          r1.x + r1.width / 2 > r2.x - r2.width / 2 &&
          r1.y - r1.height / 2 < r2.y + r2.height / 2 &&
          r1.y + r1.height / 2 > r2.y - r2.height / 2
        );
      };

      // 1. Bullets touching Entities
      for (let i = game.bullets.length - 1; i >= 0; i--) {
        const bullet = game.bullets[i];

        if (bullet.isPlayer) {
          // Check Player Bullets touching regular Enemies
          let hit = false;
          for (let j = game.enemies.length - 1; j >= 0; j--) {
            const enemy = game.enemies[j];
            if (checkAABB(bullet, enemy)) {
              enemy.hp -= bullet.damage;
              hit = true;
              spawnDebrisExplosion(bullet.x, bullet.y, bullet.color, 3);

              if (enemy.hp <= 0) {
                handleEnemyDestruction(enemy);
                game.enemies.splice(j, 1);
              }
              break;
            }
          }

          // Check Player Bullets touching Boss
          if (!hit && game.boss && game.boss.state === 'fight') {
            const boss = game.boss;
            if (checkAABB(bullet, boss)) {
              boss.hp -= bullet.damage;
              hit = true;
              spawnDebrisExplosion(bullet.x, bullet.y, '#fff', 3);

              if (boss.hp <= 0) {
                handleBossDestruction();
              }
            }
          }

          if (hit) {
            game.bullets.splice(i, 1);
          }
        } else {
          // Check Enemy Bullets touching Player Ship
          if (checkAABB(bullet, player)) {
            damagePlayer(bullet.damage);
            game.bullets.splice(i, 1);
            game.screenShake = 12;
            spawnDebrisExplosion(player.x, player.y - 10, '#6366f1', 6);
          }
        }
      }

      // 2. Enemies touching Player Directly (Collisions / Ram)
      for (let i = game.enemies.length - 1; i >= 0; i--) {
        const enemy = game.enemies[i];
        if (checkAABB(enemy, player)) {
          damagePlayer(40); // Severe ramming damage
          handleEnemyDestruction(enemy);
          game.enemies.splice(i, 1);
          game.screenShake = 18;
        }
      }

      // 3. Powerups touching Player Directly
      for (let i = game.powerups.length - 1; i >= 0; i--) {
        const item = game.powerups[i];
        if (checkAABB(item, player)) {
          collectPowerup(item);
          game.powerups.splice(i, 1);
        }
      }
    };

    const handleEnemyDestruction = (enemy: Enemy) => {
      const game = stateRef.current;
      game.enemiesKilled++;
      game.player.score += enemy.scoreValue;
      setScoreStat(game.player.score);

      sfx.playExplosion('small');
      spawnDebrisExplosion(enemy.x, enemy.y, enemy.color, 16);

      // Random dynamic drop allocations (Powerup capsules)
      const dropRoll = Math.random();
      if (dropRoll < 0.16) {
        // Pick powerup context
        let type: PowerUpType = 'Crystal';
        const typeRoll = Math.random();
        if (typeRoll < 0.35) {
          type = 'Crystal';
        } else if (typeRoll < 0.6) {
          type = 'Shield';
        } else if (typeRoll < 0.8) {
          type = 'Power';
        } else {
          type = 'Bomb';
        }

        let color = '#ec4899';
        if (type === 'Power') color = '#22c55e'; // Green
        if (type === 'Shield') color = '#3b82f6'; // Blue
        if (type === 'Bomb') color = '#f43f5e'; // Magenta/Red

        game.powerups.push({
          id: Math.random().toString(),
          type,
          x: enemy.x,
          y: enemy.y,
          vy: 1.8,
          width: 25,
          height: 25,
          color,
        });
      }
    };

    const handleBossDestruction = () => {
      const game = stateRef.current;
      if (!game.boss) return;

      game.boss.state = 'dying';
      sfx.playExplosion('boss');
      game.screenShake = 30;

      // Delays actual transition to make explosion juice dramatic
      setTimeout(() => {
        const game = stateRef.current;
        if (!game.boss) return;

        game.player.score += 5000;
        setScoreStat(game.player.score);

        // Drop multiple powerups
        const awards: PowerUpType[] = ['Power', 'Shield', 'Bomb', 'Power', 'Crystal'];
        awards.forEach((type, idx) => {
          let color = '#ec4899';
          if (type === 'Power') color = '#22c55e';
          if (type === 'Shield') color = '#3b82f6';
          if (type === 'Bomb') color = '#f43f5e';

          game.powerups.push({
            id: Math.random().toString(),
            type,
            x: game.boss!.x + (idx * 24 - 48),
            y: game.boss!.y + 10,
            vy: 1.5,
            width: 25,
            height: 25,
            color,
            isBossReward: true, // Mark this item as a persistent Boss Reward
          });
        });

        // Initiate Transition to Stage Clear
        game.boss = null;
        game.stageClearActive = true;
        game.stageClearTimer = 5000; // 5-second beautiful "STAGE CLEAR" transition celebration!
        sfx.playPowerup();
      }, 2200);
    };

    const damagePlayer = (amount: number) => {
      const game = stateRef.current;
      const player = game.player;

      if (game.gameEnded) return;

      // If test mode is active (Invincible), ignore all incoming damage!
      if (game.isTestMode) return;

      // Shield acts as buffer, absorbs damage
      if (player.shield > 0) {
        player.shield -= amount;
        if (player.shield < 0) {
          player.hp += player.shield; // Carry remaining to health
          player.shield = 0;
        }
      } else {
        player.hp -= amount;
      }

      player.shieldRechargeCooldown = 4000; // Reset shield cooldown timer (4 seconds)

      sfx.playPlayerHit();

      // Trigger critical alert siren if health drops low
      if (player.hp <= player.maxHp * 0.3) {
        sfx.playHpWarning();
      }

      if (player.hp <= 0) {
        player.hp = 0;
        triggerPlayerDeath();
      }
    };

    const triggerPlayerDeath = () => {
      const game = stateRef.current;
      game.gameEnded = true;
      sfx.playExplosion('boss');
      sfx.stopBgm();

      // Spawn spectacular final explosion
      spawnDebrisExplosion(game.player.x, game.player.y, '#f59e0b', 50);

      setTimeout(() => {
        onGameOver(game.player.score, game.activeWave, game.enemiesKilled);
      }, 1500);
    };

    const collectPowerup = (item: PowerUp) => {
      const game = stateRef.current;
      const player = game.player;

      sfx.playPowerup();

      switch (item.type) {
        case 'Shield':
          // Entire recharge + small bonus
          player.shield = Math.min(player.maxShield, player.shield + 40);
          player.hp = Math.min(player.maxHp, player.hp + 10);
          break;
        case 'Power':
          player.weaponLevel = Math.min(5, player.weaponLevel + 1);
          // If this is a Boss Reward, increase the permanent base weapon level!
          if (item.isBossReward) {
            player.baseWeaponLevel = Math.min(5, player.baseWeaponLevel + 1);
          }
          break;
        case 'Bomb':
          player.bombs = Math.min(5, player.bombs + 1);
          setBombStat(player.bombs);
          break;
        case 'Crystal':
          player.score += 500;
          setScoreStat(player.score);
          break;
      }

      // Floating text effect
      game.particles.push({
        id: Math.random().toString(),
        x: player.x,
        y: player.y - 20,
        vx: 0,
        vy: -1.5,
        color: item.type === 'Power' ? '#22c55e' : item.type === 'Shield' ? '#3b82f6' : '#f59e0b',
        size: 15, // Indicates specialized text font drawing
        alpha: 1.0,
        decay: 0.03,
        shape: 'square' // will be mapped in rendering
      });
    };

    // Sub-module: Gorgeous high-level rendering system
    const render = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const scaleX = canvas.width / LOGICAL_WIDTH;
      const scaleY = canvas.height / LOGICAL_HEIGHT;

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      ctx.save();
      // Apply screen shake shifts
      if (stateRef.current.screenShake > 0) {
        const shake = stateRef.current.screenShake;
        const dx = (Math.random() * 2 - 1) * shake * scaleX;
        const dy = (Math.random() * 2 - 1) * shake * scaleY;
        ctx.translate(dx, dy);
      }

      // Render base scaling transform matrix
      ctx.scale(scaleX, scaleY);

      // 1. Dark Futuristic Grid & Space Background
      drawSpaceBackground(ctx);

      // 2. Powerups Drops
      drawPowerups(ctx);

      // 3. Bullets graphics
      drawBullets(ctx);

      // 4. Enemies rendering
      drawEnemies(ctx);

      // 5. Boss drawing
      drawBoss(ctx);

      // 6. Player ship rendering
      drawPlayer(ctx);

      // 7. Visual particle system
      drawParticles(ctx);

      // 8. Warning Overlay Systems
      drawWarnings(ctx);

      ctx.restore();

      // Screen space bomb or impact Flash effect (drawn over scaling matrices)
      if (stateRef.current.flashTime > 0) {
        ctx.save();
        ctx.fillStyle = `rgba(244, 63, 94, ${stateRef.current.flashTime / 30})`;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.restore();
      }
    };

    // Low level draw elements
    const drawSpaceBackground = (ctx: CanvasRenderingContext2D) => {
      // Deep space color
      ctx.fillStyle = '#030712';
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

      // Space grid vector
      ctx.strokeStyle = 'rgba(63, 63, 70, 0.04)';
      ctx.lineWidth = 1.0;
      const gridSize = 40;
      const scrollOffset = (performance.now() * 0.03) % gridSize;

      for (let x = 0; x < LOGICAL_WIDTH; x += gridSize) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, LOGICAL_HEIGHT);
        ctx.stroke();
      }

      for (let y = scrollOffset; y < LOGICAL_HEIGHT; y += gridSize) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(LOGICAL_WIDTH, y);
        ctx.stroke();
      }

      // Parallax star layers (vector lines/stars drawn lazily)
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      const t = performance.now();
      for (let i = 0; i < 40; i++) {
        // Pseudo random offsets mapping
        const sx = ((i * 179 + t * 0.05) % LOGICAL_WIDTH);
        const sy = ((i * 387 + t * 0.15) % LOGICAL_HEIGHT);
        ctx.fillRect(sx, sy, i % 3 === 0 ? 2 : 1, i % 3 === 0 ? 2 : 1);
      }
    };

    const drawPlayer = (ctx: CanvasRenderingContext2D) => {
      const game = stateRef.current;
      if (game.gameEnded) return;

      const player = game.player;
      const spec = SHIP_CLASSES[shipClass];

      ctx.save();
      ctx.translate(player.x, player.y);

      // Engine Flame thruster particle trails
      const flameLength = 12 + Math.sin(performance.now() * 0.05) * 6;
      ctx.beginPath();
      ctx.moveTo(-6, player.height / 2);
      ctx.lineTo(0, player.height / 2 + flameLength);
      ctx.lineTo(6, player.height / 2);
      ctx.closePath();
      const fireGlow = ctx.createLinearGradient(0, player.height / 2, 0, player.height / 2 + flameLength);
      fireGlow.addColorStop(0, '#f97316');
      fireGlow.addColorStop(1, 'rgba(239, 68, 68, 0)');
      ctx.fillStyle = fireGlow;
      ctx.fill();

      // Cyber ship vectors drawing
      ctx.shadowColor = spec.color;
      ctx.shadowBlur = 12;

      ctx.fillStyle = spec.color;
      ctx.strokeStyle = '#030712';
      ctx.lineWidth = 1.5;

      ctx.beginPath();
      if (shipClass === 'Vanguard') {
        // Balanced arrow-liner
        ctx.moveTo(0, -player.height / 2);
        ctx.lineTo(player.width / 2, player.height / 2);
        ctx.lineTo(player.width / 4, player.height / 3);
        ctx.lineTo(-player.width / 4, player.height / 3);
        ctx.lineTo(-player.width / 2, player.height / 2);
      } else if (shipClass === 'Aegis') {
        // Heavy armor shield-liner
        ctx.moveTo(0, -player.height / 2 - 2);
        ctx.bezierCurveTo(player.width / 2, -player.height / 4, player.width / 2, player.height / 2, 0, player.height / 2);
        ctx.bezierCurveTo(-player.width / 2, player.height / 2, -player.width / 2, -player.height / 4, 0, -player.height / 2 - 2);
      } else {
        // Phantom wings and dagger
        ctx.moveTo(0, -player.height / 2);
        ctx.lineTo(player.width / 2, player.height / 4);
        ctx.lineTo(player.width / 3, 0);
        ctx.lineTo(0, player.height / 3);
        ctx.lineTo(-player.width / 3, 0);
        ctx.lineTo(-player.width / 2, player.height / 4);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Glow cockpit orb
      ctx.beginPath();
      ctx.arc(0, -4, 4, 0, Math.PI * 2);
      ctx.fillStyle = '#fff';
      ctx.fill();

      // Draw active shield sphere if shield is full, currently active, or if test mode is enabled
      if (player.shield > 2 || game.isTestMode) {
        if (game.isTestMode) {
          // Beautiful emerald/gold pulsing high-energy aura for Invincibility
          const pulse = Math.sin(performance.now() * 0.015);
          ctx.shadowColor = '#10b981'; // Bright emerald green
          ctx.shadowBlur = 18 + pulse * 6;
          ctx.strokeStyle = `rgba(52, 211, 153, ${0.45 + pulse * 0.25})`;
          ctx.lineWidth = 3.0;
          ctx.beginPath();
          ctx.arc(0, -2, player.width * 0.85, 0, Math.PI * 2);
          ctx.stroke();

          // Outer secondary shimmer ring (Golden yellow)
          ctx.strokeStyle = `rgba(253, 224, 71, ${0.3 + pulse * 0.15})`;
          ctx.lineWidth = 1.0;
          ctx.beginPath();
          ctx.arc(0, -2, player.width * 0.95, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          ctx.shadowColor = '#6366f1';
          ctx.strokeStyle = `rgba(99, 102, 241, ${0.15 + Math.sin(performance.now() * 0.01) * 0.08})`;
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.arc(0, -2, player.width * 0.78, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      ctx.restore();
    };

    const drawEnemies = (ctx: CanvasRenderingContext2D) => {
      const game = stateRef.current;
      game.enemies.forEach((enemy) => {
        ctx.save();
        ctx.translate(enemy.x, enemy.y);

        ctx.shadowColor = enemy.color;
        ctx.shadowBlur = 8;
        ctx.fillStyle = enemy.color;
        ctx.strokeStyle = '#030712';
        ctx.lineWidth = 1.2;

        ctx.beginPath();
        if (enemy.type === 'Drone') {
          // Standard Pentagon
          ctx.moveTo(0, -enemy.height / 2);
          ctx.lineTo(enemy.width / 2, -enemy.height / 6);
          ctx.lineTo(enemy.width / 3, enemy.height / 2);
          ctx.lineTo(-enemy.width / 3, enemy.height / 2);
          ctx.lineTo(-enemy.width / 2, -enemy.height / 6);
        } else if (enemy.type === 'Scout') {
          // Flatten triangle sweeps
          ctx.moveTo(0, -enemy.height / 3);
          ctx.lineTo(enemy.width / 2, enemy.height / 2);
          ctx.lineTo(0, enemy.height / 4);
          ctx.lineTo(-enemy.width / 2, enemy.height / 2);
        } else if (enemy.type === 'Striker') {
          // Pointy dagger shape facing downwards
          ctx.moveTo(0, enemy.height / 2);
          ctx.lineTo(enemy.width / 2, -enemy.height / 2);
          ctx.lineTo(0, -enemy.height / 4);
          ctx.lineTo(-enemy.width / 2, -enemy.height / 2);
        } else {
          // Heavy Cruiser box wings
          ctx.moveTo(0, enemy.height / 2);
          ctx.lineTo(enemy.width / 2, enemy.height / 4);
          ctx.lineTo(enemy.width / 2, -enemy.height / 2);
          ctx.lineTo(enemy.width / 6, -enemy.height / 3);
          ctx.lineTo(-enemy.width / 6, -enemy.height / 3);
          ctx.lineTo(-enemy.width / 2, -enemy.height / 2);
          ctx.lineTo(-enemy.width / 2, enemy.height / 4);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Eye core flash
        ctx.beginPath();
        ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
        ctx.fillStyle = '#fff';
        ctx.fill();

        // Small indicator energy bar for heavy Cruisers/Elites
        if (enemy.hp < enemy.maxHp && (enemy.type === 'Cruiser' || enemy.type === 'Elite')) {
          ctx.shadowBlur = 0;
          ctx.fillStyle = 'rgba(24, 24, 27, 0.4)';
          ctx.fillRect(-enemy.width / 2, -enemy.height / 2 - 8, enemy.width, 3);
          ctx.fillStyle = '#10b981';
          ctx.fillRect(-enemy.width / 2, -enemy.height / 2 - 8, enemy.width * (enemy.hp / enemy.maxHp), 3);
        }

        ctx.restore();
      });
    };

    const drawBoss = (ctx: CanvasRenderingContext2D) => {
      const game = stateRef.current;
      if (!game.boss) return;

      const boss = game.boss;

      ctx.save();
      ctx.translate(boss.x, boss.y);

      // Massive glowing reactors
      ctx.shadowColor = '#ef4444';
      ctx.shadowBlur = 15;

      ctx.fillStyle = '#1e1b4b'; // Deep void shadow hull
      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 3.0;

      // Draw massive battlecruiser shapes
      ctx.beginPath();
      ctx.moveTo(0, boss.height / 2); // Center leading bow
      ctx.lineTo(boss.width / 4, boss.height / 4);
      ctx.lineTo(boss.width / 2, boss.height / 3);
      ctx.lineTo(boss.width / 2, -boss.height / 3);
      ctx.lineTo(boss.width / 3, -boss.height / 2);
      ctx.lineTo(-boss.width / 3, -boss.height / 2);
      ctx.lineTo(-boss.width / 2, -boss.height / 3);
      ctx.lineTo(-boss.width / 2, boss.height / 3);
      ctx.lineTo(-boss.width / 4, boss.height / 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Reactor engine cores
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-35, -boss.height / 2 - 3, 15, 6);
      ctx.fillRect(20, -boss.height / 2 - 3, 15, 6);

      // Shield overlay for Boss Phase indicators
      if (boss.state === 'fight') {
        ctx.beginPath();
        ctx.arc(0, 0, boss.width * 0.55, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(244, 63, 94, ${0.1 + Math.sin(performance.now() * 0.008) * 0.05})`;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      ctx.restore();
    };

    const drawBullets = (ctx: CanvasRenderingContext2D) => {
      const game = stateRef.current;
      game.bullets.forEach((bullet) => {
        ctx.save();
        ctx.shadowColor = bullet.color;
        ctx.shadowBlur = bullet.isPlayer ? 10 : 6;
        ctx.fillStyle = bullet.color;

        ctx.beginPath();
        if (bullet.isPlayer) {
          // Player lasers are elegant elongated lines
          ctx.fillRect(bullet.x - bullet.width / 2, bullet.y - bullet.height / 2, bullet.width, bullet.height);
        } else {
          // Enemy projectiles are glowing vector circles/orbs
          ctx.arc(bullet.x, bullet.y, bullet.width, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      });
    };

    const drawPowerups = (ctx: CanvasRenderingContext2D) => {
      const game = stateRef.current;
      game.powerups.forEach((p) => {
        ctx.save();
        ctx.translate(p.x, p.y);

        ctx.shadowColor = p.color;
        ctx.shadowBlur = 10;
        ctx.fillStyle = p.color;
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1.0;

        // Visual Hexagonal Shield capsule capsule
        ctx.beginPath();
        const r = p.width / 2;
        for (let i = 0; i < 6; i++) {
          const angle = (Math.PI / 3) * i;
          ctx.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Capsule Label signature marker
        ctx.fillStyle = '#030712';
        ctx.font = 'bold 9px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        
        let label = 'C';
        if (p.type === 'Power') label = 'P';
        if (p.type === 'Shield') label = 'S';
        if (p.type === 'Bomb') label = 'B';
        ctx.fillText(label, 0, 0);

        ctx.restore();
      });
    };

    const drawParticles = (ctx: CanvasRenderingContext2D) => {
      const game = stateRef.current;
      game.particles.forEach((p) => {
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;

        if (p.size > 14) {
          // Floating Text indicator trick (Powerup markers)
          ctx.font = 'bold 12px sans-serif';
          ctx.textAlign = 'center';
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 6;
          // Render tag text
          let label = '+500 PTS';
          if (p.color === '#22c55e') label = 'WEAPON LEVEL UP!';
          if (p.color === '#3b82f6') label = 'SHIELD BOOST!';
          if (p.color === '#f59e0b') label = 'BOMB LOADED!';
          ctx.fillText(label, p.x, p.y);
        } else if (p.shape === 'line') {
          // Vector ring line segments
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - p.vx * 3, p.y - p.vy * 3);
          ctx.stroke();
        } else {
          // Default particle dots
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      });
    };

    const drawWarnings = (ctx: CanvasRenderingContext2D) => {
      const game = stateRef.current;

      // 1. Boss Alarm flash warning
      if (game.bossIncoming) {
        ctx.save();
        ctx.fillStyle = `rgba(239, 68, 68, ${0.08 + Math.sin(performance.now() * 0.012) * 0.04})`;
        ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

        ctx.fillStyle = '#ef4444';
        ctx.font = 'black 24px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('⚡ WARNING: BOSS INCOMING ⚡', LOGICAL_WIDTH / 2, LOGICAL_HEIGHT / 2 - 40);

        ctx.fillStyle = '#7f1d1d';
        ctx.fillRect(LOGICAL_WIDTH / 2 - 100, LOGICAL_HEIGHT / 2 - 20, 200, 4);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(LOGICAL_WIDTH / 2 - 100, LOGICAL_HEIGHT / 2 - 20, 200 * (game.bossIncomingTimer / 4000), 4);

        ctx.restore();
      }

      // 2. Boss Health Bar (Top of screen overlay)
      if (game.boss && game.boss.state === 'fight') {
        const boss = game.boss;
        ctx.save();

        // Label
        ctx.fillStyle = '#f43f5e';
        ctx.font = 'bold 11px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`ENEMY CAPITAL FLAGSHIP (WAVE ${game.activeWave})`, LOGICAL_WIDTH / 2, 45);

        // Container
        ctx.fillStyle = 'rgba(24, 24, 27, 0.6)';
        ctx.fillRect(LOGICAL_WIDTH / 2 - 180, 52, 360, 8);

        // HP fluid indicator
        const widthPercent = boss.hp / boss.maxHp;
        const colorGlow = boss.phase === 3 ? '#ea580c' : boss.phase === 2 ? '#a855f7' : '#ec4899';
        ctx.fillStyle = colorGlow;
        ctx.fillRect(LOGICAL_WIDTH / 2 - 180, 52, 360 * widthPercent, 8);

        // Border vector
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
        ctx.strokeRect(LOGICAL_WIDTH / 2 - 180, 52, 360, 8);

        ctx.restore();
      }

      // 3. Stage Clear Overlay
      if (game.stageClearActive) {
        ctx.save();
        
        // Fullscreen lighter semi-transparent overlay to keep the background game active and bright
        ctx.fillStyle = 'rgba(9, 9, 11, 0.35)';
        ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

        // Radiant emerald green vector core background gradient (brighter/wider)
        const gradient = ctx.createRadialGradient(
          LOGICAL_WIDTH / 2, LOGICAL_HEIGHT / 2, 20,
          LOGICAL_WIDTH / 2, LOGICAL_HEIGHT / 2, 280
        );
        gradient.addColorStop(0, 'rgba(52, 211, 153, 0.45)');
        gradient.addColorStop(0.5, 'rgba(16, 185, 129, 0.15)');
        gradient.addColorStop(1, 'rgba(16, 185, 129, 0)');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, LOGICAL_HEIGHT / 2 - 160, LOGICAL_WIDTH, 320);

        // Title text glow drop-shadow effects
        ctx.textAlign = 'center';
        ctx.fillStyle = '#34d399'; // Bright emerald/mint
        ctx.font = '900 38px monospace';
        ctx.shadowColor = '#34d399';
        ctx.shadowBlur = 25;
        ctx.fillText(`STAGE ${game.activeWave} CLEAR`, LOGICAL_WIDTH / 2, LOGICAL_HEIGHT / 2 - 25);

        // Subtext and translations
        ctx.shadowBlur = 10;
        ctx.shadowColor = 'rgba(16, 185, 129, 0.6)';
        ctx.fillStyle = '#ffffff'; // Pristine glowing white
        ctx.font = '800 14px monospace';
        ctx.fillText('MISSION SUCCESSFULLY ACCOMPLISHED', LOGICAL_WIDTH / 2, LOGICAL_HEIGHT / 2 + 15);
        
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#cbd5e1'; // Clear slate/zinc text
        ctx.font = '600 12px monospace';
        ctx.fillText('SYSTEM RESETTING FOR NEXT DEPLOYMENT...', LOGICAL_WIDTH / 2, LOGICAL_HEIGHT / 2 + 35);

        // Progress loader bar
        const durationLimit = 5000; // Timer duration in ms
        const loadRatio = Math.max(0, Math.min(1, game.stageClearTimer / durationLimit));
        
        // Progress Container track
        ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
        ctx.fillRect(LOGICAL_WIDTH / 2 - 120, LOGICAL_HEIGHT / 2 + 65, 240, 8);

        // Dynamic Loading state (Bright green/cyan color transition)
        ctx.fillStyle = '#34d399';
        ctx.fillRect(LOGICAL_WIDTH / 2 - 120, LOGICAL_HEIGHT / 2 + 65, 240 * loadRatio, 8);

        // Border vector stroke
        ctx.strokeStyle = 'rgba(52, 211, 153, 0.4)';
        ctx.strokeRect(LOGICAL_WIDTH / 2 - 120, LOGICAL_HEIGHT / 2 + 65, 240, 8);

        // Dynamic Countdown Label
        ctx.fillStyle = '#e4e4e7';
        ctx.font = '700 12px monospace';
        ctx.fillText(`PREPARING STAGE ${game.activeWave + 1} (${(game.stageClearTimer / 1000).toFixed(1)}S)`, LOGICAL_WIDTH / 2, LOGICAL_HEIGHT / 2 + 92);

        ctx.restore();
      }
    };

    // Begin looping
    animationId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(animationId);
    };
  }, [shipClass, isPaused]);

  const state = stateRef.current;
  const hpPercent = (state.player.hp / state.player.maxHp) * 100;
  const shieldPercent = (state.player.shield / state.player.maxShield) * 100;

  return (
    <div ref={containerRef} className="relative w-full h-full flex items-center justify-center bg-zinc-950 p-2">
      {/* Game Layout Frame Wrapper */}
      <div className="relative w-full h-[95vh] max-h-[850px] aspect-[3/4] bg-zinc-900 rounded-3xl border-4 border-zinc-800 shadow-[0_0_60px_rgba(0,0,0,0.9)] overflow-hidden flex flex-col justify-between">
        
        {/* HTML5 Playing Canvas */}
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full cursor-crosshair block z-0"
        />

        {/* Floating Top In-Game HUD overlay (Native HTML styles overlaid on canvas) */}
        <div className="absolute top-0 inset-x-0 p-3 flex justify-between items-start pointer-events-none select-none z-10 font-mono">
          {/* Top Left Stats: Score and Wave progress */}
          <div className="flex flex-col gap-1.5 p-2 bg-zinc-950/70 border border-zinc-850 backdrop-blur rounded-xl max-w-[150px]">
            <span className="text-[10px] text-zinc-500 uppercase tracking-wider">Score</span>
            <span className="text-sm font-black text-cyan-400 leading-none">{scoreStat.toLocaleString()}</span>
            
            <div className="flex items-center gap-1.5 mt-0.5 border-t border-zinc-850 pt-1">
              <span className="text-[10px] text-zinc-500">WAVE {waveStat}</span>
              <div className="h-1.5 w-14 bg-zinc-900 rounded-full overflow-hidden">
                <div
                  className="h-full bg-orange-500 rounded-full transition-all duration-300"
                  style={{ width: `${stateRef.current.waveProgress}%` }}
                />
              </div>
            </div>
          </div>

          {/* Top Center Stats: Dynamic High Score display */}
          <div className="flex flex-col items-center gap-1.5 p-2 bg-zinc-950/70 border border-zinc-850 backdrop-blur rounded-xl min-w-[110px] max-w-[150px] shrink-0">
            <span className="text-[9px] text-yellow-500 uppercase tracking-widest font-extrabold flex items-center gap-1">
              <Star className="w-3 h-3 text-yellow-500 fill-yellow-500 animate-pulse" /> HI-SCORE
            </span>
            <span className="text-sm font-black text-yellow-400 leading-none">{highScoreStat.toLocaleString()}</span>
          </div>

          {/* Top Right Actions: Pause or Mute controls */}
          <div className="flex items-center gap-1.5 pointer-events-auto">
            <button
              id="hud-btn-mute"
              onClick={handleToggleMute}
              className="p-2 bg-zinc-950/70 hover:bg-zinc-900 border border-zinc-850 hover:border-zinc-700 active:scale-95 transition-all text-zinc-400 rounded-lg cursor-pointer"
            >
              {muted ? <VolumeX className="w-3.5 h-3.5 text-red-500" /> : <Volume2 className="w-3.5 h-3.5 text-cyan-400" />}
            </button>
            <button
              id="hud-btn-pause"
              onClick={() => { sfx.playPowerup(); onPauseToggle(!isPaused); }}
              className="p-2 bg-zinc-950/70 hover:bg-zinc-900 border border-zinc-850 hover:border-zinc-700 active:scale-95 transition-all text-zinc-400 rounded-lg cursor-pointer"
            >
              <Pause className="w-3.5 h-3.5 text-indigo-400" />
            </button>
          </div>
        </div>

        {/* Bottom Status bar (HP, Shield, and Bomb) */}
        <div className="absolute bottom-0 inset-x-0 p-3 bg-gradient-to-t from-zinc-950/90 to-transparent pointer-events-none select-none z-10 flex items-center justify-between font-mono gap-4">
          
          {/* Health and Shield progress sliders */}
          <div className="flex-1 flex flex-col gap-1.5 p-2 bg-zinc-950/70 border border-zinc-850 rounded-xl max-w-[240px] pointer-events-auto">
            {/* HP */}
            <div className="flex flex-col gap-0.5">
              <div className="flex justify-between items-center text-[10px]">
                <span className="text-zinc-500 uppercase tracking-widest text-[9px]">Hull HP</span>
                <span className="font-extrabold text-red-400">{stateRef.current.player.hp}</span>
              </div>
              <div className="h-2 w-full bg-zinc-900 rounded-full overflow-hidden border border-zinc-850">
                <div
                  className="h-full bg-gradient-to-r from-red-600 to-rose-500 rounded-full transition-all duration-300"
                  style={{ width: `${Math.max(0, hpPercent)}%` }}
                />
              </div>
            </div>

            {/* Shield */}
            <div className="flex flex-col gap-0.5">
              <div className="flex justify-between items-center text-[10px]">
                <span className="text-zinc-500 uppercase tracking-widest text-[9px]">Shield</span>
                <span className="font-extrabold text-indigo-400">{Math.round(stateRef.current.player.shield)}</span>
              </div>
              <div className="h-2 w-full bg-zinc-900 rounded-full overflow-hidden border border-zinc-850">
                <div
                  className="h-full bg-gradient-to-r from-indigo-600 to-cyan-500 rounded-full transition-all duration-300"
                  style={{ width: `${Math.max(0, shieldPercent)}%` }}
                />
              </div>
            </div>

            {/* Test Mode Switch */}
            <div className="flex items-center justify-between border-t border-zinc-850/60 pt-1.5 mt-1 select-none">
              <span className="text-[9px] text-zinc-500 uppercase tracking-widest flex items-center gap-1.5">
                <AlertOctagon className={`w-3 h-3 ${testMode ? 'text-emerald-400 fill-emerald-950/40 animate-pulse' : 'text-zinc-500'}`} />
                Test Mode
              </span>
              <button
                id="hud-btn-test-mode"
                onClick={handleToggleTestMode}
                className={`px-2 py-0.5 rounded text-[9px] font-extrabold uppercase transition-all tracking-wider cursor-pointer ${
                  testMode
                    ? 'bg-emerald-500/20 border border-emerald-500/50 text-emerald-300 shadow-[0_0_8px_rgba(52,211,153,0.25)]'
                    : 'bg-zinc-900 border border-zinc-800 text-zinc-500 hover:text-zinc-400 hover:border-zinc-700'
                }`}
              >
                {testMode ? 'INVINCIBLE' : 'OFF'}
              </button>
            </div>
          </div>

          {/* Bomb trigger button */}
          <div className="flex flex-col items-center gap-1 border-l border-zinc-850/80 pl-4 pointer-events-auto shrink-0">
            <button
              id="hud-btn-bomb"
              onClick={triggerBomb}
              disabled={bombStat <= 0}
              className={`flex items-center justify-center p-3 rounded-xl border transition-all cursor-pointer select-none active:scale-95 ${
                bombStat > 0
                  ? 'bg-red-500/10 hover:bg-red-500/20 border-red-500/30 text-red-400 shadow-[0_0_12px_rgba(239,68,68,0.1)]'
                  : 'bg-zinc-900 border-zinc-850 text-zinc-650 cursor-not-allowed opacity-30'
              }`}
            >
              <Zap className="w-5 h-5 fill-current" />
            </button>
            <div className="flex gap-1">
              {[...Array(5)].map((_, idx) => (
                <div
                  key={idx}
                  className={`w-1.5 h-1.5 rounded-full ${idx < bombStat ? 'bg-red-500 shadow-[0_0_6px_rgba(239,68,68,0.4)]' : 'bg-zinc-800'}`}
                />
              ))}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
