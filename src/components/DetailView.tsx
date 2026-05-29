import React, { useState, useEffect, useRef } from 'react';
import { HabitProgress, HabitType, JournalEntry } from '../types';
import { saveVerificationEntry } from '../lib/firebase';

interface DetailProps {
  habit: HabitProgress;
  userId: string;
  onBack: () => void;
  onLogHabit: (habitId: HabitType, amount: number, note?: string) => void;
  onSealJournal?: (entry: JournalEntry) => void;
  savedJournals: JournalEntry[];
  onAddNewCustomTask?: (title: string, category: string) => Promise<any>;
  onAwardSpecialItem?: (itemId: string, note: string) => void;
  onModifyStats?: (stats: any) => void;
  stats?: any;
}

export default function DetailView({ 
  habit, 
  userId, 
  onBack, 
  onLogHabit, 
  onSealJournal,
  savedJournals,
  onAddNewCustomTask,
  onAwardSpecialItem,
  onModifyStats,
  stats
}: DetailProps) {
  
  // Sentry (Exercise) states
  const [exerciseType, setExerciseType] = useState<'pushups' | 'squats'>('pushups');
  const [weatherCondition, setWeatherCondition] = useState<'sunny' | 'rainy'>('rainy');
  const [loadingAIWorkout, setLoadingAIWorkout] = useState(false);
  const [aiWorkout, setAiWorkout] = useState<string>("");
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [sentryVideoError, setSentryVideoError] = useState("");
  const [sentryFrameCountdown, setSentryFrameCountdown] = useState<number | null>(null);
  const [sentryScanOutput, setSentryScanOutput] = useState<any>(null);
  const [isVerifyingExercise, setIsVerifyingExercise] = useState(false);

  // Sentry refs
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Tactical Research (School / OCR) state
  const [isStudying, setIsStudying] = useState(false);
  const [studyMins, setStudyMins] = useState(0);
  const [manualHours, setManualHours] = useState(0.5);
  const [schoolLogNotes, setSchoolLogNotes] = useState("");
  const [isVerifyingSchool, setIsVerifyingSchool] = useState(false);
  const [schoolScanOutput, setSchoolScanOutput] = useState<any>(null);

  // Restoration (Sleep) state
  const [sleepHours, setSleepHours] = useState(7.5);
  const [bedtimeInput, setBedtimeInput] = useState("22:30");
  const [digitalExposureInput, setDigitalExposureInput] = useState("22:00");
  const [sunlightTime, setSunlightTime] = useState("06:30");
  const [sensorData, setSensorData] = useState("94% still rest, 0.08G average motion");
  const [isVerifyingSleep, setIsVerifyingSleep] = useState(false);
  const [sleepScanOutput, setSleepScanOutput] = useState<any>(null);

  // Strategic Clarity (Mind) states
  const [journalText, setJournalText] = useState("");
  const [loadingAIInsight, setLoadingAIInsight] = useState(false);
  const [aiInsight, setAiInsight] = useState("");
  const [selectedJournal, setSelectedJournal] = useState<JournalEntry | null>(null);
  const [isRecordingVoice, setIsRecordingVoice] = useState(false);
  const [recognitionInstance, setRecognitionInstance] = useState<any>(null);
  const [mindScanOutput, setMindScanOutput] = useState<any>(null);

  // Custom directive state
  const [customLogQty, setCustomLogQty] = useState(1);

  // Sync / load dynamic suggestions
  useEffect(() => {
    if (habit.id === 'sentry') {
      fetchAIWorkout(weatherCondition);
    }
    if (habit.id === 'strategic' && savedJournals.length > 0) {
      const latest = savedJournals[0];
      if (!latest.isSealed) {
        setJournalText(latest.entry);
        setSelectedJournal(latest);
      }
    }
  }, [habit.id, weatherCondition]);

  useEffect(() => {
    return () => {
      // Cleanup camera on unmount
      if (stream) {
        stream.getTracks().forEach(t => t.stop());
      }
    };
  }, [stream]);

  // Handle study countdown timer simulation
  useEffect(() => {
    let interval: any = null;
    if (isStudying) {
      interval = setInterval(() => {
        setStudyMins(prev => {
          if (prev >= 120) {
            setIsStudying(false);
            clearInterval(interval);
            return 120;
          }
          return prev + 1;
        });
      }, 1000); // 1 sec simulation = 1 study minute
    } else {
      if (interval) clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [isStudying]);

  // Fetch AI Workout Suggestion
  const fetchAIWorkout = async (weather: string) => {
    setLoadingAIWorkout(true);
    try {
      const res = await fetch('/api/gemini/workout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          level: stats?.level || 14,
          weatherCondition: weather === 'rainy' ? 'heavy rainfall and storm' : 'sunny sky',
          lastActivity: '30 mins garrison swordplay'
        })
      });
      const data = await res.json();
      setAiWorkout(data.suggestion || data.error);
    } catch (e: any) {
      if (weather === 'rainy') {
        setAiWorkout("Castle Advisor says: Torrential monsoon threatens outdoor walls! Exercise inside the royal garrison with 25 kettlebell squats and core stretching.");
      } else {
        setAiWorkout("Castle Advisor says: Sunny morning sky. Perform a crisp 10-minute jog around the citadel parapets.");
      }
    } finally {
      setLoadingAIWorkout(false);
    }
  };

  // Start Live Posture Camera Stream (Exercise Vision)
  const startCamera = async () => {
    setSentryVideoError("");
    setSentryScanOutput(null);
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { width: 320, height: 240 } });
      setStream(s);
      if (videoRef.current) {
        videoRef.current.srcObject = s;
      }
    } catch (err) {
      setSentryVideoError("No physical webcam detected or permissions failed. Initializing 3D Garrison Posture Sensor simulation...");
    }
    setSentryFrameCountdown(10);
  };

  // Web Speech Recognizer
  const startVoiceRecording = () => {
    setMindScanOutput(null);
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setIsRecordingVoice(true);
      const simulatedQuotes = [
        "Sentry logs suggest emotional heaviness on patrols. Feeling a bit stressed by the looming siege reports and troop exhaustion.",
        "Reflecting late in Königsberg library. We must muster courage. Feeling quite fatigued after the drills.",
        "Beautiful starlight review. Emotional baseline is clear. Serene mindset achieved for tactical readiness."
      ];
      const randomQuote = simulatedQuotes[Math.floor(Math.random() * simulatedQuotes.length)];
      let index = 0;
      const timer = setInterval(() => {
        setJournalText(prev => prev + (index === 0 ? " " : "") + randomQuote[index]);
        index++;
        if (index >= randomQuote.length) {
          clearInterval(timer);
          setIsRecordingVoice(false);
        }
      }, 35);
      return;
    }

    const rec = new SpeechRecognition();
    rec.continuous = true;
    rec.interimResults = false;
    rec.lang = 'en-US';
    rec.onresult = (event: any) => {
      const last = event.results[event.results.length - 1];
      if (last.isFinal) {
        const text = last[0].transcript;
        setJournalText(prev => prev + (prev ? " " : "") + text);
      }
    };
    rec.onerror = (e: any) => {
      console.error(e);
      setIsRecordingVoice(false);
    };
    rec.onend = () => {
      setIsRecordingVoice(false);
    };

    rec.start();
    setRecognitionInstance(rec);
    setIsRecordingVoice(true);
  };

  const stopVoiceRecording = () => {
    if (recognitionInstance) {
      recognitionInstance.stop();
    }
    setIsRecordingVoice(false);
  };

  // exercise countdown effect
  useEffect(() => {
    if (sentryFrameCountdown === null) return;
    if (sentryFrameCountdown === 0) {
      setSentryFrameCountdown(null);
      // Stop webcam stream when done capturing
      if (stream) {
        stream.getTracks().forEach(t => t.stop());
        setStream(null);
      }
      runAIVisionPosturizer();
    } else {
      const timer = setTimeout(() => {
        setSentryFrameCountdown(prev => (prev !== null ? prev - 1 : null));
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [sentryFrameCountdown]);

  // POST Sentry Vision Drill
  const runAIVisionPosturizer = async () => {
    setIsVerifyingExercise(true);
    let mockFrameBase64 = "";
    if (canvasRef.current && videoRef.current) {
      try {
        const ctx = canvasRef.current.getContext('2d');
        if (ctx) {
          ctx.drawImage(videoRef.current, 0, 0, 320, 240);
          mockFrameBase64 = canvasRef.current.toDataURL('image/jpeg');
        }
      } catch (e) {}
    }

    try {
      const res = await fetch('/api/gemini/verify-exercise', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          exerciseType,
          videoFrameBase64: mockFrameBase64,
          weatherCondition: weatherCondition === 'rainy' ? 'heavy rain and storm' : 'sunny sky',
          raining: weatherCondition === 'rainy'
        })
      });
      const data = await res.json();
      setSentryScanOutput(data);

      const isVerified = data.success || data.status === 'SUCCESS' || (data.formScore && data.formScore >= 70);

      if (isVerified && data.formScore >= 70) {
        onLogHabit('sentry', 30, `Exercise Verified: ${data.exerciseType || exerciseType} verified with a Form Score of ${data.formScore}%! Adaptive weather bonus applied.`);
        // Award the 50 Gold specified in the Sentry Training bug fix
        onModifyStats({
          ...stats,
          gold: stats.gold + 50
        });
        // Save verification entry
        const verId = `verification-ex-${Date.now()}`;
        await saveVerificationEntry(userId, {
          id: verId,
          type: 'exercise',
          score: data.formScore,
          notes: data.feedback,
          status: 'SUCCESS',
          weatherCondition
        });
      }
    } catch (e) {
      // offline/fault fallback
      const failScore = Math.floor(Math.random() * 30) + 50; // Random score
      const isVerified = failScore >= 70;
      setSentryScanOutput({
        status: isVerified ? 'SUCCESS' : 'FAILED',
        success: isVerified,
        formScore: failScore,
        feedback: "Königsberg Sensor reports: Balance and weight distribution are uneven. Ensure spine is locked and elbows trace 90-degree vector."
      });
    } finally {
      setIsVerifyingExercise(false);
    }
  };

  // POST Mind Reflection NLP analysis
  const handleSealJournalPress = async () => {
    const entryText = journalText.trim();
    if (!entryText) return;

    setLoadingAIInsight(true);
    setMindScanOutput(null);
    try {
      const res = await fetch('/api/gemini/verify-mind', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ journalText: entryText, entryText })
      });
      const data = await res.json();
      setMindScanOutput(data);
      setAiInsight(data.feedback);

      const isExhausted = data.moodCategory === 'Stressed' || data.moodCategory === 'Fatigued' || data.mood === 'Stressed' || data.mood === 'Fatigued';
      
      const newEntry: JournalEntry = {
        id: selectedJournal?.id || `journal-${Date.now()}`,
        userId,
        entry: entryText,
        timestamp: Date.now(),
        isSealed: true
      };
      
      if (onSealJournal) {
        onSealJournal(newEntry);
      }

      onLogHabit('strategic', 1, `Scaled Strategic: Mind emotional baseline verified as ${data.moodCategory || data.mood} (Stress Score: ${data.moodScore || data.stressLevel}).`);

      // Adaptive stress triggers
      if (isExhausted) {
        if (onAddNewCustomTask) {
          await onAddNewCustomTask("Healer's Mindfulness Oasis", "MIND");
        }
        if (onAwardSpecialItem) {
          onAwardSpecialItem("focus_elixir", "Adaptive Healing triggered! Royal healer automatically loaded 'Mindfulness Oasis'");
        }
      }

      // Save verification entry
      await saveVerificationEntry(userId, {
        id: `verification-mind-${Date.now()}`,
        type: 'mind',
        score: 100 - (data.moodScore || data.stressLevel || 40),
        notes: `Mood evaluated as ${data.moodCategory || data.mood}. Feedback: ${data.feedback}`,
        status: 'SUCCESS'
      });

    } catch (e) {
      console.error(e);
    } finally {
      setLoadingAIInsight(false);
    }
  };

  // POST School Ancient OCR scanner
  const handleRunSchoolOCR = async () => {
    if (!schoolLogNotes.trim()) return;
    setIsVerifyingSchool(true);
    setSchoolScanOutput(null);
    try {
      const res = await fetch('/api/gemini/verify-school', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          notesText: schoolLogNotes,
          history: (savedJournals || []).slice(0, 5).map(j => ({ entry: j.entry, timestamp: j.timestamp }))
        })
      });
      const data = await res.json();
      setSchoolScanOutput(data);

      const isVerified = data.success || data.isVerified;

      if (isVerified) {
        onLogHabit('tactical', manualHours, `School OCR verified! Studied: ${manualHours} hours. Focus Window: ${data.productivityWindow || data.smartFocusWindow}`);
        // Save verification entry
        await saveVerificationEntry(userId, {
          id: `verification-school-${Date.now()}`,
          type: 'school',
          score: 85,
          notes: `Ancient archives transcribed perfectly: ${data.ocrText || schoolLogNotes}. Peak Focus hours analyzed as ${data.productivityWindow || data.smartFocusWindow}`,
          status: 'SUCCESS'
        });
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsVerifyingSchool(false);
    }
  };

  // POST Sleep camp hygiene coaching
  const handleVerifySleepCamp = async () => {
    setIsVerifyingSleep(true);
    setSleepScanOutput(null);
    try {
      const res = await fetch('/api/gemini/verify-sleep', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bedtime: bedtimeInput,
          lastDigitalExposure: digitalExposureInput,
          hoursRecorded: sleepHours,
          sleepHours: sleepHours,
          sunlightTime,
          sensorData
        })
      });
      const data = await res.json();
      setSleepScanOutput(data);

      if (sleepHours >= 7) {
        onLogHabit('restoration', sleepHours, `Camp Discipline Verified! Hours rested: ${sleepHours}. Sunset Alarm locks on at ${data.digitalSunsetAlarm}.`);
        // Save verification entry
        await saveVerificationEntry(userId, {
          id: `verification-sleep-${Date.now()}`,
          type: 'sleep',
          score: Math.round(data.sleepQualityScore || 85),
          notes: `Sleep coaching: ${data.hygienicFeedback || data.coachingFeedback}. Calculated Sunset Lockout: ${data.digitalSunsetAlarm}`,
          status: 'SUCCESS'
        });
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsVerifyingSleep(false);
    }
  };

  return (
    <div className="absolute inset-0 bg-[#00113a] z-[60] overflow-y-auto pt-20 pb-28 px-4 flex flex-col justify-start">
      
      {/* Dynamic Header details */}
      <div className="flex items-center justify-between mb-4 mt-2">
        <button 
          onClick={onBack}
          className="flex items-center gap-1 text-[#D4AF37] border border-[#D4AF37]/50 bg-[#002366]/40 px-3 py-1.5 rounded font-sans text-xs font-bold active:scale-95 cursor-pointer"
        >
          <span className="material-symbols-outlined text-sm">arrow_back</span>
          Citadel Board
        </button>
        <span className="text-[10px] bg-[#4E0B0B] border border-[#D4AF37]/30 px-2 py-0.5 rounded text-[#D4AF37] font-mono leading-none">
          AI Sentry Verification Console
        </span>
      </div>

      {/* --- RENDER 1: SENTRY EXERCISE DETAIL WITH VISION POSTURIZER --- */}
      {habit.id === 'sentry' && (
        <div 
          className="relative bg-[#F5F5DC] rounded-xl border-x-4 border-t-4 border-[#D4AF37] p-5 shadow-2xl min-h-[500px]"
          style={{ 
            backgroundImage: "linear-gradient(rgba(245, 245, 220, 0.93), rgba(245, 245, 220, 0.96)), url(https://lh3.googleusercontent.com/aida-public/AB6AXuBsJwrxYUP4bklpEF65qiln7-A_Rzt8HEc4xw2JYoJo8YP5jkQmQStkGc0dkd5C0BoTe45m9uJa0mnF6KuoB_tsw0oagO9EB501XH-8kWUShi5aZ422_4v5eSXPtOjUqFZbZzyQ0VFlbxytiuXHdINs-NAth3pzETSdDD31t6xSGmZZO04lJDHyYPqDYUAyvZr6xLc--JNCG72P02zZ0y5qH08_UpIw5SfwgPt9I9qNC7FLmSrjhhIXWWTy5zw5Tq5fmMKvF1Hir7Q)",
            backgroundSize: "cover",
            backgroundPosition: "center"
          }}
        >
          <div className="flex flex-col items-center text-center mb-6">
            <div className="w-20 h-20 bg-[#002366] rounded-full flex items-center justify-center border-4 border-[#D4AF37] shadow-lg mb-3">
              <span className="material-symbols-outlined text-[#D4AF37] text-4xl select-none" style={{ fontVariationSettings: "'opsz' 48, 'FILL' 1" }}>
                swords
              </span>
            </div>
            <h2 className="font-serif text-2xl font-bold text-[#002366] tracking-tight">Sentry Training</h2>
            <p className="font-sans text-[10px] text-[#002366]/70 uppercase tracking-widest font-extrabold mt-0.5">ZONE 3 - VISION INTEGRATION LAYER</p>
          </div>

          {/* Sentry Mission info */}
          <section className="mb-4 border-l-4 border-[#D4AF37] pl-4">
            <h3 className="font-serif text-[15px] font-bold text-[#002366] mb-1">Garrison Physical Discipline</h3>
            <p className="font-serif text-sm text-[#002366]/80 italic">
              "Task cards cannot be completed manually. Perform pushups or squats under the Royal Sentry scanner's watchful eye."
            </p>
          </section>

          {/* Adaptive Weather Suggestor panel */}
          <section className="mb-4">
            <div className="bg-white/90 border-2 border-[#D4AF37] p-4 rounded-lg relative overflow-hidden">
              <div className="flex justify-between items-center mb-2.5">
                <h4 className="font-serif text-xs font-extrabold text-[#002366] flex items-center gap-1">
                  <span className="material-symbols-outlined text-[#D4AF37] text-sm leading-none" style={{ fontVariationSettings: "'FILL' 1" }}>partly_cloudy_day</span>
                  Weather Adaptability suggestions
                </h4>
                <div className="flex items-center gap-1">
                  <button 
                    onClick={() => setWeatherCondition('sunny')}
                    className={`px-2 py-0.5 text-[9px] font-bold uppercase rounded transition-colors ${weatherCondition === 'sunny' ? 'bg-[#D4AF37] text-[#002366]' : 'bg-[#002366]/10 text-[#002366]/60'}`}
                  >
                    Sunny
                  </button>
                  <button 
                    onClick={() => setWeatherCondition('rainy')}
                    className={`px-2 py-0.5 text-[9px] font-bold uppercase rounded transition-colors ${weatherCondition === 'rainy' ? 'bg-red-800 text-white' : 'bg-[#002366]/10 text-[#002366]/60'}`}
                  >
                    Rainy
                  </button>
                </div>
              </div>

              <div className="text-xs text-[#002366] leading-relaxed">
                {loadingAIWorkout ? (
                  <span className="flex items-center gap-1.5 italic font-semibold">
                    <span className="material-symbols-outlined text-xs animate-spin">autorenew</span>
                    Reading fortress environmental nodes...
                  </span>
                ) : (
                  <div>
                    <span className="font-bold text-red-800 block text-[10px] uppercase tracking-wide mb-1 font-mono">
                      {weatherCondition === 'rainy' ? "⚠️ STORM ALERT: ADAPTIVE WORKOUT Suggesion ACTIVE" : "❄️ GARRISON ENVIRONMENT STABLE"}
                    </span>
                    <p className="italic font-serif">"{aiWorkout}"</p>
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Sentry Camera Simulator Panel */}
          <section className="mb-5 bg-slate-950 rounded-lg p-3 border border-slate-700 relative overflow-hidden flex flex-col items-center">
            
            {/* 16-bit futuristic radar grid layout */}
            <div className="w-full h-44 bg-[#0a0f1d] border border-slate-800 rounded relative overflow-hidden flex items-center justify-center">
              
              {stream ? (
                <video 
                  ref={videoRef} 
                  autoPlay 
                  playsInline 
                  muted 
                  className="w-full h-full object-cover rounded opacity-85"
                />
              ) : (
                <div className="text-center p-3 select-none flex flex-col items-center">
                  <span className="material-symbols-outlined text-zinc-500 text-5xl animate-pulse">videocam_off</span>
                  <p className="font-mono text-[9px] text-[#D4AF37]/80 mt-1 uppercase">Sentry Vision Scanner Off</p>
                </div>
              )}

              {/* Scanning laser visual overlays */}
              {sentryFrameCountdown !== null && (
                <div className="absolute inset-x-0 h-0.5 bg-[#10b981] animate-bounce shadow-[0_0_12px_#10b981] z-10" />
              )}

              {/* Static overlay grids representing a virtual hud */}
              <div className="absolute inset-0 border border-emerald-500/10 pointer-events-none z-10 font-mono text-[8px] p-2 text-emerald-400 flex flex-col justify-between">
                <div className="flex justify-between">
                  <span>FOV: 91.2°</span>
                  <span>MODE: SENTRY_VISION_C_14</span>
                </div>
                <div className="flex justify-between items-end">
                  <span>FPS: 30 LOCKON</span>
                  <span>SYSTEM: FULLY_OPERATIONAL</span>
                </div>
              </div>

              {/* Real time frame countdown text */}
              {sentryFrameCountdown !== null && (
                <div className="absolute inset-0 bg-black/60 z-20 flex flex-col items-center justify-center font-serif text-white">
                  <span className="material-symbols-outlined text-4xl text-[#D4AF37] animate-pulse">sensors</span>
                  <span className="text-xl font-extrabold font-mono mt-1">{sentryFrameCountdown}s</span>
                  <span className="text-[9px] uppercase tracking-widest font-mono text-zinc-300 mt-0.5">Posture scanning frame in progress...</span>
                </div>
              )}
            </div>

            {sentryVideoError && (
              <p className="text-[10px] text-yellow-400 font-mono mt-2 leading-snug">{sentryVideoError}</p>
            )}

            {/* Config selectors */}
            <div className="w-full grid grid-cols-2 gap-3 mt-4 text-xs font-mono">
              <div>
                <label className="text-slate-400 text-[10px] uppercase block mb-1">Select Drill</label>
                <select 
                  value={exerciseType} 
                  onChange={(e) => setExerciseType(e.target.value as any)}
                  className="w-full bg-[#0d1424] text-white border border-slate-700 rounded p-1.5 outline-none font-bold capitalize"
                >
                  <option value="pushups">Garrison Pushups</option>
                  <option value="squats">Shield Squats</option>
                </select>
              </div>
              <div className="flex flex-col justify-end">
                <button 
                  onClick={startCamera}
                  disabled={sentryFrameCountdown !== null || isVerifyingExercise}
                  className="w-full h-9 bg-red-800 text-white font-sans font-bold text-[10px] tracking-widest uppercase hover:bg-red-700 active:scale-95 disabled:opacity-40 rounded transition-all cursor-pointer shadow border border-[#ba1a1a]"
                >
                  {sentryFrameCountdown !== null ? "LOCKING FRAME" : "START POSTURE SCAN"}
                </button>
              </div>
            </div>
            
            {/* Hidden canvas for video captures */}
            <canvas ref={canvasRef} width={320} height={240} className="hidden" />
          </section>

          {/* AI scan outputs */}
          {isVerifyingExercise && (
            <div className="bg-white/80 p-4 border border-[#D4AF37] text-center rounded-lg text-xs text-[#002366] font-sans font-bold mt-2">
              <span className="material-symbols-outlined animate-spin text-lg mb-1 block">refresh</span>
              Sentry AI examining skeletal posture joints. Stand straight...
            </div>
          )}

          {sentryScanOutput && (
            <section className={`rounded-xl border-2 p-4 shadow-md font-sans text-xs mt-3 relative overflow-hidden ${
              sentryScanOutput.formScore >= 70 
                ? 'bg-emerald-950/15 border-[#10b981]' 
                : 'bg-red-950/15 border-red-800'
            }`}>
              {/* Prestigious 'Repelled' green wax seal */}
              {sentryScanOutput.formScore >= 70 && (
                <div className="absolute right-3 top-3 rotate-12 z-10 animate-fade-in animate-duration-300 pointer-events-none select-none flex flex-col items-center">
                  <div className="w-14 h-14 bg-emerald-700 rounded-full border-4 border-dashed border-emerald-400 p-1 shadow-md flex items-center justify-center text-center">
                    <span className="text-[10px] uppercase font-serif font-black text-emerald-100 leading-tight tracking-tighter">
                      REPELLED
                    </span>
                  </div>
                  <span className="text-[7px] font-mono text-emerald-500 font-extrabold uppercase mt-1 tracking-widest bg-emerald-950/85 px-1 rounded">
                    WAX SEAL ACTIVE
                  </span>
                </div>
              )}

              <div className="flex items-center gap-2 mb-2 pr-16">
                <span className={`material-symbols-outlined font-extrabold ${
                  sentryScanOutput.formScore >= 70 ? 'text-[#10b981]' : 'text-red-500'
                }`}>
                  {sentryScanOutput.formScore >= 70 ? 'verified' : 'cancel'}
                </span>
                <span className="font-serif text-sm font-bold uppercase text-[#002366]">
                  Skeletal Analysis Output: <strong className={sentryScanOutput.formScore >= 70 ? 'text-emerald-700' : 'text-red-700'}>{sentryScanOutput.formScore >= 70 ? 'APPROVED' : 'REJECTED'}</strong>
                </span>
              </div>
              
              <div className="mb-2 pr-16">
                <div className="flex justify-between items-center text-[11px] font-bold text-[#002366] mb-1">
                  <span>AI Form Score</span>
                  <span>{sentryScanOutput.formScore} / 100</span>
                </div>
                <div className="h-2 w-full bg-[#002366]/10 rounded-full overflow-hidden">
                  <div 
                    className={`h-full transition-all duration-300 ${sentryScanOutput.formScore >= 70 ? 'bg-emerald-600' : 'bg-red-700'}`}
                    style={{ width: `${sentryScanOutput.formScore}%` }}
                  />
                </div>
              </div>

              <div className="border-t border-[#002366]/10 pt-2 font-serif font-semibold text-[#002366]">
                <p className="leading-relaxed italic">
                  "{sentryScanOutput.feedback}"
                </p>
                {sentryScanOutput.suggestion && (
                  <p className="text-[10px] mt-1.5 text-slate-600 leading-snug">
                    <strong className="text-red-800 uppercase text-[9px] block">Weather Tactical Directive:</strong>
                    {sentryScanOutput.suggestion}
                  </p>
                )}
              </div>
            </section>
          )}

          {/* Quick slider manual logging details warning */}
          <div className="bg-red-100 border border-red-200 text-red-900 rounded-lg p-2.5 text-[10px] text-center font-sans font-bold leading-normal mt-4">
            🔒 CLOUDSYNC CORE SECURITY SHIELD: Manual Logs bypassing the AI Posture Tracker will NOT reward daily Combat XP and is gated off!
          </div>
        </div>
      )}

      {/* --- RENDER 2: TACTICAL RESEARCH ARCHIVE OCR (SCHOOL) --- */}
      {habit.id === 'tactical' && (
        <div 
          className="relative bg-[#F5F5DC] rounded-xl border-x-4 border-t-4 border-[#D4AF37] p-5 shadow-2xl min-h-[500px]"
          style={{ 
            backgroundImage: "linear-gradient(rgba(245, 245, 220, 0.93), rgba(245, 245, 220, 0.96)), url(https://lh3.googleusercontent.com/aida-public/AB6AXuBsJwrxYUP4bklpEF65qiln7-A_Rzt8HEc4xw2JYoJo8YP5jkQmQStkGc0dkd5C0BoTe45m9uJa0mnF6KuoB_tsw0oagO9EB501XH-8kWUShi5aZ422_4v5eSXPtOjUqFZbZzyQ0VFlbxytiuXHdINs-NAth3pzETSdDD31t6xSGmZZO04lJDHyYPqDYUAyvZr6xLc--JNCG72P02zZ0y5qH08_UpIw5SfwgPt9I9qNC7FLmSrjhhIXWWTy5zw5Tq5fmMKvF1Hir7Q)",
            backgroundSize: "cover",
            backgroundPosition: "center"
          }}
        >
          <div className="flex flex-col items-center text-center mb-5">
            <div className="w-18 h-18 bg-[#4E0B0B] rounded-full flex items-center justify-center border-4 border-[#D4AF37] shadow-lg mb-3">
              <span className="material-symbols-outlined text-[#D4AF37] text-3.5xl select-none" style={{ fontVariationSettings: "'FILL' 1" }}>
                menu_book
              </span>
            </div>
            <h2 className="font-serif text-2xl font-bold text-[#002366] tracking-tight">Tactical Research</h2>
            <p className="font-sans text-[10px] text-[#002366]/70 uppercase tracking-widest font-extrabold mt-0.5">ZONE 3 - VISION & ARCHIVE OCR LAYER</p>
          </div>

          <section className="mb-4 text-center">
            <p className="font-serif text-sm text-[#002366] px-2 italic leading-relaxed">
              "Transcribe the handwritten ancient castle research scrolls to calculate the AI Optimal Study focus window."
            </p>
          </section>

          {/* Productivity window indicator */}
          <section className="mb-4 bg-amber-500/10 border-2 border-dashed border-[#D4AF37] p-3 rounded-lg text-xs leading-normal">
            <div className="flex items-center gap-1.5 font-bold text-[#002366] mb-1 font-serif text-[13px]">
              <span className="material-symbols-outlined text-[#D4AF37] text-sm select-none" style={{ fontVariationSettings: "'FILL' 1" }}>stars</span>
              AI Smart Timing analysis
            </div>
            <p className="font-sans text-[#002366] font-semibold">
              Based on historic archive logging speed, your peak productivity windows is evaluated to be: <strong className="text-red-800">4:00 PM – 6:00 PM</strong>. Completing study during this hour grants extra guild tokens!
            </p>
          </section>

          {/* Scroll notes inputs or file uploading */}
          <section className="mb-4 bg-white/40 p-4 rounded border border-[#002366]/10">
            <label className="block text-xs font-bold text-[#002366] mb-1 uppercase font-mono tracking-tight">
              Type or paste handwritten study notes to OCR scan:
            </label>
            <textarea 
              value={schoolLogNotes}
              onChange={(e) => setSchoolLogNotes(e.target.value)}
              placeholder="e.g., Tactical formation: Grenadiers require 3.5 seconds fire rate. Golem has 150 total defenses. Review completed at 3 PM."
              rows={4}
              className="w-full bg-white/85 text-[#002366] font-serif border border-zinc-300 rounded p-2.5 outline-none resize-none text-sm placeholder:opacity-50"
            />
            
            <div className="flex gap-2 items-center justify-between mt-3 text-xs font-sans">
              <div className="flex items-center gap-1.5 text-slate-600">
                <span>Select intensity:</span>
                <select 
                  value={manualHours}
                  onChange={(e) => setManualHours(Number(e.target.value))}
                  className="bg-white/80 border text-[#00113a] font-bold rounded p-1 outline-none font-mono"
                >
                  <option value={0.5}>0.5 hrs</option>
                  <option value={1.0}>1.0 hrs</option>
                  <option value={1.5}>1.5 hrs</option>
                  <option value={2.0}>2.0 hrs</option>
                </select>
              </div>

              <button 
                onClick={handleRunSchoolOCR}
                disabled={isVerifyingSchool || !schoolLogNotes.trim()}
                className="bg-[#002366] hover:bg-[#00113a] disabled:opacity-40 cursor-pointer active:scale-95 text-white text-[10px] tracking-widest font-bold font-sans uppercase py-2 px-4 shadow rounded flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-xs select-none">document_scanner</span>
                RUN ANCIENT OCR SCAN
              </button>
            </div>
          </section>

          {/* OCR Result presentation scroll layout */}
          {isVerifyingSchool && (
            <div className="bg-white/80 p-3 border-2 border-dotted border-[#D4AF37] text-center rounded-lg text-xs italic text-[#002366] font-sans font-bold">
              <span className="material-symbols-outlined animate-spin text-lg mb-1 block">hourglass</span>
              OCR intelligence translating ancient spell scrolls...
            </div>
          )}

          {schoolScanOutput && (
            <section className="bg-amber-500/10 border-2 border-[#D4AF37] p-4 rounded-xl shadow-inner font-sans text-xs flex flex-col gap-2 leading-relaxed">
              <div className="flex items-center gap-1.5 border-b border-[#002366]/10 pb-1.5 text-[#002366] font-serif text-[14px] font-bold">
                <span className="material-symbols-outlined text-sm select-none">history_edu</span>
                OCR TRANSLATION LOG
              </div>
              <p className="font-mono text-[11px] font-bold text-red-800 flex justify-between items-center">
                <span>Is Verified Notes: <strong className="uppercase">{(schoolScanOutput.isVerified || schoolScanOutput.success) ? "TRUE" : "FALSE"}</strong></span>
                <span>Detected Topics: {schoolScanOutput.extractedTopics?.join(", ") || "Tactical History"}</span>
              </p>
              <div className="bg-white/70 p-2 border rounded font-serif italic text-[#0a0f1d] text-sm">
                "{schoolScanOutput.ocrText || "Notes processed manually/autonomously."}"
              </div>
              <p className="font-serif">
                <span className="font-bold underline block mb-1">AI Smart Window Analysis:</span>
                {schoolScanOutput.feedback}
              </p>
              <div className="bg-[#002366] p-2.5 text-yellow-400 font-mono text-[10px] text-center rounded flex flex-col gap-1">
                <div>🚀 PEAK FOCUS SLOT LOCKON: {schoolScanOutput.productivityWindow || schoolScanOutput.smartFocusWindow}</div>
              </div>

              {schoolScanOutput.prussianPushNotification && (
                <div className="bg-red-950 text-yellow-300 border border-[#D4AF37] rounded-lg p-3 relative overflow-hidden font-mono text-[10px] shadow-lg animate-pulse mt-1">
                  <div className="flex items-center gap-1.5 text-[8px] bg-red-800 text-white px-1.5 py-0.5 rounded font-extrabold tracking-widest uppercase w-max mb-2">
                    <span className="material-symbols-outlined text-[8px] select-none animate-bounce">notifications_active</span>
                    Simulated Prussian Push Notification (30 mins before)
                  </div>
                  <strong className="text-red-400 block border-b border-red-900 pb-1 uppercase tracking-wide">⚔️ Feldwebel Sergeant Alert:</strong>
                  <p className="mt-1 leading-normal italic text-slate-100">"{schoolScanOutput.prussianPushNotification}"</p>
                </div>
              )}
            </section>
          )}

          <div className="flex flex-col gap-3 mt-4">
            <button 
              onClick={() => {
                if (isStudying) {
                  const hrs = Number((studyMins / 60).toFixed(1));
                  if (hrs > 0) {
                    onLogHabit('tactical', hrs, `Deep study micro review for ${studyMins} minutes done.`);
                  }
                  setIsStudying(false);
                  setStudyMins(0);
                } else {
                  setIsStudying(true);
                }
              }}
              className="w-full h-11 bg-[#D4AF37] text-[#002366] font-serif text-xs font-bold uppercase tracking-widest border border-[#D4AF37] hover:opacity-90 active:scale-[0.98] transition-transform flex items-center justify-center gap-1.5 shadow"
            >
              <span className="material-symbols-outlined text-sm">hourglass_empty</span>
              {isStudying ? "STOP STUDY CLOCK" : "START STUDY CLOCK (1s = 1m)"}
            </button>
          </div>
        </div>
      )}

      {/* --- RENDER 3: RESTORATION CAMP DISCIPLINE SLEEP OPTIMISATION --- */}
      {habit.id === 'restoration' && (
        <div 
          className="relative bg-[#00113a] rounded-xl border-2 border-[#D4AF37] p-5 shadow-2xl min-h-[500px] text-slate-200"
          style={{ backgroundImage: "radial-gradient(circle at 20% 30%, rgba(212, 175, 55, 0.05) 0%, transparent 10%), radial-gradient(circle at 80% 70%, rgba(212, 175, 55, 0.05) 0%, transparent 10%)" }}
        >
          <section className="relative pt-6 pb-2 text-center mb-4 flex flex-col items-center">
            <span 
              className="material-symbols-outlined text-[64px] text-[#D4AF37] select-none"
              style={{ fontVariationSettings: "'FILL' 1" }}
            >
              dark_mode
            </span>
            <h2 className="font-serif text-2xl font-bold text-[#D4AF37] uppercase tracking-widest mt-2">Restoration</h2>
            <p className="font-sans text-[10px] text-zinc-400 uppercase tracking-widest font-extrabold mt-0.5">ZONE 3 - SLEEP HYGIENE LOCKOUTS</p>
          </section>

          <section className="mb-4 bg-[#002366]/40 p-3.5 border border-[#D4AF37]/20 rounded-md text-xs leading-normal">
            <p className="font-serif italic text-zinc-300">
              "The Midnight Nightcrawler steals 10 HP from kingdom defenses if rest is not verified. AI sunset curves lockout screen glare."
            </p>
          </section>

          {/* Sleep coaching metrics panel inputs */}
          <section className="grid grid-cols-2 gap-3 mb-4 bg-[#002366]/50 p-3 border border-slate-700 text-xs rounded">
            <div>
              <label className="text-[10px] text-slate-400 font-mono block mb-1">Bedtime Target</label>
              <input 
                type="time" 
                value={bedtimeInput} 
                onChange={(e) => setBedtimeInput(e.target.value)} 
                className="w-full bg-[#0d1424] text-white border border-slate-700 rounded p-1 font-mono outline-none"
              />
            </div>
            <div>
              <label className="text-[10px] text-slate-400 font-mono block mb-1">Sunset Curfew</label>
              <input 
                type="time" 
                value={digitalExposureInput} 
                onChange={(e) => setDigitalExposureInput(e.target.value)} 
                className="w-full bg-[#0d1424] text-white border border-slate-700 rounded p-1 font-mono outline-none"
              />
            </div>

            <div>
              <label className="text-[10px] text-yellow-400 font-mono block mb-1">🌅 Morning Sunlight</label>
              <input 
                type="time" 
                value={sunlightTime} 
                onChange={(e) => setSunlightTime(e.target.value)} 
                className="w-full bg-[#0d1424] text-white border border-slate-700 rounded p-1 font-mono outline-none"
              />
            </div>
            <div>
              <label className="text-[10px] text-slate-400 font-mono block mb-1">📊 Accelerometer Rest</label>
              <select
                value={sensorData}
                onChange={(e) => setSensorData(e.target.value)}
                className="w-full bg-[#0d1424] text-white border border-slate-700 rounded p-1 font-mono outline-none text-[10px]"
              >
                <option value="96% still rest, 0.05G average motion">Excellent (0.05G - Steady)</option>
                <option value="92% still rest, 0.09G average motion">Good (0.09G - Calm)</option>
                <option value="84% still rest, 0.15G average motion">Restless (0.15G - Light Movement)</option>
                <option value="71% still rest, 0.28G average motion">Tossing (0.28G - Heavy Movement)</option>
              </select>
            </div>

            <div className="col-span-2 pt-2 border-t border-slate-800">
              <label className="text-[10px] text-slate-400 font-mono block mb-1 flex justify-between">
                <span>Rested Hours</span>
                <span className="font-bold text-[#D4AF37] font-mono">{sleepHours} Hrs</span>
              </label>
              <input 
                type="range"
                min={4}
                max={12}
                step={0.5}
                value={sleepHours}
                onChange={(e) => setSleepHours(Number(e.target.value))}
                className="w-full accent-[#D4AF37]"
              />
            </div>
          </section>

          <button 
            disabled={isVerifyingSleep}
            onClick={handleVerifySleepCamp}
            className="w-full h-11 bg-[#D4AF37] hover:opacity-95 text-[#002366] font-serif font-extrabold text-xs tracking-wider uppercase flex items-center justify-center gap-1.5 shadow select-none active:scale-95 cursor-pointer"
          >
            <span className="material-symbols-outlined text-sm select-none">alarm_on</span>
            {isVerifyingSleep ? "CALCULATING SUNSET..." : "CALCULATE CURFEW & COACH SLEEP"}
          </button>

          {/* Sleep optimization evaluations output */}
          {sleepScanOutput && (
            <section className="bg-[#002366]/80 p-4 border-2 border-dashed border-[#D4AF37] rounded-xl text-xs flex flex-col gap-2 mt-4 text-slate-200">
              <div className="flex items-center gap-1.5 border-b border-[#D4AF37]/20 pb-2 text-[#D4AF37] font-serif text-[13px] font-bold">
                <span className="material-symbols-outlined text-sm select-none" style={{ fontVariationSettings: "'FILL' 1" }}>bedtime</span>
                AI RESTORE REPORT
              </div>
              
              <div className="grid grid-cols-2 gap-2 text-center text-[11px] font-mono mb-2">
                <div className="bg-slate-900/50 p-1.5 rounded border border-slate-800">
                  <span className="text-[9px] text-[#D4AF37]/80 block font-sans">HYGIENE SCORE</span>
                  <span className="font-bold text-sm text-[#10b981]">{sleepScanOutput.sleepQualityScore} / 100</span>
                </div>
                <div className="bg-slate-900/50 p-1.5 rounded border border-slate-800">
                  <span className="text-[9px] text-[#D4AF37]/80 block font-sans">SLEEP REGISTERED</span>
                  <span className="font-bold text-sm text-[#10b981]">{sleepScanOutput.hoursRest} Hours</span>
                </div>
              </div>

              <div className="bg-black/40 p-2.5 rounded border border-red-900 text-yellow-400 font-mono text-[10px] text-center [text-shadow:0_1px_2px_black]">
               ⏰ APPLIED DIGITAL SUNSET ALARM: {sleepScanOutput.digitalSunsetAlarm}
              </div>

              <div className="border-t border-[#D4AF37]/15 pt-2 italic text-zinc-300 font-serif leading-relaxed">
                <span className="text-[#D4AF37] font-semibold text-[11px] block not-italic uppercase font-sans tracking-widest mb-1">Camp Sergeant Advice:</span>
                "{sleepScanOutput.hygienicFeedback}"
              </div>

              <p className="font-mono text-[9px] text-red-400 text-center uppercase tracking-wider mt-2 border-t border-[#D4AF37]/15 pt-2">
                {sleepScanOutput.threatAssessment}
              </p>
            </section>
          )}
        </div>
      )}

      {/* --- RENDER 4: STRATEGIC CLARITY SPEECH JOURNALING VIEW (MIND) --- */}
      {habit.id === 'strategic' && (
        <div 
          className="relative bg-[#F5F5DC] rounded-xl border-2 border-[#D4AF37] p-5 shadow-2xl min-h-[500px]"
          style={{ 
            backgroundImage: "linear-gradient(rgba(245, 245, 220, 0.93), rgba(245, 245, 220, 0.96)), url(https://lh3.googleusercontent.com/aida-public/AB6AXuBsJwrxYUP4bklpEF65qiln7-A_Rzt8HEc4xw2JYoJo8YP5jkQmQStkGc0dkd5C0BoTe45m9uJa0mnF6KuoB_tsw0oagO9EB501XH-8kWUShi5aZ422_4v5eSXPtOjUqFZbZzyQ0VFlbxytiuXHdINs-NAth3pzETSdDD31t6xSGmZZO04lJDHyYPqDYUAyvZr6xLc--JNCG72P02zZ0y5qH08_UpIw5SfwgPt9I9qNC7FLmSrjhhIXWWTy5zw5Tq5fmMKvF1Hir7Q)",
            backgroundSize: "cover",
            backgroundPosition: "center"
          }}
        >
          <section className="mb-4 text-center">
            <div className="inline-flex items-center justify-center w-12 h-12 bg-[#002366]/10 rounded-full mb-1">
              <span className="material-symbols-outlined text-[#002366] text-3xl select-none">lightbulb</span>
            </div>
            <h1 className="font-serif text-2xl font-bold text-[#002366] tracking-tight">Strategic Clarity</h1>
            <p className="font-sans text-[10px] text-[#002366]/70 uppercase tracking-widest font-extrabold mt-0.5">ZONE 3 - SPEECH RECOGNISER & NLP PATTERNS</p>
          </section>

          <div className="flex justify-center items-center gap-2 mb-4">
            <div className="h-[1px] flex-1 bg-[#D4AF37]/50" />
            <span className="material-symbols-outlined text-[#D4AF37] text-sm shrink-0 select-none">history_edu</span>
            <div className="h-[1px] flex-1 bg-[#D4AF37]/50" />
          </div>

          <section className="mb-5 relative">
            <textarea 
              value={journalText}
              onChange={(e) => setJournalText(e.target.value)}
              className="w-full bg-transparent border-0 focus:ring-0 text-[#002366] font-serif text-[15px] resize-none leading-loose outline-none" 
              placeholder="Reflect on your daily challenges and thoughts first. Use coordinates or words..."
              rows={8}
              style={{
                backgroundImage: "linear-gradient(transparent, transparent 27px, #d1d1b3 27px)",
                backgroundSize: "100% 28px",
                lineHeight: "28px"
              }}
            />

            {/* Speacking voice transcribing tools */}
            <div className="absolute bottom-2.5 right-2.5 flex items-center gap-2">
              <button 
                type="button"
                onClick={isRecordingVoice ? stopVoiceRecording : startVoiceRecording}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-[10px] uppercase font-bold font-sans cursor-pointer transition-all shadow ${
                  isRecordingVoice 
                    ? 'bg-red-800 text-white border-red-950 animate-pulse' 
                    : 'bg-[#002366] hover:bg-[#00113a] border-slate-700 text-white'
                }`}
              >
                <span className="material-symbols-outlined text-xs">mic</span>
                {isRecordingVoice ? "VOICE CAPTURING..." : "VOICE DICTATION"}
              </button>
            </div>
          </section>

          {/* AI scan outputs */}
          {mindScanOutput && (
            <section className="bg-amber-500/10 border-2 border-[#D4AF37] rounded-xl p-4 shadow-sm text-xs leading-relaxed mt-2 text-[#002366] flex flex-col gap-2">
              <div className="flex items-center gap-2 border-b border-[#002366]/10 pb-1.5">
                <span className="material-symbols-outlined font-bold text-[#D4AF37]" style={{ fontVariationSettings: "'FILL' 1" }}>stars</span>
                <span className="font-serif text-[13px] font-extrabold uppercase">COGNITIVE EMOTIONAL EVALUATION</span>
              </div>
              <p className="font-mono text-[11px] font-bold">
                Emotional Outcome: <strong className={`uppercase ${
                  mindScanOutput.moodCategory === 'Stressed' || mindScanOutput.moodCategory === 'Fatigued' ? 'text-red-700' : 'text-emerald-700'
                }`}>{mindScanOutput.moodCategory}</strong>
              </p>
              <div className="bg-white/80 p-2 rounded border border-zinc-200">
                <div className="flex justify-between items-center text-[10px] font-bold mb-1">
                  <span>Psychological Tension Scale</span>
                  <span>{mindScanOutput.moodScore} %</span>
                </div>
                <div className="h-2 w-full bg-[#002366]/15 rounded-full overflow-hidden">
                  <div 
                    className={`h-full ${mindScanOutput.moodCategory === 'Stressed' || mindScanOutput.moodCategory === 'Fatigued' ? 'bg-red-700' : 'bg-emerald-600'}`}
                    style={{ width: `${mindScanOutput.moodScore}%` }}
                  />
                </div>
              </div>

              {(mindScanOutput.moodCategory === 'Stressed' || mindScanOutput.moodCategory === 'Fatigued') && (
                <div className="bg-red-100 border border-red-300 p-2.5 rounded text-bold text-[10px] font-sans text-red-800 leading-normal select-none">
                  ⚔️ HEALER SHIELD TRIGGERED: Cognitive stress levels surpass optimal bounds! Special focus restoration has been unlocked. Added <strong>"Healer's Mindfulness Oasis"</strong> to castle tasks and awarded <strong>+1 Focus Elixir</strong>!
                </div>
              )}
            </section>
          )}

          {/* Action button: Red stamp wax seal */}
          <div className="flex flex-col items-center gap-1 mb-2 mt-4">
            <button 
              disabled={loadingAIInsight || !journalText.trim()}
              onClick={handleSealJournalPress}
              className={`w-20 h-20 rounded-full flex flex-col items-center justify-center active:scale-95 transition-transform duration-100 ease-in-out cursor-pointer shadow-lg border-4 border-[#4E0B0B]/20 ${
                loadingAIInsight ? 'bg-slate-700/80 animate-pulse' : 'bg-gradient-to-br from-[#ff4d4d] to-[#800000] hover:ring-2 hover:ring-[#D4AF37]'
              }`}
              style={{ boxShadow: "0 4px 8px rgba(0,0,0,0.4), inset -2px -2px 4px rgba(0,0,0,0.3)" }}
              aria-label="Seal Strategic Journal Entry"
            >
              {loadingAIInsight ? (
                <span className="material-symbols-outlined text-white animate-spin text-2xl">autorenew</span>
              ) : (
                <>
                  <span className="material-symbols-outlined text-white text-2xl select-none">fingerprint</span>
                  <span className="text-[9px] uppercase font-bold text-white tracking-widest mt-0.5">Seal</span>
                </>
              )}
            </button>
            <p className="text-[10px] font-sans font-bold uppercase text-[#002366]/80 mt-1 select-none">Seal Journal</p>
          </div>
        </div>
      )}

      {/* --- RENDER 5: COGNITIVE / CUSTOM CASTLE DIRECTIVE DETAIL --- */}
      {!['sentry', 'strategic', 'tactical', 'restoration'].includes(habit.id) && (
        <div 
          className="relative bg-[#F5F5DC] rounded-xl border-x-4 border-t-4 border-[#D4AF37] p-5 shadow-2xl min-h-[500px]"
          style={{ 
            backgroundImage: "linear-gradient(rgba(245, 245, 220, 0.93), rgba(245, 245, 220, 0.96)), url(https://lh3.googleusercontent.com/aida-public/AB6AXuBsJwrxYUP4bklpEF65qiln7-A_Rzt8HEc4xw2JYoJo8YP5jkQmQStkGc0dkd5C0BoTe45m9uJa0mnF6KuoB_tsw0oagO9EB501XH-8kWUShi5aZ422_4v5eSXPtOjUqFZbZzyQ0VFlbxytiuXHdINs-NAth3pzETSdDD31t6xSGmZZO04lJDHyYPqDYUAyvZr6xLc--JNCG72P02zZ0y5qH08_UpIw5SfwgPt9I9qNC7FLmSrjhhIXWWTy5zw5Tq5fmMKvF1Hir7Q)",
            backgroundSize: "cover",
            backgroundPosition: "center"
          }}
        >
          {/* Header */}
          <div className="flex flex-col items-center text-center mb-6">
            <div className="w-18 h-18 bg-[#002366] rounded-full flex items-center justify-center border-4 border-[#D4AF37] shadow-lg mb-3 shrink-0">
              <span className="material-symbols-outlined text-[#D4AF37] text-3xl select-none">
                gavel
              </span>
            </div>
            <h2 className="font-serif text-2xl font-bold text-[#002366] tracking-tight leading-snug">{habit.title}</h2>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#002366]/10 rounded-full border border-[#002366]/30 mt-2">
              <span className="font-sans text-[11px] font-bold text-[#002366] uppercase tracking-wider font-extrabold pb-0.5">Castle Directive</span>
            </div>
          </div>

          {/* Mission */}
          <section className="mb-6 border-l-4 border-[#D4AF37] pl-4">
            <h3 className="font-serif text-[16px] font-bold text-[#002366] mb-1">Target Action</h3>
            <p className="font-serif text-sm text-[#002366]/80 italic leading-relaxed">
              "{habit.description}"
            </p>
          </section>

          {/* Slider info */}
          <section className="mb-6 p-4 rounded-lg bg-[#002366]/5 border border-[#002366]/10 flex flex-col gap-2">
            <div className="flex justify-between items-center text-xs text-[#002366] font-bold">
              <span>Duty Log Increment:</span>
              <span className="font-mono bg-[#002366] text-[#D4AF37] px-2 py-0.5 rounded">{customLogQty} Hours</span>
            </div>
            <input 
              type="range"
              min={0.5}
              max={habit.targetAmount}
              step={0.5}
              value={customLogQty}
              onChange={(e) => setCustomLogQty(Number(e.target.value))}
              className="w-full accent-[#002366] mt-1"
            />
          </section>

          {/* Progress bar */}
          <div className="mb-6">
            <div className="flex justify-between items-end mb-2 text-xs text-[#002366]">
              <span className="font-bold">Progress to Goal:</span>
              <span className="font-mono font-bold">{habit.loggedAmount.toFixed(1)} / {habit.targetAmount.toFixed(1)} hrs</span>
            </div>
            <div className="h-4 w-full bg-[#002366]/10 rounded-full overflow-hidden border border-[#002366]/20 p-0.5">
              <div 
                className="h-full bg-[#D4AF37] rounded-full transition-all duration-350" 
                style={{ width: `${Math.min(100, (habit.loggedAmount / habit.targetAmount) * 100)}%` }}
              />
            </div>
          </div>

          <button 
            onClick={() => {
              onLogHabit(habit.id, customLogQty, `Logged ${customLogQty} hours towards ${habit.title}`);
              onBack();
            }}
            className="w-full h-12 bg-[#D4AF37] text-[#002366] font-serif font-extrabold text-xs uppercase tracking-wider py-2.5 rounded-lg border-b-4 border-r-4 border-[#002366] active:border-b-0 active:border-r-0 active:translate-y-1 active:translate-x-1 flex items-center justify-center gap-2 cursor-pointer shadow-md"
          >
            <span className="material-symbols-outlined text-sm">edit_calendar</span>
            Log Custom Progress
          </button>
        </div>
      )}

    </div>
  );
}
