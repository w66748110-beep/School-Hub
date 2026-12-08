import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, RotateCcw, Trophy, Shield, Zap, Heart, Crosshair, Radio, Bomb } from 'lucide-react';
import confetti from 'canvas-confetti';
import { sound } from '../../utils/audio';
import { getGameStat, recordGameSession } from '../../utils/storage';

interface Star {
  x: number;
  y: number;
  size: number;
  speed: number;
  brightness: number;
}

interface Bullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  isEnemy: boolean;
  color: string;
}

interface Enemy {
  id: number;
  type: 'scout' | 'cruiser' | 'drone' | 'boss';
  x: number;
  y: number;
  width: number;
  height: number;
  hp: number;
  maxHp: number;
  vx: number;
  vy: number;
  shootCooldown: number;
  color: string;
}

interface PowerUp {
  x: number;
  y: number;
  type: 'triple' | 'shield' | 'bomb' | 'health';
  vy: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  alpha: number;
  size: number;
}

export default function SpaceShooterGame() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [score, setScore] = useState<number>(0);
  const [highScore, setHighScore] = useState<number>(0);
  const [lives, setLives] = useState<number>(3);
  const [shieldActive, setShieldActive] = useState<boolean>(false);
  const [sector, setSector] = useState<number>(1);
  const [bombs, setBombs] = useState<number>(2);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isGameOver, setIsGameOver] = useState<boolean>(false);
  const [hasWon, setHasWon] = useState<boolean>(false);
  const [radarScannerAngle, setRadarScannerAngle] = useState<number>(0);
  const [isNewHigh, setIsNewHigh] = useState<boolean>(false);

  // Mutable Game Loop State
  const stateRef = useRef({
    playerX: 200,
    playerY: 420,
    playerWidth: 32,
    playerHeight: 38,
    speed: 5.5,
    isLeft: false,
    isRight: false,
    isUp: false,
    isDown: false,
    isShooting: false,
    shootTimer: 0,
    shootInterval: 12,
    weaponType: 'normal' as 'normal' | 'triple',
    weaponTimer: 0,
    shield: false,
    lives: 3,
    score: 0,
    bombs: 2,
    sector: 1,
    sectorProgress: 0,
    stars: [] as Star[],
    bullets: [] as Bullet[],
    enemies: [] as Enemy[],
    powerups: [] as PowerUp[],
    particles: [] as Particle[],
    isPlaying: false,
    isGameOver: false,
    hasWon: false,
    touchTargetX: null as number | null,
    touchTargetY: null as number | null,
  });

  // Load stats
  useEffect(() => {
    const stats = getGameStat('spaceshooter');
    setHighScore(stats.highScore);
    initStars();
  }, []);

  const initStars = () => {
    const stars: Star[] = [];
    for (let i = 0; i < 90; i++) {
      stars.push({
        x: Math.random() * 440,
        y: Math.random() * 500,
        size: Math.random() < 0.6 ? 1 : Math.random() < 0.85 ? 1.5 : 2.5,
        speed: 0.5 + Math.random() * 2.5,
        brightness: 0.3 + Math.random() * 0.7,
      });
    }
    stateRef.current.stars = stars;
  };

  const resetGame = useCallback(() => {
    initStars();
    const st = stateRef.current;
    st.playerX = 200;
    st.playerY = 420;
    st.lives = 3;
    st.score = 0;
    st.bombs = 2;
    st.sector = 1;
    st.sectorProgress = 0;
    st.shield = false;
    st.weaponType = 'normal';
    st.weaponTimer = 0;
    st.bullets = [];
    st.enemies = [];
    st.powerups = [];
    st.particles = [];
    st.isPlaying = true;
    st.isGameOver = false;
    st.hasWon = false;
    st.touchTargetX = null;
    st.touchTargetY = null;

    setScore(0);
    setLives(3);
    setShieldActive(false);
    setSector(1);
    setBombs(2);
    setIsGameOver(false);
    setHasWon(false);
    setIsNewHigh(false);
    setIsPlaying(true);
    sound.playClick();
  }, []);

  // Deploy EMP Bomb
  const triggerBomb = useCallback(() => {
    const st = stateRef.current;
    if (st.bombs <= 0 || !st.isPlaying || st.isGameOver) return;

    st.bombs -= 1;
    setBombs(st.bombs);
    sound.playExplosion();

    // Destroy all enemy bullets and damage enemies
    st.bullets = st.bullets.filter((b) => !b.isEnemy);
    st.enemies.forEach((enemy) => {
      enemy.hp -= 5;
      for (let i = 0; i < 12; i++) {
        st.particles.push({
          x: enemy.x + enemy.width / 2,
          y: enemy.y + enemy.height / 2,
          vx: (Math.random() - 0.5) * 8,
          vy: (Math.random() - 0.5) * 8,
          color: '#38bdf8',
          alpha: 1,
          size: 3,
        });
      }
    });

    // Flash particles
    for (let i = 0; i < 40; i++) {
      st.particles.push({
        x: Math.random() * 440,
        y: Math.random() * 500,
        vx: (Math.random() - 0.5) * 10,
        vy: (Math.random() - 0.5) * 10,
        color: '#818cf8',
        alpha: 1,
        size: 4,
      });
    }
  }, []);

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }

      const st = stateRef.current;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') st.isLeft = true;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') st.isRight = true;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') st.isUp = true;
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') st.isDown = true;
      if (e.key === ' ' || e.code === 'Space') {
        if (!st.isPlaying || st.isGameOver) {
          resetGame();
        } else {
          st.isShooting = true;
        }
      }
      if (e.key === 'b' || e.key === 'B') {
        triggerBomb();
      }
      if (e.key === 'p' || e.key === 'P') {
        setIsPlaying((prev) => !prev);
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const st = stateRef.current;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') st.isLeft = false;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') st.isRight = false;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') st.isUp = false;
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') st.isDown = false;
      if (e.key === ' ' || e.code === 'Space') st.isShooting = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [resetGame, triggerBomb]);

  // Touch and pointer tracking
  const handlePointerDown = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    const st = stateRef.current;
    st.touchTargetX = (clientX - rect.left) * scaleX;
    st.touchTargetY = (clientY - rect.top) * scaleY;
    st.isShooting = true;

    if (!st.isPlaying && !st.isGameOver) {
      setIsPlaying(true);
    }
  };

  const handlePointerMove = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    const st = stateRef.current;
    st.touchTargetX = (clientX - rect.left) * scaleX;
    st.touchTargetY = (clientY - rect.top) * scaleY;
  };

  const handlePointerUp = () => {
    const st = stateRef.current;
    st.touchTargetX = null;
    st.touchTargetY = null;
    st.isShooting = false;
  };

  // Radar scanner animation loop
  useEffect(() => {
    const radarTimer = setInterval(() => {
      setRadarScannerAngle((prev) => (prev + 0.08) % (Math.PI * 2));
    }, 50);
    return () => clearInterval(radarTimer);
  }, []);

  // Main 60fps Loop
  useEffect(() => {
    stateRef.current.isPlaying = isPlaying;
    if (!isPlaying) return;

    let animId: number;

    const gameLoop = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const st = stateRef.current;

      // 1. Update Player Movement (Keyboard or Touch Follow)
      if (st.touchTargetX !== null && st.touchTargetY !== null) {
        const dx = st.touchTargetX - (st.playerX + st.playerWidth / 2);
        const dy = st.touchTargetY - (st.playerY + st.playerHeight / 2);
        st.playerX += dx * 0.15;
        st.playerY += dy * 0.15;
      } else {
        if (st.isLeft) st.playerX -= st.speed;
        if (st.isRight) st.playerX += st.speed;
        if (st.isUp) st.playerY -= st.speed;
        if (st.isDown) st.playerY += st.speed;
      }

      // Constrain player to bounds
      st.playerX = Math.max(10, Math.min(canvas.width - st.playerWidth - 10, st.playerX));
      st.playerY = Math.max(20, Math.min(canvas.height - st.playerHeight - 15, st.playerY));

      // Engine Thruster Flame Particles
      st.particles.push({
        x: st.playerX + st.playerWidth / 2 + (Math.random() - 0.5) * 6,
        y: st.playerY + st.playerHeight,
        vx: (Math.random() - 0.5) * 1.5,
        vy: 2 + Math.random() * 3,
        color: Math.random() < 0.6 ? '#38bdf8' : '#818cf8',
        alpha: 0.9,
        size: 2.5,
      });

      // 2. Weapon Timer & Auto-Fire
      st.shootTimer++;
      if (st.weaponTimer > 0) {
        st.weaponTimer--;
        if (st.weaponTimer === 0) st.weaponType = 'normal';
      }

      if (st.isShooting && st.shootTimer >= st.shootInterval) {
        st.shootTimer = 0;
        sound.playLaser();

        if (st.weaponType === 'triple') {
          // Triple Spread
          st.bullets.push({
            x: st.playerX + st.playerWidth / 2 - 2,
            y: st.playerY,
            vx: 0,
            vy: -9,
            isEnemy: false,
            color: '#c084fc',
          });
          st.bullets.push({
            x: st.playerX + st.playerWidth / 2 - 2,
            y: st.playerY,
            vx: -2.5,
            vy: -8.5,
            isEnemy: false,
            color: '#c084fc',
          });
          st.bullets.push({
            x: st.playerX + st.playerWidth / 2 - 2,
            y: st.playerY,
            vx: 2.5,
            vy: -8.5,
            isEnemy: false,
            color: '#c084fc',
          });
        } else {
          // Dual Plasma Cannons
          st.bullets.push({
            x: st.playerX + 6,
            y: st.playerY + 4,
            vx: 0,
            vy: -9,
            isEnemy: false,
            color: '#38bdf8',
          });
          st.bullets.push({
            x: st.playerX + st.playerWidth - 8,
            y: st.playerY + 4,
            vx: 0,
            vy: -9,
            isEnemy: false,
            color: '#38bdf8',
          });
        }
      }

      // 3. Enemy Spawner based on Sector
      st.sectorProgress++;
      const spawnRate = Math.max(35, 75 - st.sector * 10);
      if (st.sectorProgress % spawnRate === 0 && st.enemies.length < 8) {
        const randX = 30 + Math.random() * (canvas.width - 60);
        const randType =
          st.sector >= 2 && Math.random() < 0.35
            ? 'cruiser'
            : Math.random() < 0.4
            ? 'drone'
            : 'scout';

        if (randType === 'cruiser') {
          st.enemies.push({
            id: Math.random(),
            type: 'cruiser',
            x: randX,
            y: -35,
            width: 36,
            height: 32,
            hp: 4,
            maxHp: 4,
            vx: (Math.random() - 0.5) * 1.5,
            vy: 1.4,
            shootCooldown: 40 + Math.random() * 40,
            color: '#f43f5e',
          });
        } else if (randType === 'drone') {
          st.enemies.push({
            id: Math.random(),
            type: 'drone',
            x: randX,
            y: -25,
            width: 22,
            height: 22,
            hp: 1,
            maxHp: 1,
            vx: (Math.random() - 0.5) * 3,
            vy: 2.8,
            shootCooldown: 999, // kamikaze dive
            color: '#f59e0b',
          });
        } else {
          st.enemies.push({
            id: Math.random(),
            type: 'scout',
            x: randX,
            y: -25,
            width: 26,
            height: 24,
            hp: 2,
            maxHp: 2,
            vx: Math.sin(st.sectorProgress * 0.05) * 2,
            vy: 1.8,
            shootCooldown: 50 + Math.random() * 40,
            color: '#a855f7',
          });
        }
      }

      // Check sector progression (Sector 1 -> Sector 2 -> Sector 3)
      if (st.score > st.sector * 600 && st.sector < 3) {
        st.sector += 1;
        setSector(st.sector);
        sound.playWin();
      }

      // 4. Update Stars (Parallax)
      st.stars.forEach((star) => {
        star.y += star.speed;
        if (star.y > canvas.height) {
          star.y = 0;
          star.x = Math.random() * canvas.width;
        }
      });

      // 5. Update Bullets
      for (let i = st.bullets.length - 1; i >= 0; i--) {
        const b = st.bullets[i];
        b.x += b.vx;
        b.y += b.vy;

        // Offscreen check
        if (b.y < -10 || b.y > canvas.height + 10 || b.x < -10 || b.x > canvas.width + 10) {
          st.bullets.splice(i, 1);
          continue;
        }

        // Player bullet hits Enemy
        if (!b.isEnemy) {
          for (let j = st.enemies.length - 1; j >= 0; j--) {
            const enemy = st.enemies[j];
            if (
              b.x >= enemy.x &&
              b.x <= enemy.x + enemy.width &&
              b.y >= enemy.y &&
              b.y <= enemy.y + enemy.height
            ) {
              st.bullets.splice(i, 1);
              enemy.hp -= 1;

              // Spark impact
              for (let p = 0; p < 4; p++) {
                st.particles.push({
                  x: b.x,
                  y: b.y,
                  vx: (Math.random() - 0.5) * 4,
                  vy: (Math.random() - 0.5) * 4,
                  color: '#facc15',
                  alpha: 1,
                  size: 2,
                });
              }

              if (enemy.hp <= 0) {
                // Enemy Destroyed
                sound.playExplosion();
                const pts = enemy.type === 'cruiser' ? 60 : enemy.type === 'drone' ? 30 : 20;
                st.score += pts;
                setScore(st.score);

                // Chance to drop power-up
                if (Math.random() < 0.22) {
                  const types: ('triple' | 'shield' | 'bomb' | 'health')[] = [
                    'triple',
                    'shield',
                    'bomb',
                    'health',
                  ];
                  st.powerups.push({
                    x: enemy.x + enemy.width / 2,
                    y: enemy.y,
                    type: types[Math.floor(Math.random() * types.length)],
                    vy: 1.5,
                  });
                }

                // Explosion burst
                for (let p = 0; p < 14; p++) {
                  st.particles.push({
                    x: enemy.x + enemy.width / 2,
                    y: enemy.y + enemy.height / 2,
                    vx: (Math.random() - 0.5) * 6,
                    vy: (Math.random() - 0.5) * 6,
                    color: enemy.color,
                    alpha: 1,
                    size: 3,
                  });
                }

                st.enemies.splice(j, 1);
              }
              break;
            }
          }
        } else {
          // Enemy bullet hits Player
          if (
            b.x >= st.playerX &&
            b.x <= st.playerX + st.playerWidth &&
            b.y >= st.playerY &&
            b.y <= st.playerY + st.playerHeight
          ) {
            st.bullets.splice(i, 1);
            handlePlayerHit();
          }
        }
      }

      // 6. Update Enemies
      for (let i = st.enemies.length - 1; i >= 0; i--) {
        const enemy = st.enemies[i];
        enemy.x += enemy.vx;
        enemy.y += enemy.vy;

        // Bounce walls horizontally
        if (enemy.x <= 10 || enemy.x + enemy.width >= canvas.width - 10) {
          enemy.vx = -enemy.vx;
        }

        // Enemy shooting
        enemy.shootCooldown--;
        if (enemy.shootCooldown <= 0 && enemy.y > 0 && enemy.y < canvas.height - 120) {
          enemy.shootCooldown = 60 + Math.random() * 50;
          st.bullets.push({
            x: enemy.x + enemy.width / 2,
            y: enemy.y + enemy.height,
            vx: (st.playerX + st.playerWidth / 2 - (enemy.x + enemy.width / 2)) * 0.015,
            vy: 4.5,
            isEnemy: true,
            color: '#f43f5e',
          });
        }

        // Collision with Player
        if (
          st.playerX < enemy.x + enemy.width &&
          st.playerX + st.playerWidth > enemy.x &&
          st.playerY < enemy.y + enemy.height &&
          st.playerY + st.playerHeight > enemy.y
        ) {
          st.enemies.splice(i, 1);
          handlePlayerHit();
          continue;
        }

        // Offscreen cleanup
        if (enemy.y > canvas.height + 40) {
          st.enemies.splice(i, 1);
        }
      }

      // 7. Update Power-ups
      for (let i = st.powerups.length - 1; i >= 0; i--) {
        const p = st.powerups[i];
        p.y += p.vy;

        // Collect powerup
        if (
          st.playerX < p.x + 18 &&
          st.playerX + st.playerWidth > p.x - 18 &&
          st.playerY < p.y + 18 &&
          st.playerY + st.playerHeight > p.y - 18
        ) {
          sound.playPowerup();
          if (p.type === 'triple') {
            st.weaponType = 'triple';
            st.weaponTimer = 400; // ~7 seconds
          } else if (p.type === 'shield') {
            st.shield = true;
            setShieldActive(true);
          } else if (p.type === 'bomb') {
            st.bombs = Math.min(5, st.bombs + 1);
            setBombs(st.bombs);
          } else if (p.type === 'health') {
            st.lives = Math.min(5, st.lives + 1);
            setLives(st.lives);
          }
          st.powerups.splice(i, 1);
          continue;
        }

        if (p.y > canvas.height + 20) {
          st.powerups.splice(i, 1);
        }
      }

      // 8. Update Particles
      for (let i = st.particles.length - 1; i >= 0; i--) {
        const p = st.particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.alpha -= 0.025;
        if (p.alpha <= 0) {
          st.particles.splice(i, 1);
        }
      }

      // ================= DRAW FRAME =================
      ctx.fillStyle = '#060913';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Draw Parallax Stars
      st.stars.forEach((star) => {
        ctx.fillStyle = `rgba(255, 255, 255, ${star.brightness})`;
        ctx.fillRect(star.x, star.y, star.size, star.size);
      });

      // Draw Sector Radar Grid Lines
      ctx.strokeStyle = 'rgba(99, 102, 241, 0.04)';
      ctx.lineWidth = 1;
      for (let y = 0; y < canvas.height; y += 40) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
      }

      // Draw Power-ups
      st.powerups.forEach((p) => {
        ctx.save();
        ctx.shadowBlur = 8;
        if (p.type === 'triple') {
          ctx.fillStyle = '#c084fc';
          ctx.shadowColor = '#c084fc';
        } else if (p.type === 'shield') {
          ctx.fillStyle = '#38bdf8';
          ctx.shadowColor = '#38bdf8';
        } else if (p.type === 'bomb') {
          ctx.fillStyle = '#f59e0b';
          ctx.shadowColor = '#f59e0b';
        } else {
          ctx.fillStyle = '#10b981';
          ctx.shadowColor = '#10b981';
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, 8, 0, Math.PI * 2);
        ctx.fill();

        // Icon letter inside
        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 9px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(p.type[0].toUpperCase(), p.x, p.y);
        ctx.restore();
      });

      // Draw Bullets
      st.bullets.forEach((b) => {
        ctx.save();
        ctx.fillStyle = b.color;
        ctx.shadowColor = b.color;
        ctx.shadowBlur = 6;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.isEnemy ? 3.5 : 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // Draw Enemies
      st.enemies.forEach((enemy) => {
        ctx.save();
        ctx.fillStyle = enemy.color;
        ctx.shadowColor = enemy.color;
        ctx.shadowBlur = 6;

        const cx = enemy.x + enemy.width / 2;
        const cy = enemy.y + enemy.height / 2;

        if (enemy.type === 'cruiser') {
          // Heavy Cruiser shape
          ctx.beginPath();
          ctx.moveTo(cx, enemy.y + enemy.height);
          ctx.lineTo(enemy.x, enemy.y + 6);
          ctx.lineTo(enemy.x + 8, enemy.y);
          ctx.lineTo(enemy.x + enemy.width - 8, enemy.y);
          ctx.lineTo(enemy.x + enemy.width, enemy.y + 6);
          ctx.closePath();
          ctx.fill();

          // HP Bar for Cruiser
          if (enemy.hp < enemy.maxHp) {
            ctx.fillStyle = '#334155';
            ctx.fillRect(enemy.x, enemy.y - 6, enemy.width, 3);
            ctx.fillStyle = '#22c55e';
            ctx.fillRect(enemy.x, enemy.y - 6, (enemy.hp / enemy.maxHp) * enemy.width, 3);
          }
        } else if (enemy.type === 'drone') {
          // Diamond Drone
          ctx.beginPath();
          ctx.moveTo(cx, enemy.y + enemy.height);
          ctx.lineTo(enemy.x + enemy.width, cy);
          ctx.lineTo(cx, enemy.y);
          ctx.lineTo(enemy.x, cy);
          ctx.closePath();
          ctx.fill();
        } else {
          // Scout Fighter
          ctx.beginPath();
          ctx.moveTo(cx, enemy.y + enemy.height);
          ctx.lineTo(enemy.x, enemy.y);
          ctx.lineTo(cx, enemy.y + 6);
          ctx.lineTo(enemy.x + enemy.width, enemy.y);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      });

      // Draw Particles
      st.particles.forEach((p) => {
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x, p.y, p.size, p.size);
        ctx.restore();
      });

      // Draw Player Starship
      ctx.save();
      const px = st.playerX;
      const py = st.playerY;
      const pw = st.playerWidth;
      const ph = st.playerHeight;
      const pcx = px + pw / 2;

      // Shield Aura
      if (st.shield) {
        ctx.strokeStyle = '#38bdf8';
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 12;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(pcx, py + ph / 2, pw * 0.85, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Ship Hull (Sleek Fighter geometry)
      ctx.fillStyle = '#e2e8f0';
      ctx.shadowColor = '#60a5fa';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.moveTo(pcx, py); // Nose
      ctx.lineTo(px, py + ph - 6); // Left wingtip
      ctx.lineTo(px + 8, py + ph); // Left engine
      ctx.lineTo(pcx, py + ph - 8); // Center exhaust
      ctx.lineTo(px + pw - 8, py + ph); // Right engine
      ctx.lineTo(px + pw, py + ph - 6); // Right wingtip
      ctx.closePath();
      ctx.fill();

      // Wing Highlights
      ctx.fillStyle = '#6366f1';
      ctx.beginPath();
      ctx.moveTo(pcx, py + 10);
      ctx.lineTo(px + 4, py + ph - 8);
      ctx.lineTo(px + 10, py + ph - 8);
      ctx.lineTo(pcx, py + 16);
      ctx.lineTo(px + pw - 10, py + ph - 8);
      ctx.lineTo(px + pw - 4, py + ph - 8);
      ctx.closePath();
      ctx.fill();

      // Cockpit Canopy (Glowing Cyan)
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.ellipse(pcx, py + 14, 3.5, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      animId = requestAnimationFrame(gameLoop);
    };

    const handlePlayerHit = () => {
      const st = stateRef.current;
      if (st.shield) {
        st.shield = false;
        setShieldActive(false);
        sound.playBrick();
        return;
      }

      st.lives -= 1;
      setLives(st.lives);
      sound.playLoseLife();

      // Screen flash particles
      for (let p = 0; p < 16; p++) {
        st.particles.push({
          x: st.playerX + st.playerWidth / 2,
          y: st.playerY + st.playerHeight / 2,
          vx: (Math.random() - 0.5) * 8,
          vy: (Math.random() - 0.5) * 8,
          color: '#f43f5e',
          alpha: 1,
          size: 3,
        });
      }

      if (st.lives <= 0) {
        st.isGameOver = true;
        st.isPlaying = false;
        setIsPlaying(false);
        setIsGameOver(true);
        sound.playGameOver();

        const { isNewHighScore, stats } = recordGameSession('spaceshooter', st.score, st.score > 1000);
        setHighScore(stats.highScore);
        if (isNewHighScore) {
          setIsNewHigh(true);
          confetti({ particleCount: 70, spread: 60, origin: { y: 0.6 } });
        }
      }
    };

    animId = requestAnimationFrame(gameLoop);
    return () => cancelAnimationFrame(animId);
  }, [isPlaying]);

  return (
    <div className="flex flex-col items-center max-w-xl mx-auto w-full">
      {/* Sector & Radar Status Bar */}
      <div className="w-full bg-slate-900 border border-slate-800 rounded-xl px-5 py-3 mb-4 shadow-sm flex items-center justify-between">
        <div className="flex items-center gap-5">
          <div>
            <div className="text-[10px] text-slate-400 font-semibold tracking-wider">SECTOR {sector}</div>
            <div className="text-xl font-extrabold font-mono tabular-nums text-white">{score}</div>
          </div>

          {/* Mini Search Radar Scanner */}
          <div className="relative w-11 h-11 rounded-full bg-slate-950 border border-indigo-500/40 flex items-center justify-center overflow-hidden shadow-inner">
            <Radio className="w-4 h-4 text-indigo-400 animate-pulse" />
            <div
              className="absolute inset-0 bg-gradient-to-r from-transparent via-indigo-500/20 to-transparent pointer-events-none"
              style={{
                transform: `rotate(${radarScannerAngle}rad)`,
                transformOrigin: 'center center',
              }}
            />
          </div>

          <div className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-400" />
            <div>
              <div className="text-[10px] text-slate-400 font-medium">BEST</div>
              <div className="text-xl font-bold font-mono tabular-nums text-amber-400">{highScore}</div>
            </div>
          </div>
        </div>

        {/* Lives & EMP Bombs */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1">
            {Array.from({ length: 3 }).map((_, i) => (
              <Heart
                key={i}
                className={`w-4 h-4 ${
                  i < lives ? 'text-rose-500 fill-rose-500' : 'text-slate-800 fill-slate-800'
                }`}
              />
            ))}
          </div>

          {/* Bomb trigger button */}
          <button
            onClick={triggerBomb}
            disabled={bombs <= 0 || !isPlaying}
            title="Deploy EMP Bomb (B)"
            className={`flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-semibold transition-all ${
              bombs > 0
                ? 'bg-amber-500/20 border-amber-500/50 text-amber-300 hover:bg-amber-500/30 active:scale-95'
                : 'bg-slate-950 border-slate-800 text-slate-600 cursor-not-allowed'
            }`}
          >
            <Bomb className="w-3.5 h-3.5" />
            <span className="font-mono">{bombs}</span>
          </button>

          <button
            onClick={resetGame}
            aria-label="Restart"
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Canvas */}
      <div className="relative rounded-2xl overflow-hidden border border-slate-800 shadow-2xl bg-slate-950">
        <canvas
          ref={canvasRef}
          width={400}
          height={480}
          onMouseDown={(e) => handlePointerDown(e.clientX, e.clientY)}
          onMouseMove={(e) => handlePointerMove(e.clientX, e.clientY)}
          onMouseUp={handlePointerUp}
          onTouchStart={(e) => handlePointerDown(e.touches[0].clientX, e.touches[0].clientY)}
          onTouchMove={(e) => handlePointerMove(e.touches[0].clientX, e.touches[0].clientY)}
          onTouchEnd={handlePointerUp}
          className="block w-full max-w-[400px] h-auto aspect-[5/6] cursor-crosshair select-none touch-none"
        />

        {/* Start Overlay */}
        {!isPlaying && !isGameOver && score === 0 && (
          <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center">
            <div className="w-14 h-14 rounded-2xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400 mb-3 shadow-lg">
              <Crosshair className="w-7 h-7" />
            </div>
            <h3 className="text-2xl font-extrabold text-white mb-2">Space Search Shooter</h3>
            <p className="text-xs text-slate-400 max-w-xs mb-5 leading-relaxed">
              Scan cosmic sectors, intercept alien battle squadrons, dodge laser fire, and collect plasma power-ups.
            </p>
            <button
              onClick={() => {
                setIsPlaying(true);
                sound.playClick();
              }}
              className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-semibold text-sm transition-all shadow-lg shadow-indigo-900/40"
            >
              Launch Mission (Space / Tap)
            </button>
          </div>
        )}

        {/* Game Over */}
        {isGameOver && (
          <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center animate-fade-in">
            <div className="text-rose-500 text-xs font-semibold tracking-wider uppercase mb-1">Hull Breached</div>
            <h3 className="text-2xl font-bold text-white mb-2">Starship Destroyed</h3>
            <div className="text-sm font-mono tabular-nums text-slate-300 mb-4">
              Sector {sector} · Final Score: {score}
            </div>
            {isNewHigh && (
              <div className="text-xs text-amber-400 font-semibold mb-4 flex items-center justify-center gap-1">
                <Trophy className="w-3.5 h-3.5" /> NEW HIGH SCORE!
              </div>
            )}
            <button
              onClick={resetGame}
              className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-semibold text-sm transition-all shadow-lg shadow-indigo-900/40"
            >
              Replay Mission
            </button>
          </div>
        )}
      </div>

      {/* Mobile Bomb & Flight Help */}
      <div className="mt-4 flex items-center gap-3 md:hidden">
        <button
          onClick={triggerBomb}
          disabled={bombs <= 0}
          className="px-5 py-2.5 rounded-xl bg-amber-600 text-white font-semibold text-xs flex items-center gap-1.5 shadow-md"
        >
          <Bomb className="w-4 h-4" /> Detonate EMP ({bombs})
        </button>
      </div>

      {/* Control hints */}
      <div className="hidden md:flex items-center gap-3 text-xs text-slate-500 mt-4">
        <span><kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-mono text-[10px]">WASD / ↑↓←→</kbd> Fly</span>
        <span>·</span>
        <span><kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-mono text-[10px]">Space</kbd> Blasters</span>
        <span>·</span>
        <span><kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-mono text-[10px]">B</kbd> EMP Bomb</span>
      </div>
    </div>
  );
}
