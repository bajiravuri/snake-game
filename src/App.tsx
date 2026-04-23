/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Power, Activity, Terminal, ShieldAlert, Cpu, Database, Share2, Play, Pause, SkipForward } from 'lucide-react';

// --- SYSTEM_CONSTANTS ---

const GRID_SIZE = 20;
const INITIAL_SNAKE = [{ x: 10, y: 10 }, { x: 10, y: 11 }, { x: 10, y: 12 }];
const INITIAL_DIRECTION = { x: 0, y: -1 };
const BASE_SPEED = 150;

type Point = { x: number; y: number };

interface Track {
  id: string;
  label: string;
  status: string;
  freq: string;
}

const AUDIO_STREAMS: Track[] = [
  { id: '0x01', label: 'E_VIPER.RAW', status: 'SYNTH_SYNC', freq: '44.1kHz' },
  { id: '0x02', label: 'CYBER_PULSE.DAT', status: 'GLITCH_MOD', freq: '48.0kHz' },
  { id: '0x03', label: 'TOXIC_GLOW.SYS', status: 'RAD_SCAN', freq: '96.2kHz' }
];

export default function App() {
  // --- KERNEL_STATE ---
  const [snake, setSnake] = useState<Point[]>(INITIAL_SNAKE);
  const [direction, setDirection] = useState<Point>(INITIAL_DIRECTION);
  const [nextDirection, setNextDirection] = useState<Point>(INITIAL_DIRECTION);
  const [biomass, setBiomass] = useState<Point>({ x: 5, y: 5 });
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [systemState, setSystemState] = useState<'IDLE' | 'ACTIVE' | 'FAILURE'>('IDLE');
  
  const [streamIndex, setStreamIndex] = useState(0);
  const [audioPlayback, setAudioPlayback] = useState(false);
  
  const currentStream = AUDIO_STREAMS[streamIndex];
  const lastCycle = useRef<number>(0);
  const kernelRef = useRef<number | null>(null);

  // --- CORE_LOGIC ---

  const relocateBiomass = useCallback((currentSnake: Point[]) => {
    let newPos;
    while (true) {
      newPos = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE),
      };
      if (!currentSnake.some(s => s.x === newPos.x && s.y === newPos.y)) break;
    }
    return newPos;
  }, []);

  const updateMatrix = useCallback(() => {
    setSnake(prev => {
      const head = prev[0];
      const nextHead = {
        x: (head.x + nextDirection.x + GRID_SIZE) % GRID_SIZE,
        y: (head.y + nextDirection.y + GRID_SIZE) % GRID_SIZE,
      };

      setDirection(nextDirection);

      if (prev.some(s => s.x === nextHead.x && s.y === nextHead.y)) {
        setSystemState('FAILURE');
        setAudioPlayback(false);
        return prev;
      }

      const updated = [nextHead, ...prev];

      if (nextHead.x === biomass.x && nextHead.y === biomass.y) {
        setScore(s => s + 100);
        setBiomass(relocateBiomass(updated));
      } else {
        updated.pop();
      }

      return updated;
    });
  }, [nextDirection, biomass, relocateBiomass]);

  useEffect(() => {
    const irqHandler = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'ArrowUp': if (direction.y !== 1) setNextDirection({ x: 0, y: -1 }); break;
        case 'ArrowDown': if (direction.y !== -1) setNextDirection({ x: 0, y: 1 }); break;
        case 'ArrowLeft': if (direction.x !== 1) setNextDirection({ x: -1, y: 0 }); break;
        case 'ArrowRight': if (direction.x !== -1) setNextDirection({ x: 1, y: 0 }); break;
      }
    };
    window.addEventListener('keydown', irqHandler);
    return () => window.removeEventListener('keydown', irqHandler);
  }, [direction]);

  const kernelLoop = useCallback((time: number) => {
    if (systemState !== 'ACTIVE') return;
    const cycleTime = Math.max(40, BASE_SPEED - score / 50);
    if (time - lastCycle.current > cycleTime) {
      updateMatrix();
      lastCycle.current = time;
    }
    kernelRef.current = requestAnimationFrame(kernelLoop);
  }, [systemState, updateMatrix, score]);

  useEffect(() => {
    if (systemState === 'ACTIVE') {
      kernelRef.current = requestAnimationFrame(kernelLoop);
    } else if (kernelRef.current) {
      cancelAnimationFrame(kernelRef.current);
    }
    return () => { if (kernelRef.current) cancelAnimationFrame(kernelRef.current); };
  }, [systemState, kernelLoop]);

  const bootSystem = () => {
    setSnake(INITIAL_SNAKE);
    setDirection(INITIAL_DIRECTION);
    setNextDirection(INITIAL_DIRECTION);
    setScore(0);
    setBiomass(relocateBiomass(INITIAL_SNAKE));
    setSystemState('ACTIVE');
    setAudioPlayback(true);
  };

  useEffect(() => {
    if (score > highScore) setHighScore(score);
  }, [score, highScore]);

  // --- IO_CONTROLS ---

  const switchStream = () => {
    setStreamIndex(prev => (prev + 1) % AUDIO_STREAMS.length);
  };

  const togglePower = () => {
    if (systemState !== 'ACTIVE') bootSystem();
    else {
      setAudioPlayback(!audioPlayback);
      setSystemState(audioPlayback ? 'IDLE' : 'ACTIVE');
    }
  };

  return (
    <div className="relative min-h-screen bg-glitch-black text-neon-cyan p-4 flex flex-col items-center justify-center overflow-hidden">
      <div className="scanline" />
      
      {/* HUD_HEADER */}
      <div className="absolute top-0 left-0 w-full p-4 flex justify-between items-start z-10">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-bold animate-glitch tracking-tighter" data-text="NEON_VIPER.X">NEON_VIPER.X</h1>
          <div className="flex items-center gap-2 text-[10px] text-neon-magenta uppercase tracking-widest">
            <Activity className="w-3 h-3" />
            <span>LINK_ESTABLISHED // OS_V1.0.4</span>
          </div>
        </div>
        
        <div className="flex gap-8 text-right font-mono">
          <div>
            <div className="text-[10px] opacity-50 uppercase tracking-widest text-neon-magenta">High_Score</div>
            <div className="text-xl">0x{highScore.toString(16).toUpperCase()}</div>
          </div>
          <div>
            <div className="text-[10px] opacity-50 uppercase tracking-widest text-neon-magenta">Current_Buffer</div>
            <div className="text-xl">0x{score.toString(16).toUpperCase()}</div>
          </div>
        </div>
      </div>

      {/* CORE_MATRIX */}
      <div className="relative z-10 flex flex-col lg:flex-row gap-8 items-center lg:items-stretch max-w-6xl w-full">
        
        {/* SIDEBAR_LEFT: SYSTEM_INFO */}
        <div className="hidden lg:flex flex-col gap-4 w-64">
          <div className="border-glitch p-4 bg-black/40 backdrop-blur-md">
            <div className="flex items-center gap-2 mb-4 text-neon-magenta">
              <Cpu className="w-4 h-4" />
              <span className="text-xs font-bold uppercase tracking-widest">Core_Proc</span>
            </div>
            <div className="space-y-2 text-[10px] font-mono leading-tight">
              <p className="flex justify-between"><span>CPU_USAGE</span> <span className="text-white">{(Math.random() * 100).toFixed(1)}%</span></p>
              <p className="flex justify-between"><span>MEM_LEAK</span> <span className="text-white">0.0{score}KB</span></p>
              <p className="flex justify-between"><span>SNAKE_LOAD</span> <span className="text-white">{snake.length}u</span></p>
              <div className="h-1 bg-neon-magenta/20 mt-2">
                <motion.div animate={{ width: ['0%', '100%'] }} transition={{ duration: 2, repeat: Infinity }} className="h-full bg-neon-magenta" />
              </div>
            </div>
          </div>

          <div className="border-glitch p-4 flex-1">
            <h3 className="text-[10px] uppercase tracking-widest mb-4 flex items-center gap-2">
              <Database className="w-3 h-3" /> Stream_Queue
            </h3>
            <div className="space-y-3">
              {AUDIO_STREAMS.map((t, i) => (
                <div 
                  key={t.id} 
                  className={`p-2 border border-dashed transition-all cursor-crosshair ${streamIndex === i ? 'border-neon-cyan bg-neon-cyan/10' : 'border-neon-magenta/30 text-neon-magenta/50'}`}
                  onClick={() => setStreamIndex(i)}
                >
                  <p className="text-[10px] font-bold">{t.label}</p>
                  <p className="text-[8px] flex justify-between mt-1 uppercase"><span>{t.status}</span> <span>{t.freq}</span></p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* CENTER_COMMAND_CENTRAL */}
        <div className="flex-1 flex flex-col items-center gap-4">
          <div className="relative border-4 border-neon-cyan p-1 bg-black">
            {/* GLITCH_LAYERS */}
            <div className="absolute -inset-1 border border-neon-magenta animate-pulse opacity-30 pointer-events-none" />
            
            <div className="relative w-[320px] h-[320px] sm:w-[480px] sm:h-[480px] bg-black overflow-hidden relative border-2 border-neon-magenta/20">
              {/* MATRIX_GRID */}
              <div className="absolute inset-0 opacity-[0.03] pointer-events-none" style={{ backgroundImage: 'linear-gradient(#00ffff 1px, transparent 1px), linear-gradient(90deg, #00ffff 1px, transparent 1px)', backgroundSize: '24px 24px' }} />

              {/* SNAKE_ENTITY */}
              {snake.map((segment, i) => (
                <motion.div
                  key={`${i}-${segment.x}-${segment.y}`}
                  initial={false}
                  animate={{ left: `${(segment.x / GRID_SIZE) * 100}%`, top: `${(segment.y / GRID_SIZE) * 100}%` }}
                  className="absolute"
                  style={{ width: `${100 / GRID_SIZE}%`, height: `${100 / GRID_SIZE}%`, padding: '1px' }}
                >
                  <div className={`w-full h-full ${i === 0 ? 'bg-white shadow-[0_0_10px_#ffffff]' : (i % 2 === 0 ? 'bg-neon-cyan' : 'bg-neon-magenta')} opacity-${Math.max(20, 100 - i * 5)}`} />
                </motion.div>
              ))}

              {/* BIOMASS_TARGET */}
              <motion.div
                animate={{
                  left: `${(biomass.x / GRID_SIZE) * 100}%`,
                  top: `${(biomass.y / GRID_SIZE) * 100}%`,
                  boxShadow: ['0 0 5px #ff00ff', '0 0 20px #ff00ff', '0 0 5px #ff00ff']
                }}
                transition={{ duration: 0.5, repeat: Infinity }}
                className="absolute bg-neon-magenta"
                style={{ width: `${100 / GRID_SIZE}%`, height: `${100 / GRID_SIZE}%` }}
              />

              {/* OVERLAY_SCREENS */}
              <AnimatePresence>
                {systemState !== 'ACTIVE' && (
                  <motion.div 
                    initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                    className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/90 p-10"
                  >
                    {systemState === 'FAILURE' ? (
                      <div className="flex flex-col items-center gap-6">
                        <ShieldAlert className="w-16 h-16 text-neon-magenta animate-glitch" />
                        <h2 className="text-3xl font-bold text-neon-magenta uppercase tracking-tighter" data-text="FATAL_EXCEPTION">FATAL_EXCEPTION</h2>
                        <div className="text-[10px] font-mono text-center text-white/60 mb-4 max-w-xs leading-relaxed">
                          ENTITY_COLLISION_DETECTED. KERNEL_HALTED. LOGS_SENT_TO_NULL.
                          RETRYING_CONNECTION...
                        </div>
                        <button onClick={bootSystem} className="btn-glitch text-lg px-10">REBOOT_EXE</button>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center gap-8 text-center p-6 border-2 border-dashed border-neon-cyan">
                        <Terminal className="w-12 h-12 text-neon-cyan opacity-50" />
                        <h2 className="text-3xl font-black italic tracking-widest animate-glitch" data-text="READY_TO_BOOT">READY_TO_BOOT</h2>
                        <button onClick={bootSystem} className="btn-glitch flex items-center gap-3 text-xl px-12">
                          <Power className="w-5 h-5" /> INITIALIZE
                        </button>
                        <p className="text-[8px] opacity-50 uppercase mt-4 tracking-superwide">Warning: Binary radiation detected</p>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* AUDIO_CONTROL_BAR */}
          <div className="w-full flex items-center justify-between border-glitch p-2 bg-black gap-4 group">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-neon-cyan/20 flex items-center justify-center text-neon-cyan border border-neon-cyan/30">
                {audioPlayback ? <Pause className="fill-current w-4 h-4" /> : <Play className="fill-current w-4 h-4 ml-0.5" />}
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-bold truncate tracking-widest">{currentStream.label}</p>
                <div className="h-1 w-24 bg-neon-magenta/20 overflow-hidden mt-1">
                  <motion.div animate={{ x: ['-100%', '100%'] }} transition={{ duration: 1, repeat: Infinity }} className="h-full w-1/2 bg-neon-magenta" />
                </div>
              </div>
            </div>
            
            <div className="flex gap-2">
              <button onClick={switchStream} className="p-2 border border-neon-magenta/30 hover:border-neon-magenta transition-all">
                <SkipForward className="w-4 h-4" />
              </button>
              <button 
                onClick={togglePower} 
                className={`p-2 border transition-all ${audioPlayback ? 'border-neon-cyan text-neon-cyan' : 'border-white/20 text-white/40'}`}
              >
                <Power className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* SIDEBAR_RIGHT: DIAGNOSTICS */}
        <div className="hidden lg:flex flex-col gap-4 w-64">
          <div className="border-glitch p-4 bg-neon-magenta/5 border-neon-magenta/30 text-neon-magenta">
             <div className="text-[10px] font-bold uppercase tracking-widest mb-1">Status_Report</div>
             <div className="text-xs font-mono font-bold">{systemState === 'ACTIVE' ? '> EXEC_RUNNING' : '> WAITING_INPUT'}</div>
             <div className="mt-4 flex flex-wrap gap-1">
               {Array.from({ length: 12 }).map((_, i) => (
                 <div key={i} className={`w-2 h-2 ${Math.random() > 0.3 ? 'bg-neon-magenta' : 'bg-neon-magenta/20'}`} />
               ))}
             </div>
          </div>

          <div className="border-glitch p-4 flex-1 bg-black/40">
            <div className="flex items-center justify-between mb-4">
              <span className="text-[10px] uppercase font-bold tracking-widest">Network_Map</span>
              <Share2 className="w-3 h-3 text-neon-cyan opacity-50" />
            </div>
            <div className="relative h-48 border border-white/5 overflow-hidden">
               {/* DUMMY_WAVEFORM */}
               <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 flex items-end justify-center gap-0.5 h-12">
                  {Array.from({ length: 30 }).map((_, i) => (
                    <motion.div 
                      key={i}
                      animate={{ height: audioPlayback ? [2, 30, 10, 40, 5] : 2 }}
                      transition={{ duration: 0.5 + Math.random(), repeat: Infinity }}
                      className="w-1 bg-neon-cyan/40"
                    />
                  ))}
               </div>
            </div>
            <div className="text-[8px] text-white/20 mt-4 leading-relaxed font-mono">
              [DEBUG] LINK_QUALITY: 98.2%<br/>
              [WARN] BUFFER_OVERFLOW_IMMIMNENT<br/>
              [INFO] KERNEL_LOADED_OK
            </div>
          </div>
        </div>

      </div>

      {/* FOOTER_BAR */}
      <div className="absolute bottom-0 left-0 w-full p-2 border-t border-neon-cyan/20 text-[8px] font-mono flex justify-between items-center opacity-40 bg-black/50">
        <span>DEVICE: 0xFFFF-SNAKE-ALPHA</span>
        <span className="animate-pulse">CONNECTED_TO_LOCAL_NODE</span>
        <span>ENCRYPTED: SHA-256</span>
      </div>
    </div>
  );
}
