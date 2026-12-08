import React, { useState, useEffect, useRef } from 'react';
import {
  GraduationCap,
  BookOpen,
  Brain,
  Atom,
  Activity,
  Volume2,
  VolumeX,
  Trophy,
  ArrowLeft,
  Search,
  Sparkles,
  Shuffle,
  Grid,
  Apple,
  Bomb,
  Zap,
  Hash,
  ChevronRight,
  Maximize2,
  Minimize2,
  Info,
  Clock,
  Compass,
  Rocket,
  Lock,
  Unlock,
  KeyRound,
  CheckCircle2,
  EyeOff,
  Eye,
  ShieldCheck,
  RotateCcw,
  Gamepad2,
  FileText,
  Settings,
  Star,
  Heart,
  Flame,
  ArrowUpDown,
  Filter,
  Globe,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { GAMES, GameDefinition } from './data/games';
import { sound } from './utils/audio';
import { getStoredStats, GameStats } from './utils/storage';

// Educational Disguise Modules
import MathDrillModule from './components/edu/MathDrillModule';
import PeriodicTableModule from './components/edu/PeriodicTableModule';
import PhysicsSimulatorModule from './components/edu/PhysicsSimulatorModule';
import VocabFlashcardsModule from './components/edu/VocabFlashcardsModule';
import GeographyQuizModule from './components/edu/GeographyQuizModule';
import StudentAssignmentWorkspace from './components/edu/StudentAssignmentWorkspace';
import HomeworkSettingsModal from './components/HomeworkSettingsModal';

// Native Interactive Games
import SnakeGame from './components/games/SnakeGame';
import Game2048 from './components/games/Game2048';
import MinesweeperGame from './components/games/MinesweeperGame';
import BreakoutGame from './components/games/BreakoutGame';
import TicTacToeGame from './components/games/TicTacToeGame';
import MemoryGame from './components/games/MemoryGame';
import SpaceShooterGame from './components/games/SpaceShooterGame';
import AsteroidHunterGame from './components/games/AsteroidHunterGame';
import RunGalaxyGame from './components/games/RunGalaxyGame';
import FlappyBirdGame from './components/games/FlappyBirdGame';
import DinoRunnerGame from './components/games/DinoRunnerGame';
import CookieClickerGame from './components/games/CookieClickerGame';
import DoodleJumpGame from './components/games/DoodleJumpGame';
import HelicopterGame from './components/games/HelicopterGame';
import TetrisGame from './components/games/TetrisGame';
import PongGame from './components/games/PongGame';
import ConnectFourGame from './components/games/ConnectFourGame';
import TypingRacerGame from './components/games/TypingRacerGame';
import WhackAMoleGame from './components/games/WhackAMoleGame';
import RetroPlayer from './components/games/RetroPlayer';
import StatsModal from './components/StatsModal';

// Educational Curriculum Cards
const EDU_MODULES = [
  {
    id: 'assignment',
    title: 'Unit 4 Graded Assignment: Industrialization FRQ',
    subject: 'Social Sciences',
    grade: 'Due Today 11:59 PM',
    shortDesc: 'Official student assignment document with primary source analysis, multi-paragraph essay word processor, and calorimetry data tables.',
    icon: FileText,
    colorHex: '#3b82f6',
    time: 'Assigned Work',
    isPrimaryHomework: true,
  },
  {
    id: 'math',
    title: 'Mental Arithmetic Speed Matrix',
    subject: 'Mathematics',
    grade: 'Level 4 Quantitative',
    shortDesc: 'Timed mental arithmetic drills featuring randomized dynamic operations, accuracy evaluation, and streak tracking.',
    icon: Brain,
    colorHex: '#3b82f6',
    time: '3-5 min',
  },
  {
    id: 'periodic',
    title: 'Periodic Table & Element Inspector',
    subject: 'Physical Chemistry',
    grade: 'IUPAC Standard',
    shortDesc: 'Interactive chemical element explorer detailing atomic weights, valence electron configurations, and real-world industrial uses.',
    icon: Atom,
    colorHex: '#10b981',
    time: 'Ref Guide',
  },
  {
    id: 'physics',
    title: 'Classical Mechanics: 2D Trajectory Sandbox',
    subject: 'Physics',
    grade: 'Newtonian Kinematics',
    shortDesc: 'Vector projectile simulator with adjustable launch angles, velocities, and multi-planetary gravitational fields (Earth, Moon, Mars).',
    icon: Activity,
    colorHex: '#06b6d4',
    time: 'Interactive Lab',
  },
  {
    id: 'vocab',
    title: 'Etymology & Collegiate Lexicon Flashcards',
    subject: 'Language Arts',
    grade: 'SAT / GRE Preparation',
    shortDesc: 'Interactive 3D vocabulary flashcards with Greek/Latin root etymology, phonetic guides, definitions, and contextual usage.',
    icon: BookOpen,
    colorHex: '#a855f7',
    time: '5 min Drill',
  },
  {
    id: 'geography',
    title: 'World Cartography & Geographic Assessment',
    subject: 'Global Studies',
    grade: 'Physical & Political',
    shortDesc: 'Interactive geographical assessment covering global continents, physical landforms, oceanic bodies, and world capital territories.',
    icon: Globe,
    colorHex: '#10b981',
    time: '4-8 min Drill',
  },
  {
    id: 'code331_teaser',
    title: 'Applied Computer Science & Discrete Logic',
    subject: 'Computing Elective',
    grade: 'Course Ref #331',
    shortDesc: 'Discrete state automata, Boolean logic networks, algorithmic complexity, and interactive execution sandboxes (Course Code #331).',
    icon: KeyRound,
    colorHex: '#64748b',
    time: 'Course #331',
    isTeaser: true,
  },
];

export default function App() {
  // State for Code 331 Unlock
  const [isArcadeUnlocked, setIsArcadeUnlocked] = useState<boolean>(() => {
    try {
      return localStorage.getItem('scholarhub_unlocked_331') === 'true';
    } catch {
      return false;
    }
  });

  // Current view: 'education' (the disguise) or 'arcade' (the actual fun games!)
  const [currentMode, setCurrentMode] = useState<'education' | 'arcade'>(() => {
    try {
      return localStorage.getItem('scholarhub_unlocked_331') === 'true' ? 'arcade' : 'education';
    } catch {
      return 'education';
    }
  });

  const [activeEduModuleId, setActiveEduModuleId] = useState<string | null>(null);
  const [activeGameId, setActiveGameId] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isMuted, setIsMuted] = useState<boolean>(sound.isMuted());
  const [showStatsModal, setShowStatsModal] = useState<boolean>(false);
  const [showHomeworkSettings, setShowHomeworkSettings] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<'play' | 'rules'>('play');
  const [stats, setStats] = useState<Record<string, GameStats>>({});
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [justUnlocked, setJustUnlocked] = useState<boolean>(false);

  // Favorites system for 100+ games
  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('scholarhub_favorite_games');
      return saved ? JSON.parse(saved) : ['run_galaxy', 'slope', 'cookie_clicker', 'flappy_bird', 'papas_freezeria'];
    } catch {
      return ['run_galaxy', 'slope', 'cookie_clicker', 'flappy_bird', 'papas_freezeria'];
    }
  });

  const [sortBy, setSortBy] = useState<'featured' | 'az' | 'era' | 'difficulty'>('featured');

  const toggleFavorite = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setFavorites((prev) => {
      const exists = prev.includes(id);
      const updated = exists ? prev.filter((f) => f !== id) : [...prev, id];
      try {
        localStorage.setItem('scholarhub_favorite_games', JSON.stringify(updated));
      } catch {}
      sound.playClick();
      return updated;
    });
  };

  useEffect(() => {
    setStats(getStoredStats());
  }, [activeGameId]);

  // Global Panic Button shortcut: Pressing 'Escape' or Backtick when in Arcade immediately switches to Education mode and opens the homework assignment!
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.key === 'Escape' || e.key === '`') && currentMode === 'arcade') {
        setCurrentMode('education');
        setActiveEduModuleId('assignment');
        setActiveGameId(null);
        sound.playClick();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentMode]);

  const toggleSound = () => {
    const nextMuted = sound.toggleMute();
    setIsMuted(nextMuted);
    if (!nextMuted) {
      sound.playClick();
    }
  };

  // Search input handler with Code 331 detection
  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    const cleaned = value.trim().toLowerCase();

    // Check for the 331 secret code
    if (cleaned === '331' || cleaned === 'code 331' || cleaned === '#331' || cleaned === '331!') {
      if (!isArcadeUnlocked) {
        setIsArcadeUnlocked(true);
        try {
          localStorage.setItem('scholarhub_unlocked_331', 'true');
        } catch {}
      }
      setCurrentMode('arcade');
      setJustUnlocked(true);
      setActiveEduModuleId(null);
      setSearchQuery('');
      sound.playSecretUnlock();
      confetti({
        particleCount: 140,
        spread: 85,
        origin: { y: 0.6 },
        colors: ['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#06b6d4'],
      });
    }
  };

  const handleSelectGame = (gameId: string) => {
    setActiveGameId(gameId);
    setActiveTab('play');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    sound.playClick();
  };

  const handleSelectEduModule = (modId: string) => {
    if (modId === 'code331_teaser') {
      handleSearchChange('331');
      return;
    }
    setActiveEduModuleId(modId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    sound.playClick();
  };

  const handleRandomGame = () => {
    const pool = GAMES.filter((g) => g.id !== activeGameId);
    const random = pool[Math.floor(Math.random() * pool.length)];
    if (random) {
      handleSelectGame(random.id);
    }
  };

  const relock331 = () => {
    setIsArcadeUnlocked(false);
    setCurrentMode('education');
    setActiveGameId(null);
    setJustUnlocked(false);
    setSearchQuery('');
    try {
      localStorage.removeItem('scholarhub_unlocked_331');
    } catch {}
    sound.playClick();
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  // Filter and sort 100+ arcade games
  const filteredGames = GAMES.filter((game) => {
    const matchesCat =
      selectedCategory === 'All'
        ? true
        : selectedCategory === 'Favorites'
        ? favorites.includes(game.id)
        : selectedCategory === 'Coolmath'
        ? game.category === 'Coolmath' || game.id === 'run_galaxy'
        : selectedCategory === 'Flash Legends'
        ? game.category === 'Flash Legends'
        : selectedCategory === 'Arcade'
        ? game.category === 'Arcade'
        : selectedCategory === 'Puzzle & Board'
        ? game.category === 'Puzzle' || game.category === 'Board'
        : selectedCategory === 'Sports'
        ? game.category === 'Sports'
        : selectedCategory === 'Idle'
        ? game.category === 'Idle'
        : selectedCategory === 'Web IO'
        ? game.category === 'Web IO'
        : game.category === selectedCategory;

    const query = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !query ||
      game.title.toLowerCase().includes(query) ||
      game.shortDesc.toLowerCase().includes(query) ||
      game.era.toLowerCase().includes(query) ||
      (game.developer && game.developer.toLowerCase().includes(query)) ||
      (game.tags && game.tags.some((t) => t.toLowerCase().includes(query)));

    return matchesCat && matchesSearch;
  }).sort((a, b) => {
    if (sortBy === 'az') {
      return a.title.localeCompare(b.title);
    }
    if (sortBy === 'era') {
      return a.era.localeCompare(b.era);
    }
    if (sortBy === 'difficulty') {
      const rank = { Easy: 1, Medium: 2, Challenging: 3 };
      return (rank[a.difficulty] || 2) - (rank[b.difficulty] || 2);
    }
    // Default 'featured': favorites first, then native games, then remaining
    const isFavA = favorites.includes(a.id) ? 1 : 0;
    const isFavB = favorites.includes(b.id) ? 1 : 0;
    if (isFavA !== isFavB) return isFavB - isFavA;

    const isNativeA = a.isNative ? 1 : 0;
    const isNativeB = b.isNative ? 1 : 0;
    return isNativeB - isNativeA;
  });

  const getGameIcon = (iconName: string, className = 'w-6 h-6') => {
    switch (iconName) {
      case 'Apple':
        return <Apple className={className} />;
      case 'Grid':
        return <Grid className={className} />;
      case 'Bomb':
        return <Bomb className={className} />;
      case 'Zap':
        return <Zap className={className} />;
      case 'Hash':
        return <Hash className={className} />;
      case 'Sparkles':
        return <Sparkles className={className} />;
      case 'Rocket':
        return <Rocket className={className} />;
      case 'Compass':
        return <Compass className={className} />;
      case 'Activity':
        return <Activity className={className} />;
      case 'Shield':
      case 'ShieldCheck':
        return <ShieldCheck className={className} />;
      case 'Brain':
        return <Brain className={className} />;
      case 'Clock':
        return <Clock className={className} />;
      case 'Trophy':
        return <Trophy className={className} />;
      default:
        return <Gamepad2 className={className} />;
    }
  };

  const renderActiveGame = () => {
    switch (activeGameId) {
      case 'run_galaxy':
        return <RunGalaxyGame />;
      case 'flappy_bird':
        return <FlappyBirdGame />;
      case 'dino_runner':
        return <DinoRunnerGame />;
      case 'cookie_clicker':
        return <CookieClickerGame />;
      case 'doodle_jump':
        return <DoodleJumpGame />;
      case 'helicopter_game':
        return <HelicopterGame />;
      case 'tetris_block_fall':
        return <TetrisGame />;
      case 'pong_classic':
        return <PongGame />;
      case 'connect_four':
        return <ConnectFourGame />;
      case 'typing_racer':
        return <TypingRacerGame />;
      case 'whack_a_mole':
        return <WhackAMoleGame />;
      case 'snake':
        return <SnakeGame />;
      case '2048':
        return <Game2048 />;
      case 'minesweeper':
        return <MinesweeperGame />;
      case 'breakout':
        return <BreakoutGame />;
      case 'tictactoe':
        return <TicTacToeGame />;
      case 'memory':
        return <MemoryGame />;
      case 'spaceshooter':
        return <SpaceShooterGame />;
      case 'asteroidhunter':
        return <AsteroidHunterGame />;
      default: {
        const game = GAMES.find((g) => g.id === activeGameId);
        if (game) {
          return <RetroPlayer game={game} />;
        }
        return null;
      }
    }
  };

  const renderActiveEduModule = () => {
    switch (activeEduModuleId) {
      case 'assignment':
        return (
          <StudentAssignmentWorkspace
            onResumeArcade={() => {
              setCurrentMode('arcade');
              sound.playClick();
            }}
            onOpenSettings={() => setShowHomeworkSettings(true)}
          />
        );
      case 'math':
        return <MathDrillModule />;
      case 'periodic':
        return <PeriodicTableModule />;
      case 'physics':
        return <PhysicsSimulatorModule />;
      case 'vocab':
        return <VocabFlashcardsModule />;
      case 'geography':
        return <GeographyQuizModule />;
      default:
        return null;
    }
  };

  const activeGame = GAMES.find((g) => g.id === activeGameId);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-blue-600 selection:text-white">
      {/* ================= TOP BAR (ADAPTS ACCORDING TO CURRENT MODE) ================= */}
      <header className="sticky top-0 z-40 bg-slate-950/90 backdrop-blur-md border-b border-slate-800">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6 sm:gap-8">
          {/* Zone 1: Brand Wordmark */}
          <button
            onClick={() => {
              setActiveGameId(null);
              setActiveEduModuleId(null);
              sound.playClick();
            }}
            className="flex items-center gap-2.5 text-left group whitespace-nowrap shrink-0"
          >
            {currentMode === 'education' ? (
              <>
                <div className="w-9 h-9 rounded-xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400 group-hover:bg-blue-600 group-hover:text-white transition-all shadow-sm">
                  <GraduationCap className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-lg font-bold tracking-tight text-white group-hover:text-blue-300 transition-colors">
                    ScholarHub
                  </span>
                  <span className="hidden sm:inline-block ml-2 text-[10px] text-slate-400 font-mono">
                    Academic Suite
                  </span>
                </div>
              </>
            ) : (
              <>
                <div className="w-9 h-9 rounded-xl bg-violet-600/20 border border-violet-500/30 flex items-center justify-center text-violet-400 group-hover:bg-violet-600 group-hover:text-white transition-all shadow-sm">
                  <Gamepad2 className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-lg font-bold tracking-tight text-white group-hover:text-violet-300 transition-colors">
                    ScholarHub
                  </span>
                  <span className="ml-2 text-[10px] text-violet-400 font-mono font-bold bg-violet-500/10 px-1.5 py-0.5 rounded border border-violet-500/30">
                    Arcade 331
                  </span>
                </div>
              </>
            )}
          </button>

          {/* Zone 2: Navigation Links */}
          <nav className="hidden md:flex items-center gap-5 text-sm font-medium text-slate-400">
            {currentMode === 'education' ? (
              /* Education Nav */
              <>
                <button
                  onClick={() => {
                    setActiveEduModuleId(null);
                    sound.playClick();
                  }}
                  className={`hover:text-white transition-colors whitespace-nowrap shrink-0 ${
                    activeEduModuleId === null ? 'text-blue-400 font-semibold' : ''
                  }`}
                >
                  Curriculum
                </button>
                <button
                  onClick={() => handleSelectEduModule('assignment')}
                  className={`hover:text-white transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                    activeEduModuleId === 'assignment' ? 'text-blue-400 font-semibold' : 'text-slate-300'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5 text-blue-400" />
                  <span>Homework Assignment</span>
                </button>
                <button
                  onClick={() => handleSelectEduModule('math')}
                  className={`hover:text-white transition-colors whitespace-nowrap shrink-0 ${
                    activeEduModuleId === 'math' ? 'text-blue-400 font-semibold' : ''
                  }`}
                >
                  Mental Math
                </button>
                <button
                  onClick={() => handleSelectEduModule('periodic')}
                  className={`hover:text-white transition-colors whitespace-nowrap shrink-0 ${
                    activeEduModuleId === 'periodic' ? 'text-blue-400 font-semibold' : ''
                  }`}
                >
                  Periodic Table
                </button>
                <button
                  onClick={() => handleSelectEduModule('physics')}
                  className={`hover:text-white transition-colors whitespace-nowrap shrink-0 ${
                    activeEduModuleId === 'physics' ? 'text-blue-400 font-semibold' : ''
                  }`}
                >
                  Physics Lab
                </button>
                <button
                  onClick={() => handleSelectEduModule('vocab')}
                  className={`hover:text-white transition-colors whitespace-nowrap shrink-0 ${
                    activeEduModuleId === 'vocab' ? 'text-blue-400 font-semibold' : ''
                  }`}
                >
                  Vocab
                </button>
                <button
                  onClick={() => handleSelectEduModule('geography')}
                  className={`hover:text-white transition-colors whitespace-nowrap shrink-0 ${
                    activeEduModuleId === 'geography' ? 'text-blue-400 font-semibold' : ''
                  }`}
                >
                  Geography
                </button>
              </>
            ) : (
              /* Unlocked Arcade Nav */
              <>
                <button
                  onClick={() => {
                    setActiveGameId(null);
                    setSelectedCategory('All');
                    sound.playClick();
                  }}
                  className={`hover:text-white transition-colors whitespace-nowrap shrink-0 ${
                    activeGameId === null && selectedCategory === 'All' ? 'text-violet-400 font-semibold' : ''
                  }`}
                >
                  All ({GAMES.length})
                </button>
                <button
                  onClick={() => {
                    setActiveGameId(null);
                    setSelectedCategory('Favorites');
                    sound.playClick();
                  }}
                  className={`hover:text-white transition-colors whitespace-nowrap shrink-0 flex items-center gap-1 ${
                    activeGameId === null && selectedCategory === 'Favorites' ? 'text-amber-400 font-semibold' : 'text-amber-400/80'
                  }`}
                >
                  <Star className="w-3.5 h-3.5 fill-amber-400" />
                  <span>Starred</span>
                </button>
                <button
                  onClick={() => {
                    setActiveGameId(null);
                    setSelectedCategory('Coolmath');
                    sound.playClick();
                  }}
                  className={`hover:text-white transition-colors whitespace-nowrap shrink-0 flex items-center gap-1 ${
                    activeGameId === null && selectedCategory === 'Coolmath' ? 'text-sky-400 font-semibold' : 'text-sky-400/90'
                  }`}
                >
                  <Zap className="w-3.5 h-3.5" />
                  <span>Coolmath</span>
                </button>
                <button
                  onClick={() => {
                    setActiveGameId(null);
                    setSelectedCategory('Flash Legends');
                    sound.playClick();
                  }}
                  className={`hover:text-white transition-colors whitespace-nowrap shrink-0 flex items-center gap-1 ${
                    activeGameId === null && selectedCategory === 'Flash Legends' ? 'text-orange-400 font-semibold' : 'text-orange-400/90'
                  }`}
                >
                  <Flame className="w-3.5 h-3.5" />
                  <span>Flash Legends</span>
                </button>
                <button
                  onClick={() => {
                    setActiveGameId(null);
                    setSelectedCategory('Arcade');
                    sound.playClick();
                  }}
                  className={`hover:text-white transition-colors whitespace-nowrap shrink-0 ${
                    activeGameId === null && selectedCategory === 'Arcade' ? 'text-violet-400 font-semibold' : ''
                  }`}
                >
                  Arcade
                </button>
                <button
                  onClick={() => {
                    setActiveGameId(null);
                    setSelectedCategory('Puzzle');
                    sound.playClick();
                  }}
                  className={`hover:text-white transition-colors whitespace-nowrap shrink-0 ${
                    activeGameId === null && selectedCategory === 'Puzzle' ? 'text-violet-400 font-semibold' : ''
                  }`}
                >
                  Puzzles
                </button>
                <button
                  onClick={() => {
                    setActiveGameId(null);
                    setSelectedCategory('Space Shooters');
                    sound.playClick();
                  }}
                  className={`hover:text-white transition-colors whitespace-nowrap shrink-0 flex items-center gap-1 ${
                    activeGameId === null && selectedCategory === 'Space Shooters'
                      ? 'text-violet-400 font-semibold'
                      : 'text-violet-400/80'
                  }`}
                >
                  <Rocket className="w-3.5 h-3.5" />
                  <span>Space Shooters</span>
                </button>
                <button
                  onClick={() => {
                    setShowStatsModal(true);
                    sound.playClick();
                  }}
                  className="hover:text-white transition-colors whitespace-nowrap shrink-0 flex items-center gap-1 text-amber-400"
                >
                  <Trophy className="w-3.5 h-3.5" />
                  <span>Records</span>
                </button>
              </>
            )}
          </nav>

          {/* Zone 3: Mode Switcher, Stealth Button & Audio Controls */}
          <div className="flex items-center gap-2.5 shrink-0">
            {/* Audio Toggle */}
            <button
              onClick={toggleSound}
              aria-label={isMuted ? 'Unmute Audio' : 'Mute Audio'}
              title={isMuted ? 'Unmute' : 'Mute'}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-900 border border-transparent hover:border-slate-800 transition-colors"
            >
              {isMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4" />}
            </button>

            {/* Disguise Setup Button */}
            <button
              onClick={() => {
                setShowHomeworkSettings(true);
                sound.playClick();
              }}
              title="Disguise Settings: Set up your real homework questions or Google Classroom link"
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-slate-300 hover:text-white bg-slate-900 hover:bg-slate-850 border border-slate-800 transition-colors text-xs font-medium"
            >
              <Settings className="w-3.5 h-3.5 text-blue-400" />
              <span className="hidden sm:inline">Disguise Setup</span>
            </button>

            {/* Stealth / Panic Switcher */}
            {currentMode === 'arcade' ? (
              <button
                onClick={() => {
                  setCurrentMode('education');
                  setActiveEduModuleId('assignment');
                  setActiveGameId(null);
                  sound.playClick();
                }}
                title="Panic Button: Instantly display your homework assignment (shortcut: Esc key)"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-600/20 hover:bg-rose-600 border border-rose-500/40 text-xs font-semibold text-rose-300 hover:text-white transition-all shadow-sm"
              >
                <FileText className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Panic: Homework</span>
                <kbd className="hidden lg:inline px-1 py-0.2 text-[10px] bg-slate-900/80 rounded font-mono text-rose-200">
                  Esc
                </kbd>
              </button>
            ) : isArcadeUnlocked ? (
              <button
                onClick={() => {
                  setCurrentMode('arcade');
                  setActiveEduModuleId(null);
                  sound.playClick();
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold shadow-sm shadow-violet-950 transition-colors"
              >
                <Gamepad2 className="w-3.5 h-3.5" />
                <span>Return to Arcade (331)</span>
              </button>
            ) : null}

            {/* If in Arcade Mode, quick play random game button */}
            {currentMode === 'arcade' && (
              <button
                onClick={handleRandomGame}
                className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-violet-600 hover:bg-violet-500 rounded-xl transition-all shadow-sm shadow-violet-950 whitespace-nowrap shrink-0"
              >
                <Shuffle className="w-3.5 h-3.5" />
                <span>Quick Play</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* ================= MAIN CONTENT ================= */}
      <main className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 py-8">
        {/* =========================================================================
            MODE 1: THE DISGUISE (EDUCATIONAL SITE - Active before typing 331 or on Esc)
            ========================================================================= */}
        {currentMode === 'education' && (
          <div className="flex flex-col gap-8 animate-fade-in">
            {/* If an educational module is active, render its interactive stage */}
            {activeEduModuleId ? (
              <div className="flex flex-col gap-6 animate-fade-in">
                <div className="flex items-center justify-between pb-4 border-b border-slate-800">
                  <button
                    onClick={() => {
                      setActiveEduModuleId(null);
                      sound.playClick();
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-850 text-slate-300 hover:text-white border border-slate-800 text-xs font-medium transition-colors"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" /> Back to Curriculum Catalog
                  </button>
                  <div className="text-xs text-slate-400 font-mono">Verified Academic Material</div>
                </div>

                <div className="w-full flex justify-center py-2">{renderActiveEduModule()}</div>
              </div>
            ) : (
              /* Main Educational Catalog Landing Page */
              <>
                {/* Academic Hero Banner */}
                <div className="relative rounded-3xl bg-radial from-slate-900 via-slate-950 to-slate-950 border border-slate-800 p-8 sm:p-10 overflow-hidden shadow-2xl">
                  <div className="relative z-10 max-w-2xl">
                    <div className="flex items-center gap-2 text-xs font-medium text-blue-400 mb-3">
                      <GraduationCap className="w-4 h-4" />
                      <span>ScholarHub Academic Curriculum & STEM Suite</span>
                    </div>
                    <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white tracking-tight leading-tight mb-4 text-balance">
                      Interactive STEM Curriculum & Collegiate Study Suite
                    </h1>
                    <p className="text-sm sm:text-base text-slate-400 leading-relaxed mb-6 max-w-xl">
                      Access verified secondary and collegiate educational modules. Practice mental
                      arithmetic drills, explore atomic chemistry datasets, test 2D physics projectile
                      trajectories, and expand your collegiate lexicon.
                    </p>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
                      <div className="flex items-center gap-1.5 bg-slate-900/80 border border-slate-800 px-3 py-1.5 rounded-xl">
                        <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
                        <span>Curriculum Verified</span>
                      </div>
                      <div className="flex items-center gap-1.5 bg-slate-900/80 border border-slate-800 px-3 py-1.5 rounded-xl">
                        <Clock className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Self-Paced Practice</span>
                      </div>
                      <div className="flex items-center gap-1.5 bg-slate-900/80 border border-slate-800 px-3 py-1.5 rounded-xl">
                        <Atom className="w-3.5 h-3.5 text-cyan-400" />
                        <span>Real-Time Simulations</span>
                      </div>
                      <button
                        onClick={() => {
                          setShowHomeworkSettings(true);
                          sound.playClick();
                        }}
                        className="flex items-center gap-1.5 bg-blue-600/10 hover:bg-blue-600/20 border border-blue-500/30 px-3 py-1.5 rounded-xl text-blue-300 hover:text-white transition-all cursor-pointer"
                      >
                        <Settings className="w-3.5 h-3.5 text-blue-400" />
                        <span>Customize Real Homework Disguise</span>
                      </button>
                    </div>
                  </div>

                  {/* Decorative faint background icons */}
                  <div className="absolute right-0 top-1/2 -translate-y-1/2 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />
                  <div className="absolute right-10 bottom-4 text-slate-800/20 hidden lg:block pointer-events-none">
                    <GraduationCap className="w-64 h-64" />
                  </div>
                </div>

                {/* Educational Search Bar (Contains the secret trigger for code 331!) */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
                  <div className="text-sm font-bold text-white flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-blue-400" />
                    <span>Interactive Course Modules</span>
                  </div>

                  {/* Search / Access Code Box */}
                  <div className="relative min-w-[280px]">
                    <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Search curriculum modules, topics, or reference ID..."
                      value={searchQuery}
                      onChange={(e) => handleSearchChange(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 focus:border-blue-500 rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none transition-colors"
                    />
                  </div>
                </div>

                {/* Educational Module Cards Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {EDU_MODULES.map((mod) => {
                    const IconComp = mod.icon;
                    return (
                      <div
                        key={mod.id}
                        onClick={() => handleSelectEduModule(mod.id)}
                        className="group flex flex-col justify-between border rounded-2xl p-5 transition-all duration-200 cursor-pointer shadow-sm hover:shadow-xl hover:-translate-y-0.5 bg-slate-900/60 hover:bg-slate-900 border-slate-800 hover:border-slate-700/80"
                      >
                        <div>
                          <div className="flex items-center justify-between mb-4">
                            <div
                              className="w-11 h-11 rounded-xl flex items-center justify-center transition-transform group-hover:scale-105"
                              style={{
                                backgroundColor: `${mod.colorHex}15`,
                                color: mod.colorHex,
                                borderColor: `${mod.colorHex}30`,
                                borderWidth: 1,
                              }}
                            >
                              <IconComp className="w-5 h-5" />
                            </div>

                            <div className="flex items-center gap-1.5 text-xs text-slate-400 font-medium">
                              <span>{mod.subject}</span>
                              <span aria-hidden="true">·</span>
                              <span>{mod.grade}</span>
                            </div>
                          </div>

                          <h3 className="text-base font-bold text-white mb-1.5 group-hover:text-blue-300 transition-colors">
                            {mod.title}
                          </h3>
                          <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed mb-4">
                            {mod.shortDesc}
                          </p>
                        </div>

                        <div className="pt-4 border-t border-slate-800/80 flex items-center justify-between gap-3">
                          <span className="text-xs text-slate-500 font-mono">{mod.time}</span>
                          <span className="flex items-center gap-1 px-3.5 py-1.5 bg-slate-800 group-hover:bg-blue-600 text-slate-200 group-hover:text-white rounded-xl text-xs font-semibold transition-all shadow-xs">
                            <span>{mod.isTeaser ? 'Access Laboratory' : 'Launch Module'}</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Subtle Educational Reference Footer Note */}
                <div className="p-4 rounded-xl bg-slate-900/40 border border-slate-800/70 text-xs text-slate-500 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
                  <div className="flex items-center gap-2">
                    <Info className="w-4 h-4 text-slate-400 shrink-0" />
                    <span>
                      ScholarHub Collegiate Accreditation Archive · Verified Secondary STEM Curriculum
                    </span>
                  </div>
                  <span className="text-slate-500 font-mono text-[11px]">
                    Academic Portal v4.2 · Verified School Workstation
                  </span>
                </div>
              </>
            )}
          </div>
        )}

        {/* =========================================================================
            MODE 2: THE ACTUAL FUN GAMES (UNLOCKED WITH CODE 331!)
            ========================================================================= */}
        {currentMode === 'arcade' && (
          <div className="flex flex-col gap-6 animate-fade-in">
            {/* If a game is currently active, render the game player view */}
            {activeGame ? (
              <div className="flex flex-col gap-6 animate-fade-in">
                {/* Active Game Breadcrumb & Header */}
                <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-800">
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => {
                        setActiveGameId(null);
                        sound.playClick();
                      }}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-850 text-slate-300 hover:text-white border border-slate-800 text-xs font-medium transition-colors"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" /> All Games
                    </button>

                    <div className="h-4 w-px bg-slate-800 hidden sm:block" />

                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-xl font-bold text-white tracking-tight">
                          {activeGame.title}
                        </h2>
                        <span className="text-xs text-slate-500">·</span>
                        <span className="text-xs text-slate-400">{activeGame.category}</span>
                      </div>
                      <div className="text-xs text-slate-500 hidden sm:block">
                        {activeGame.difficulty} difficulty · {activeGame.playTime}
                      </div>
                    </div>
                  </div>

                  {/* Tabs & Fullscreen */}
                  <div className="flex items-center gap-2">
                    <div className="flex items-center p-1 bg-slate-900 border border-slate-800 rounded-xl">
                      <button
                        onClick={() => setActiveTab('play')}
                        className={`px-3 py-1 text-xs font-medium rounded-lg transition-colors ${
                          activeTab === 'play'
                            ? 'bg-slate-800 text-white shadow-xs'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        Play
                      </button>
                      <button
                        onClick={() => setActiveTab('rules')}
                        className={`px-3 py-1 text-xs font-medium rounded-lg transition-colors ${
                          activeTab === 'rules'
                            ? 'bg-slate-800 text-white shadow-xs'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        Controls
                      </button>
                    </div>

                    <button
                      onClick={toggleFullscreen}
                      title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
                      aria-label="Toggle Fullscreen"
                      className="p-2 rounded-xl bg-slate-900 hover:bg-slate-850 text-slate-400 hover:text-white border border-slate-800 transition-colors"
                    >
                      {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Tab: Controls & Info */}
                {activeTab === 'rules' ? (
                  <div className="max-w-xl mx-auto w-full bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl animate-fade-in">
                    <div className="flex items-center gap-2 text-violet-400 mb-3">
                      <Info className="w-5 h-5" />
                      <h3 className="font-bold text-white text-base">How to Play {activeGame.title}</h3>
                    </div>
                    <p className="text-sm text-slate-300 leading-relaxed mb-6">{activeGame.longDesc}</p>

                    <div className="text-xs font-semibold text-slate-400 tracking-wider uppercase mb-3">
                      Controls & Shortcuts
                    </div>
                    <div className="space-y-2 mb-6">
                      {activeGame.controls.map((ctrl, i) => (
                        <div
                          key={i}
                          className="flex items-center justify-between p-2.5 bg-slate-950 rounded-xl border border-slate-800/80 text-xs"
                        >
                          <span className="text-slate-400">{ctrl.action}</span>
                          <kbd className="px-2 py-1 bg-slate-800 text-slate-200 rounded font-mono font-semibold">
                            {ctrl.key}
                          </kbd>
                        </div>
                      ))}
                    </div>

                    <button
                      onClick={() => setActiveTab('play')}
                      className="w-full py-2.5 bg-violet-600 hover:bg-violet-500 text-white rounded-xl text-xs font-semibold transition-colors"
                    >
                      Return to Game
                    </button>
                  </div>
                ) : (
                  /* Tab: Play Game */
                  <div className="w-full flex justify-center py-2">{renderActiveGame()}</div>
                )}

                {/* Quick Switch Strip at Bottom */}
                <div className="mt-8 pt-6 border-t border-slate-800/80">
                  <div className="flex items-center justify-between mb-3">
                    <div className="text-xs font-medium text-slate-400">Play Another Retro Classic</div>
                    <button
                      onClick={() => {
                        setActiveGameId(null);
                        sound.playClick();
                      }}
                      className="text-xs text-violet-400 hover:underline font-mono"
                    >
                      View All {GAMES.length} Games
                    </button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-8 gap-2.5">
                    {GAMES.filter((g) => g.id !== activeGameId).slice(0, 8).map((other) => (
                      <button
                        key={other.id}
                        onClick={() => handleSelectGame(other.id)}
                        className="flex items-center gap-2 p-2 rounded-xl bg-slate-900/60 hover:bg-slate-900 border border-slate-800 hover:border-slate-700 text-left transition-all group"
                      >
                        <div className="w-6 h-6 rounded-lg bg-slate-800 flex items-center justify-center text-slate-300 group-hover:text-violet-400 shrink-0">
                          {getGameIcon(other.icon, 'w-3.5 h-3.5')}
                        </div>
                        <div className="min-w-0 flex-1 truncate">
                          <div className="text-[11px] font-semibold text-white truncate">
                            {other.title}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              /* Unlocked Games Catalog View */
              <>
                {/* 331 Unlock Success Banner */}
                <div className="bg-gradient-to-r from-violet-950/90 via-slate-900 to-slate-900 border border-violet-500/50 rounded-2xl p-5 sm:p-6 shadow-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5 animate-fade-in">
                  <div className="flex items-start sm:items-center gap-3.5">
                    <div className="w-12 h-12 rounded-2xl bg-violet-500/20 border border-violet-500/40 flex items-center justify-center text-violet-300 shrink-0 shadow-lg">
                      <Gamepad2 className="w-7 h-7 animate-pulse" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="text-[10px] font-bold text-violet-400 uppercase tracking-widest font-mono">
                          Access Code 331 Verified
                        </span>
                        <span className="text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-2 py-0.5 rounded font-mono font-bold">
                          {GAMES.length} CLASSIC GAMES ONLINE
                        </span>
                      </div>
                      <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                        The Ultimate Retro Browser & Flash Arcade
                      </h2>
                      <p className="text-xs text-slate-300 max-w-2xl mt-1 leading-relaxed">
                        Every game kids actually played in school computer labs: Coolmath classics,
                        Papa's restaurants, Fireboy & Watergirl, Run 1-3, Slope, Cookie Clicker,
                        Age of War, Happy Wheels, Learn to Fly, Duck Life, Retro Bowl, and 80s/90s arcade legends.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      onClick={handleRandomGame}
                      className="px-3.5 py-2 bg-violet-600 hover:bg-violet-500 text-white rounded-xl text-xs font-semibold shadow-md transition-colors flex items-center gap-1.5"
                    >
                      <Shuffle className="w-3.5 h-3.5" />
                      <span>Surprise Me</span>
                    </button>
                    <button
                      onClick={() => {
                        setCurrentMode('education');
                        setActiveEduModuleId('assignment');
                        sound.playClick();
                      }}
                      className="px-3.5 py-2 bg-rose-600/20 hover:bg-rose-600 border border-rose-500/40 text-rose-300 hover:text-white rounded-xl text-xs font-medium transition-colors flex items-center gap-1.5"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Panic (Esc)</span>
                    </button>
                  </div>
                </div>

                {/* Category Filter, Sorting and Search Strip */}
                <div className="flex flex-col gap-3">
                  <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
                    {/* Category Segmented Tabs */}
                    <div className="flex items-center gap-1.5 p-1 bg-slate-900 border border-slate-800 rounded-xl overflow-x-auto scrollbar-none">
                      {[
                        { id: 'All', label: `All (${GAMES.length})`, icon: null },
                        { id: 'Favorites', label: `⭐ Favorites (${favorites.length})`, icon: null },
                        { id: 'Coolmath', label: 'Coolmath', icon: Zap },
                        { id: 'Flash Legends', label: 'Flash Legends', icon: Flame },
                        { id: 'Arcade', label: 'Arcade', icon: Gamepad2 },
                        { id: 'Puzzle & Board', label: 'Puzzles & Board', icon: Grid },
                        { id: 'Sports', label: 'Sports', icon: Trophy },
                        { id: 'Idle', label: 'Idle & Tycoon', icon: Sparkles },
                        { id: 'Web IO', label: 'Web .IO', icon: Rocket },
                      ].map((cat) => {
                        const IconComp = cat.icon;
                        const isSelected = selectedCategory === cat.id;
                        return (
                          <button
                            key={cat.id}
                            onClick={() => {
                              setSelectedCategory(cat.id);
                              sound.playClick();
                            }}
                            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                              isSelected
                                ? cat.id === 'Favorites'
                                  ? 'bg-amber-500 text-slate-950 font-bold shadow-xs'
                                  : cat.id === 'Coolmath'
                                  ? 'bg-sky-600 text-white shadow-xs'
                                  : 'bg-violet-600 text-white shadow-xs'
                                : 'text-slate-400 hover:text-white'
                            }`}
                          >
                            {IconComp && <IconComp className="w-3.5 h-3.5" />}
                            <span>{cat.label}</span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Sorting & Search Controls */}
                    <div className="flex items-center gap-2">
                      {/* Sort Dropdown */}
                      <div className="flex items-center gap-1.5 bg-slate-900 border border-slate-800 rounded-xl px-2.5 py-1 text-xs text-slate-300 shrink-0">
                        <ArrowUpDown className="w-3.5 h-3.5 text-slate-500" />
                        <select
                          value={sortBy}
                          onChange={(e) => setSortBy(e.target.value as any)}
                          className="bg-transparent text-xs text-slate-200 focus:outline-none cursor-pointer font-mono"
                        >
                          <option value="featured" className="bg-slate-900">Featured & Starred</option>
                          <option value="az" className="bg-slate-900">Name (A - Z)</option>
                          <option value="era" className="bg-slate-900">Release Era (Retro)</option>
                          <option value="difficulty" className="bg-slate-900">Difficulty</option>
                        </select>
                      </div>

                      {/* Search Bar */}
                      <div className="relative min-w-[200px] flex-1">
                        <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          placeholder="Search 100+ nostalgic games..."
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          className="w-full bg-slate-900 border border-slate-800 focus:border-violet-500 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none transition-colors"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="text-[11px] text-slate-400 font-mono flex items-center justify-between px-1">
                    <div>
                      Showing <span className="text-white font-bold">{filteredGames.length}</span> games
                      {selectedCategory !== 'All' ? ` in ${selectedCategory}` : ''}
                      {searchQuery ? ` matching "${searchQuery}"` : ''}
                    </div>
                    {searchQuery && (
                      <button
                        onClick={() => setSearchQuery('')}
                        className="text-violet-400 hover:underline"
                      >
                        Clear search
                      </button>
                    )}
                  </div>
                </div>

                {/* 100+ Games Grid */}
                {filteredGames.length === 0 ? (
                  <div className="p-12 text-center bg-slate-900/40 border border-slate-800 rounded-2xl">
                    <p className="text-sm text-slate-400 mb-3">No games match your current filter or search.</p>
                    <button
                      onClick={() => {
                        setSelectedCategory('All');
                        setSearchQuery('');
                      }}
                      className="px-4 py-2 bg-violet-600 hover:bg-violet-500 text-white rounded-xl text-xs font-semibold"
                    >
                      Show All {GAMES.length} Games
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                    {filteredGames.map((game) => {
                      const gameStat = stats[game.id] || { highScore: 0, gamesPlayed: 0, wins: 0 };
                      const isFavorite = favorites.includes(game.id);

                      return (
                        <div
                          key={game.id}
                          className={`group flex flex-col justify-between border rounded-2xl p-5 transition-all duration-200 shadow-sm hover:shadow-xl hover:-translate-y-0.5 ${
                            game.id === 'run_galaxy'
                              ? 'bg-gradient-to-b from-slate-900/90 to-sky-950/20 border-sky-500/40 hover:border-sky-400 shadow-sky-950/20'
                              : isFavorite
                              ? 'bg-gradient-to-b from-slate-900/90 to-amber-950/15 border-amber-500/40 hover:border-amber-400'
                              : 'bg-slate-900/60 hover:bg-slate-900 border-slate-800 hover:border-slate-700/80'
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between mb-3.5">
                              <div
                                className="w-11 h-11 rounded-xl flex items-center justify-center transition-transform group-hover:scale-105"
                                style={{
                                  backgroundColor: `${game.accentHex}15`,
                                  color: game.accentHex,
                                  borderColor: `${game.accentHex}30`,
                                  borderWidth: 1,
                                }}
                              >
                                {getGameIcon(game.icon, 'w-5 h-5')}
                              </div>

                              <div className="flex items-center gap-2">
                                <span className="text-[10px] font-mono font-bold text-slate-400 bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                                  {game.era.split('·')[0].trim()}
                                </span>
                                <button
                                  onClick={(e) => toggleFavorite(game.id, e)}
                                  title={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
                                  className={`p-1.5 rounded-lg border transition-all ${
                                    isFavorite
                                      ? 'bg-amber-500/20 text-amber-400 border-amber-500/40'
                                      : 'text-slate-600 hover:text-slate-300 border-transparent hover:bg-slate-800'
                                  }`}
                                >
                                  <Star
                                    className={`w-3.5 h-3.5 ${
                                      isFavorite ? 'fill-amber-400 text-amber-400' : ''
                                    }`}
                                  />
                                </button>
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5 text-xs text-slate-400 font-medium mb-1.5">
                              <span className="text-violet-400 font-semibold">{game.category}</span>
                              <span aria-hidden="true">·</span>
                              <span className="text-slate-400">{game.difficulty}</span>
                              {game.isNative && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="text-[10px] text-emerald-400 font-mono font-bold bg-emerald-500/10 px-1 rounded">
                                    NATIVE
                                  </span>
                                </>
                              )}
                            </div>

                            <h3 className="text-base font-bold text-white mb-1.5 group-hover:text-violet-300 transition-colors">
                              {game.title}
                            </h3>
                            <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed mb-4">
                              {game.shortDesc}
                            </p>
                          </div>

                          <div className="pt-3.5 border-t border-slate-800/80 flex items-center justify-between gap-3">
                            <div className="flex items-center gap-1.5 text-xs text-slate-400 font-mono">
                              {gameStat.highScore > 0 ? (
                                <>
                                  <Trophy className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                                  <span className="tabular-nums">Best: {gameStat.highScore}</span>
                                </>
                              ) : (
                                <>
                                  <Clock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                                  <span>{game.playTime}</span>
                                </>
                              )}
                            </div>

                            <button
                              onClick={() => handleSelectGame(game.id)}
                              className="flex items-center gap-1 px-3.5 py-1.5 bg-violet-600 hover:bg-violet-500 text-white rounded-xl text-xs font-semibold transition-all duration-150 shadow-xs"
                            >
                              <span>Play</span>
                              <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </main>

      {/* Stats Modal */}
      <StatsModal isOpen={showStatsModal} onClose={() => setShowStatsModal(false)} />

      {/* Homework Disguise Settings Modal */}
      <HomeworkSettingsModal
        isOpen={showHomeworkSettings}
        onClose={() => setShowHomeworkSettings(false)}
        onSaveAndPreview={() => {
          setCurrentMode('education');
          setActiveEduModuleId('assignment');
        }}
      />

      {/* Footer */}
      <footer className="border-t border-slate-800/80 py-6 mt-12 bg-slate-950">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <GraduationCap className="w-4 h-4 text-slate-400" />
            <span>ScholarHub Education System</span>
            <span aria-hidden="true">·</span>
            <span>STEM Curriculum Reference & Sandbox</span>
          </div>

          <div className="flex items-center gap-4">
            <button
              onClick={() => {
                setShowHomeworkSettings(true);
                sound.playClick();
              }}
              className="hover:text-blue-400 text-slate-400 transition-colors flex items-center gap-1"
            >
              <Settings className="w-3.5 h-3.5" />
              <span>Disguise Setup</span>
            </button>
            {isArcadeUnlocked ? (
              <>
                <button
                  onClick={() => setShowStatsModal(true)}
                  className="hover:text-slate-300 transition-colors"
                >
                  Arcade Records
                </button>
                <button
                  onClick={() => {
                    setCurrentMode(currentMode === 'education' ? 'arcade' : 'education');
                    sound.playClick();
                  }}
                  className="hover:text-slate-300 transition-colors"
                >
                  {currentMode === 'arcade' ? 'Disguise Mode (Esc)' : 'Arcade Mode (331)'}
                </button>
                <button
                  onClick={relock331}
                  className="text-slate-500 hover:text-rose-400 transition-colors"
                >
                  Relock 331
                </button>
              </>
            ) : (
              <span className="text-[11px] text-slate-600 font-mono">
                Verified Student Suite · ScholarHub
              </span>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
