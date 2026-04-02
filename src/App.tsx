import React, { useState, useEffect, useRef, useCallback } from 'react';

// Constants
const GRID_SIZE = 20;
const INITIAL_SNAKE = [{ x: 10, y: 10 }];
const INITIAL_DIRECTION = { x: 0, y: -1 };
const GAME_SPEED = 70;

const TRACKS = [
  { id: 1, title: 'SYS_CORRUPTION_01.WAV', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3' },
  { id: 2, title: 'MEM_DUMP_FRAG_02.WAV', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3' },
  { id: 3, title: 'UPLINK_ESTABLISHED.WAV', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3' },
];

export default function App() {
  // Game State
  const [snake, setSnake] = useState(INITIAL_SNAKE);
  const [direction, setDirection] = useState(INITIAL_DIRECTION);
  const directionRef = useRef(INITIAL_DIRECTION);
  const [food, setFood] = useState({ x: 15, y: 5 });
  const [gameOver, setGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [isGamePaused, setIsGamePaused] = useState(false);

  // Music State
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.5);
  const [isMuted, setIsMuted] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);

  // Game Logic
  const generateFood = (currentSnake: {x: number, y: number}[]) => {
    let newFood;
    while (true) {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE)
      };
      if (!currentSnake.some(segment => segment.x === newFood.x && segment.y === newFood.y)) {
        break;
      }
    }
    return newFood;
  };

  const resetGame = () => {
    setSnake(INITIAL_SNAKE);
    setDirection(INITIAL_DIRECTION);
    directionRef.current = INITIAL_DIRECTION;
    setScore(0);
    setGameOver(false);
    setFood(generateFood(INITIAL_SNAKE));
    setIsGamePaused(false);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }

      if (e.key === ' ') {
        setIsGamePaused(prev => !prev);
        return;
      }

      if (gameOver) return;

      switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          if (directionRef.current.y !== 1) setDirection({ x: 0, y: -1 });
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          if (directionRef.current.y !== -1) setDirection({ x: 0, y: 1 });
          break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
          if (directionRef.current.x !== 1) setDirection({ x: -1, y: 0 });
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          if (directionRef.current.x !== -1) setDirection({ x: 1, y: 0 });
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown, { passive: false });
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameOver]);

  useEffect(() => {
    if (gameOver || isGamePaused) return;

    const moveSnake = () => {
      directionRef.current = direction;
      
      setSnake(prevSnake => {
        const head = prevSnake[0];
        const newHead = {
          x: head.x + direction.x,
          y: head.y + direction.y
        };

        if (
          newHead.x < 0 || 
          newHead.x >= GRID_SIZE || 
          newHead.y < 0 || 
          newHead.y >= GRID_SIZE
        ) {
          setGameOver(true);
          return prevSnake;
        }

        if (prevSnake.some(segment => segment.x === newHead.x && segment.y === newHead.y)) {
          setGameOver(true);
          return prevSnake;
        }

        const newSnake = [newHead, ...prevSnake];

        if (newHead.x === food.x && newHead.y === food.y) {
          setScore(s => {
            const newScore = s + 10;
            if (newScore > highScore) setHighScore(newScore);
            return newScore;
          });
          setFood(generateFood(newSnake));
        } else {
          newSnake.pop();
        }

        return newSnake;
      });
    };

    const gameInterval = setInterval(moveSnake, GAME_SPEED);
    return () => clearInterval(gameInterval);
  }, [direction, food, gameOver, isGamePaused, highScore]);

  // Music Logic
  const togglePlay = () => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
      } else {
        audioRef.current.play().catch(e => console.error("Audio play failed:", e));
      }
      setIsPlaying(!isPlaying);
    }
  };

  const nextTrack = useCallback(() => {
    setCurrentTrackIndex((prev) => (prev + 1) % TRACKS.length);
  }, []);

  const prevTrack = () => {
    setCurrentTrackIndex((prev) => (prev - 1 + TRACKS.length) % TRACKS.length);
  };

  const toggleMute = () => {
    if (audioRef.current) {
      audioRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newVolume = parseFloat(e.target.value);
    setVolume(newVolume);
    if (audioRef.current) {
      audioRef.current.volume = newVolume;
      if (newVolume > 0 && isMuted) {
        setIsMuted(false);
        audioRef.current.muted = false;
      }
    }
  };

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
      audioRef.current.muted = isMuted;
      if (isPlaying) {
        audioRef.current.play().catch(e => {
          console.error("Audio play failed on track change:", e);
          setIsPlaying(false);
        });
      }
    }
  }, [currentTrackIndex, volume, isMuted]);

  return (
    <div className="min-h-screen bg-[#050505] text-cyan-400 font-tech flex flex-col items-center justify-center p-4 overflow-hidden relative scanlines">
      {/* Static Noise Overlay */}
      <div className="static-bg"></div>

      {/* Header */}
      <header className="z-10 mb-8 text-center tear-box">
        <h1 className="text-4xl md:text-6xl font-pixel mb-6 glitch-wrapper">
          <span className="glitch-text" data-text="SNAKE.EXE">SNAKE.EXE</span>
        </h1>
        <div className="flex justify-center gap-8 text-xs md:text-sm font-pixel text-fuchsia-500 bg-fuchsia-950/30 border border-fuchsia-900 p-3">
          <p>DATA: {score.toString().padStart(4, '0')}</p>
          <p>MAX: {highScore.toString().padStart(4, '0')}</p>
        </div>
      </header>

      {/* Main Content Area */}
      <div className="z-10 flex flex-col lg:flex-row gap-8 items-center lg:items-start w-full max-w-5xl justify-center">
        
        {/* Game Board */}
        <div className="relative border-4 border-fuchsia-500 bg-black p-1 tear-box shadow-[0_0_20px_rgba(255,0,255,0.3)]">
          <div className="bg-[#050505] p-1 border border-cyan-900">
            <div 
              className="grid bg-[#020202] border border-cyan-900/50 relative"
              style={{ 
                gridTemplateColumns: `repeat(${GRID_SIZE}, minmax(0, 1fr))`,
                width: 'min(90vw, 400px)',
                height: 'min(90vw, 400px)'
              }}
            >
              {Array.from({ length: GRID_SIZE * GRID_SIZE }).map((_, i) => {
                const x = i % GRID_SIZE;
                const y = Math.floor(i / GRID_SIZE);
                const snakeIndex = snake.findIndex(segment => segment.x === x && segment.y === y);
                const isSnake = snakeIndex !== -1;
                const isHead = snakeIndex === 0;
                const isFood = food.x === x && food.y === y;

                return (
                  <div 
                    key={i} 
                    className={`
                      w-full h-full border-[1px] border-cyan-900/20
                      ${isHead ? 'bg-fuchsia-500 z-10' : ''}
                      ${isSnake && !isHead ? 'bg-cyan-400' : ''}
                      ${isFood ? 'bg-white animate-harsh-blink' : ''}
                    `}
                  />
                );
              })}
              
              {/* Paused Overlay */}
              {isGamePaused && !gameOver && (
                <div className="absolute inset-0 bg-black/80 flex items-center justify-center z-20 border-2 border-cyan-500 m-4">
                  <p className="text-xl font-pixel text-cyan-400 animate-pulse">
                    SYSTEM_HALTED
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Game Over Overlay */}
          {gameOver && (
            <div className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center z-30 border-4 border-fuchsia-500 m-2">
              <h2 className="text-2xl md:text-3xl font-pixel text-fuchsia-500 mb-6 text-center glitch-wrapper">
                <span className="glitch-text" data-text="FATAL_EXCEPTION">FATAL_EXCEPTION</span>
              </h2>
              <p className="text-cyan-400 font-tech text-xl mb-8">DATA_FRAGMENTS: {score}</p>
              <button 
                onClick={resetGame}
                className="px-6 py-3 bg-fuchsia-950/50 border-2 border-fuchsia-500 text-fuchsia-400 font-pixel text-sm hover:bg-fuchsia-500 hover:text-black transition-colors uppercase cursor-pointer"
              >
                [ EXECUTE_REBOOT ]
              </button>
            </div>
          )}
        </div>

        {/* Music Player */}
        <div className="w-full max-w-md bg-black border-2 border-cyan-500 p-6 flex flex-col tear-box relative shadow-[0_0_20px_rgba(0,255,255,0.2)]">
          {/* Decorative Top Bar */}
          <div className="absolute top-0 left-0 w-full h-1 bg-fuchsia-500 animate-pulse"></div>
          
          <h3 className="text-xs font-pixel text-fuchsia-500 mb-6 uppercase tracking-widest border-b border-fuchsia-900 pb-2">
            &gt;&gt; AUDIO_UPLINK_STATUS
          </h3>
          
          <div className="mb-8 border border-cyan-800 p-4 bg-cyan-950/20 relative overflow-hidden">
            <div className="absolute right-0 top-0 bottom-0 w-8 bg-cyan-900/20 flex flex-col justify-between py-1 items-center">
              <div className="w-4 h-1 bg-cyan-500"></div>
              <div className="w-4 h-1 bg-cyan-500"></div>
              <div className="w-4 h-1 bg-cyan-500"></div>
            </div>
            <p className="font-pixel text-xs md:text-sm text-white mb-3 truncate pr-8">
              {TRACKS[currentTrackIndex].title}
            </p>
            <p className="text-xs font-tech text-cyan-600">
              STREAM_ID: 0x0{currentTrackIndex + 1} // {isPlaying ? 'ACTIVE' : 'IDLE'}
            </p>
          </div>

          {/* Controls */}
          <div className="flex items-center justify-between mb-8 font-pixel text-sm md:text-base">
            <button 
              onClick={prevTrack}
              className="text-cyan-500 hover:text-fuchsia-500 hover:bg-cyan-900/30 px-3 py-2 border border-transparent hover:border-fuchsia-500 transition-all cursor-pointer"
            >
              [&lt;&lt;]
            </button>
            
            <button 
              onClick={togglePlay}
              className="text-fuchsia-500 hover:text-black hover:bg-fuchsia-500 px-4 py-2 border-2 border-fuchsia-500 transition-all cursor-pointer"
            >
              {isPlaying ? '[ || ]' : '[ &gt; ]'}
            </button>
            
            <button 
              onClick={nextTrack}
              className="text-cyan-500 hover:text-fuchsia-500 hover:bg-cyan-900/30 px-3 py-2 border border-transparent hover:border-fuchsia-500 transition-all cursor-pointer"
            >
              [&gt;&gt;]
            </button>
          </div>

          {/* Volume */}
          <div className="flex items-center gap-4 font-pixel text-xs text-cyan-500 bg-black border border-cyan-900 p-3">
            <button onClick={toggleMute} className="hover:text-fuchsia-500 w-24 text-left cursor-pointer">
              {isMuted || volume === 0 ? 'VOL:MUTE' : 'VOL:LVL '}
            </button>
            <input 
              type="range" 
              min="0" 
              max="1" 
              step="0.01" 
              value={isMuted ? 0 : volume}
              onChange={handleVolumeChange}
              className="flex-1"
            />
          </div>

          <audio 
            ref={audioRef}
            src={TRACKS[currentTrackIndex].url}
            onEnded={nextTrack}
            loop={false}
          />
        </div>

      </div>
      
      {/* Instructions */}
      <div className="mt-12 text-cyan-700 font-pixel text-[10px] md:text-xs text-center tear-box border border-cyan-900/50 p-4 bg-black/50">
        <p className="mb-3">INPUT_OVERRIDE: [W][A][S][D] OR [ARROWS]</p>
        <p>SYS_HALT: [SPACE]</p>
      </div>
    </div>
  );
}
