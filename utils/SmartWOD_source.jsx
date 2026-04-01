import { useState, useEffect, useRef, useCallback } from "react";

// ─── Exercise Library ────────────────────────────────────────────────────────
const EXERCISE_LIBRARY = [
  { id: "pushups",      name: "Push-Ups",        defaultReps: 10, muscle: "Chest / Triceps",    emoji: "💪" },
  { id: "squats",       name: "Squats",           defaultReps: 15, muscle: "Legs / Glutes",      emoji: "🦵" },
  { id: "situps",       name: "Sit-Ups",          defaultReps: 12, muscle: "Core / Abs",         emoji: "🧘" },
  { id: "burpees",      name: "Burpees",          defaultReps: 6,  muscle: "Full Body",          emoji: "🔥" },
  { id: "lunges",       name: "Lunges",           defaultReps: 10, muscle: "Legs / Glutes",      emoji: "🏃" },
  { id: "pullups",      name: "Pull-Ups",         defaultReps: 5,  muscle: "Back / Biceps",      emoji: "🏋️" },
  { id: "jumpjacks",    name: "Jumping Jacks",    defaultReps: 20, muscle: "Cardio / Full Body", emoji: "⭐" },
  { id: "plank",        name: "Plank Hold",       defaultReps: 30, muscle: "Core / Shoulders",   emoji: "🧱", isTime: true },
  { id: "mountaincl",  name: "Mountain Climbers", defaultReps: 20, muscle: "Core / Cardio",      emoji: "⛰️" },
  { id: "dips",         name: "Dips",             defaultReps: 8,  muscle: "Triceps / Chest",    emoji: "🔻" },
  { id: "jumpknees",   name: "High Knees",        defaultReps: 30, muscle: "Cardio / Core",      emoji: "🦴" },
  { id: "hipbridge",   name: "Hip Bridges",       defaultReps: 15, muscle: "Glutes / Lower Back",emoji: "🌉" },
];

// ─── Utilities ───────────────────────────────────────────────────────────────
const pad = (n) => String(n).padStart(2, "0");
const today = () => new Date().toISOString().split("T")[0];
const dayOfYear = () => {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 0);
  return Math.floor((now - start) / 86400000);
};
const getTodayExercise = () => EXERCISE_LIBRARY[dayOfYear() % EXERCISE_LIBRARY.length];

// ─── Audio ───────────────────────────────────────────────────────────────────
function createBeep(ctx, freq = 880, duration = 0.15, gain = 0.4) {
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.connect(g);
  g.connect(ctx.destination);
  osc.frequency.value = freq;
  g.gain.setValueAtTime(gain, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
  osc.start(ctx.currentTime);
  osc.stop(ctx.currentTime + duration);
}

function playStartBeep(ctx) {
  createBeep(ctx, 660, 0.1, 0.3);
  setTimeout(() => createBeep(ctx, 880, 0.2, 0.5), 120);
}
function playIntervalBeep(ctx) {
  createBeep(ctx, 1100, 0.25, 0.6);
}
function playCountdownBeep(ctx) {
  createBeep(ctx, 440, 0.1, 0.3);
}
function playDoneBeep(ctx) {
  [0, 150, 300, 500].forEach((delay, i) => {
    setTimeout(() => createBeep(ctx, [880, 1100, 1320, 1760][i], 0.3, 0.5), delay);
  });
}

// ─── STORAGE ─────────────────────────────────────────────────────────────────
const STORAGE_KEY = "wod_1in10_history";
const loadHistory = () => {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); } catch { return []; }
};
const saveHistory = (h) => {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(h.slice(-60))); } catch {}
};

// ─── SCREENS ─────────────────────────────────────────────────────────────────
const SCREEN = { SETUP: "setup", ACTIVE: "active", DONE: "done", HISTORY: "history" };

// ─────────────────────────────────────────────────────────────────────────────
export default function App() {
  // ── Config state ────────────────────────────────────────────────────────
  const [exercise, setExercise]         = useState(getTodayExercise());
  const [reps, setReps]                 = useState(getTodayExercise().defaultReps);
  const [rounds, setRounds]             = useState(10);
  const [intervalSec, setIntervalSec]   = useState(60);
  const [screen, setScreen]             = useState(SCREEN.SETUP);

  // ── Timer state ─────────────────────────────────────────────────────────
  const [currentRound, setCurrentRound] = useState(1);
  const [secondsLeft, setSecondsLeft]   = useState(intervalSec);
  const [phase, setPhase]               = useState("GO"); // GO | REST | COUNTDOWN
  const [isPaused, setIsPaused]         = useState(false);
  const [completedRounds, setCompletedRounds] = useState([]);

  // ── History ─────────────────────────────────────────────────────────────
  const [history, setHistory]           = useState(loadHistory);
  const [historyFilter, setHistoryFilter] = useState("all");

  // ── Refs ────────────────────────────────────────────────────────────────
  const tickRef   = useRef(null);
  const audioRef  = useRef(null);
  const startTime = useRef(null);

  const getAudioCtx = useCallback(() => {
    if (!audioRef.current) {
      audioRef.current = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioRef.current.state === "suspended") audioRef.current.resume();
    return audioRef.current;
  }, []);

  // ── Change exercise → reset reps default ────────────────────────────────
  useEffect(() => { setReps(exercise.defaultReps); }, [exercise]);

  // ── Core timer tick ─────────────────────────────────────────────────────
  useEffect(() => {
    if (screen !== SCREEN.ACTIVE || isPaused) return;
    tickRef.current = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 3 && prev > 1) playCountdownBeep(getAudioCtx());
        if (prev > 1) return prev - 1;

        // Interval complete
        setCurrentRound((r) => {
          const next = r + 1;
          setCompletedRounds((cr) => [...cr, { round: r, ts: Date.now() }]);
          if (next > rounds) {
            // Workout done
            clearInterval(tickRef.current);
            playDoneBeep(getAudioCtx());
            const entry = {
              date: today(),
              exercise: exercise.name,
              reps,
              rounds,
              intervalSec,
              duration: Math.round((Date.now() - startTime.current) / 1000),
            };
            setHistory((h) => {
              const updated = [entry, ...h];
              saveHistory(updated);
              return updated;
            });
            setTimeout(() => setScreen(SCREEN.DONE), 800);
            return r;
          }
          playIntervalBeep(getAudioCtx());
          return next;
        });
        return intervalSec;
      });
    }, 1000);
    return () => clearInterval(tickRef.current);
  }, [screen, isPaused, rounds, intervalSec, exercise, reps, getAudioCtx]);

  // ── Start workout ────────────────────────────────────────────────────────
  const handleStart = () => {
    const ctx = getAudioCtx();
    setCurrentRound(1);
    setSecondsLeft(intervalSec);
    setPhase("GO");
    setIsPaused(false);
    setCompletedRounds([]);
    startTime.current = Date.now();
    playStartBeep(ctx);
    setScreen(SCREEN.ACTIVE);
  };

  const handlePause = () => setIsPaused((p) => !p);

  const handleStop = () => {
    clearInterval(tickRef.current);
    setScreen(SCREEN.SETUP);
  };

  // ── Progress % ─────────────────────────────────────────────────────────
  const progressPct = ((intervalSec - secondsLeft) / intervalSec) * 100;
  const totalPct    = (((currentRound - 1) * intervalSec + (intervalSec - secondsLeft)) / (rounds * intervalSec)) * 100;

  // ── Stroke dasharray for circular timer ─────────────────────────────────
  const RADIUS = 100;
  const CIRC   = 2 * Math.PI * RADIUS;
  const dash   = CIRC * (1 - progressPct / 100);

  // ── Color by round phase ────────────────────────────────────────────────
  const isRest    = secondsLeft <= 10 && secondsLeft > 0;
  const ringColor = isRest ? "#f97316" : "#22c55e";
  const bgRing    = isRest ? "#7c2d12" : "#14532d";

  // ── Filtered history ────────────────────────────────────────────────────
  const filteredHistory = historyFilter === "all"
    ? history
    : history.filter((h) => h.exercise === historyFilter);
  const historyExercises = [...new Set(history.map((h) => h.exercise))];
  const totalRepsAll = history.reduce((acc, h) => acc + h.reps * h.rounds, 0);
  const totalWorkouts = history.length;

  // ── Streak ───────────────────────────────────────────────────────────────
  const streak = (() => {
    let s = 0;
    const sorted = [...history].sort((a, b) => b.date.localeCompare(a.date));
    let check = today();
    for (const h of sorted) {
      if (h.date === check) { s++; const d = new Date(check); d.setDate(d.getDate() - 1); check = d.toISOString().split("T")[0]; }
      else if (h.date < check) break;
    }
    return s;
  })();

  // ─── RENDER ───────────────────────────────────────────────────────────────
  return (
    <div style={{ minHeight: "100vh", background: "#0f0f0f", color: "#f1f5f9", fontFamily: "'Segoe UI', system-ui, sans-serif", display: "flex", flexDirection: "column", alignItems: "center" }}>

      {/* ── HEADER ─────────────────────────────────────────────────────── */}
      <div style={{ width: "100%", maxWidth: 480, padding: "20px 20px 0", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800, letterSpacing: -0.5, color: "#f97316" }}>1 IN 10 WOD</h1>
          <p style={{ margin: 0, fontSize: 12, color: "#64748b" }}>Smart Workout Timer</p>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <StatPill label="🔥 Streak" value={`${streak}d`} />
          <StatPill label="💯 Total" value={totalWorkouts} />
          <button onClick={() => setScreen(screen === SCREEN.HISTORY ? SCREEN.SETUP : SCREEN.HISTORY)}
            style={{ background: screen === SCREEN.HISTORY ? "#f97316" : "#1e293b", border: "none", borderRadius: 8, padding: "6px 12px", color: "#f1f5f9", cursor: "pointer", fontSize: 12, fontWeight: 600 }}>
            {screen === SCREEN.HISTORY ? "← Back" : "📋 Log"}
          </button>
        </div>
      </div>

      {/* ══════════════════ SETUP SCREEN ══════════════════ */}
      {(screen === SCREEN.SETUP || screen === SCREEN.DONE) && (
        <div style={{ width: "100%", maxWidth: 480, padding: 20, display: "flex", flexDirection: "column", gap: 16 }}>

          {screen === SCREEN.DONE && (
            <div style={{ background: "linear-gradient(135deg, #15803d, #166534)", borderRadius: 16, padding: 20, textAlign: "center", marginBottom: 4 }}>
              <div style={{ fontSize: 48 }}>🏆</div>
              <div style={{ fontSize: 20, fontWeight: 800, color: "#4ade80" }}>Workout Complete!</div>
              <div style={{ fontSize: 14, color: "#86efac", marginTop: 4 }}>{rounds} rounds × {reps} {exercise.isTime ? "sec" : "reps"} of {exercise.name}</div>
              <div style={{ fontSize: 13, color: "#86efac" }}>{reps * rounds} total {exercise.isTime ? "seconds" : "reps"} 🔥</div>
            </div>
          )}

          {/* Today's Suggestion */}
          <SectionCard title="📅 Today's Exercise">
            <div style={{ display: "flex", alignItems: "center", gap: 10, background: "#1e293b", borderRadius: 10, padding: "10px 14px" }}>
              <span style={{ fontSize: 28 }}>{getTodayExercise().emoji}</span>
              <div>
                <div style={{ fontWeight: 700, fontSize: 15 }}>{getTodayExercise().name}</div>
                <div style={{ fontSize: 12, color: "#94a3b8" }}>Daily rotation · {getTodayExercise().muscle}</div>
              </div>
              <button onClick={() => setExercise(getTodayExercise())}
                style={{ marginLeft: "auto", background: "#f97316", border: "none", borderRadius: 7, padding: "5px 10px", color: "#fff", cursor: "pointer", fontSize: 11, fontWeight: 700 }}>
                USE
              </button>
            </div>
          </SectionCard>

          {/* Exercise Picker */}
          <SectionCard title="🏋️ Choose Exercise">
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              {EXERCISE_LIBRARY.map((ex) => (
                <button key={ex.id} onClick={() => setExercise(ex)}
                  style={{ background: exercise.id === ex.id ? "#f97316" : "#1e293b", border: exercise.id === ex.id ? "2px solid #fb923c" : "2px solid #334155", borderRadius: 10, padding: "8px 10px", cursor: "pointer", textAlign: "left", transition: "all 0.15s" }}>
                  <div style={{ fontSize: 18 }}>{ex.emoji}</div>
                  <div style={{ fontSize: 12, fontWeight: 700, color: exercise.id === ex.id ? "#fff" : "#e2e8f0" }}>{ex.name}</div>
                  <div style={{ fontSize: 10, color: exercise.id === ex.id ? "#fed7aa" : "#64748b" }}>{ex.muscle}</div>
                </button>
              ))}
            </div>
          </SectionCard>

          {/* Config sliders */}
          <SectionCard title="⚙️ Workout Settings">
            <SliderRow label={exercise.isTime ? "Seconds per round" : "Reps per round"} value={reps} min={1} max={exercise.isTime ? 60 : 50}
              onChange={setReps} color="#f97316" />
            <SliderRow label="Number of rounds" value={rounds} min={1} max={20}
              onChange={setRounds} color="#3b82f6" />
            <SliderRow label="Interval length (sec)" value={intervalSec} min={20} max={180}
              onChange={setIntervalSec} color="#8b5cf6" />
            <div style={{ background: "#1e293b", borderRadius: 10, padding: "10px 14px", marginTop: 8, display: "flex", justifyContent: "space-between" }}>
              <InfoChip label="Total Time" value={`${Math.round(rounds * intervalSec / 60)} min`} />
              <InfoChip label="Total Reps" value={`${reps * rounds} ${exercise.isTime ? "sec" : "reps"}`} />
              <InfoChip label="Rest est." value={`~${Math.max(0, intervalSec - reps * 3)}s/rd`} />
            </div>
          </SectionCard>

          <button onClick={handleStart}
            style={{ background: "linear-gradient(135deg, #ea580c, #f97316)", border: "none", borderRadius: 14, padding: "18px", fontSize: 18, fontWeight: 800, color: "#fff", cursor: "pointer", letterSpacing: 1, boxShadow: "0 4px 24px #f9731655", marginTop: 4 }}>
            {screen === SCREEN.DONE ? "🔄 GO AGAIN" : "▶ START WORKOUT"}
          </button>

          <p style={{ textAlign: "center", fontSize: 11, color: "#475569", margin: 0 }}>
            Audio alerts at each interval · {rounds} rounds of {reps} {exercise.isTime ? "sec" : "reps"}
          </p>
        </div>
      )}

      {/* ══════════════════ ACTIVE SCREEN ══════════════════ */}
      {screen === SCREEN.ACTIVE && (
        <div style={{ width: "100%", maxWidth: 480, padding: 20, display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}>

          {/* Round header */}
          <div style={{ width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <div style={{ fontSize: 13, color: "#64748b", fontWeight: 600 }}>ROUND</div>
              <div style={{ fontSize: 32, fontWeight: 900, color: "#f1f5f9" }}>{currentRound} <span style={{ fontSize: 16, color: "#64748b" }}>/ {rounds}</span></div>
            </div>
            <div style={{ textAlign: "center" }}>
              <div style={{ fontSize: 26 }}>{exercise.emoji}</div>
              <div style={{ fontSize: 13, fontWeight: 700, color: "#f97316" }}>{exercise.name}</div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: 13, color: "#64748b", fontWeight: 600 }}>TARGET</div>
              <div style={{ fontSize: 32, fontWeight: 900, color: "#f1f5f9" }}>{reps}<span style={{ fontSize: 13, color: "#64748b" }}> {exercise.isTime ? "sec" : "reps"}</span></div>
            </div>
          </div>

          {/* Circular timer */}
          <div style={{ position: "relative", width: 260, height: 260 }}>
            <svg width={260} height={260} style={{ transform: "rotate(-90deg)" }}>
              <circle cx={130} cy={130} r={RADIUS} fill="none" stroke={bgRing} strokeWidth={14} />
              <circle cx={130} cy={130} r={RADIUS} fill="none" stroke={ringColor} strokeWidth={14}
                strokeDasharray={`${CIRC}`} strokeDashoffset={dash} strokeLinecap="round"
                style={{ transition: "stroke-dashoffset 0.9s linear, stroke 0.3s" }} />
            </svg>
            <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
              <div style={{ fontSize: 64, fontWeight: 900, lineHeight: 1, color: secondsLeft <= 10 ? "#f97316" : "#f1f5f9", fontVariantNumeric: "tabular-nums" }}>
                {pad(secondsLeft)}
              </div>
              <div style={{ fontSize: 13, color: "#64748b", fontWeight: 600, marginTop: 4 }}>
                {secondsLeft <= 10 ? "⚡ GET READY" : isPaused ? "⏸ PAUSED" : "🔥 GO!"}
              </div>
            </div>
          </div>

          {/* Total progress bar */}
          <div style={{ width: "100%" }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "#64748b", marginBottom: 4 }}>
              <span>Overall Progress</span><span>{Math.round(totalPct)}%</span>
            </div>
            <div style={{ height: 6, background: "#1e293b", borderRadius: 99, overflow: "hidden" }}>
              <div style={{ height: "100%", width: `${totalPct}%`, background: "linear-gradient(90deg, #f97316, #fb923c)", borderRadius: 99, transition: "width 0.5s" }} />
            </div>
          </div>

          {/* Round dots */}
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", justifyContent: "center" }}>
            {Array.from({ length: rounds }).map((_, i) => {
              const done = i < currentRound - 1;
              const active = i === currentRound - 1;
              return (
                <div key={i} style={{ width: 28, height: 28, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 700,
                  background: done ? "#f97316" : active ? "#1e293b" : "#1e293b",
                  border: active ? "2px solid #f97316" : done ? "2px solid #f97316" : "2px solid #334155",
                  color: done ? "#fff" : active ? "#f97316" : "#475569" }}>
                  {done ? "✓" : i + 1}
                </div>
              );
            })}
          </div>

          {/* Controls */}
          <div style={{ display: "flex", gap: 12, width: "100%" }}>
            <button onClick={handlePause}
              style={{ flex: 1, background: isPaused ? "#22c55e" : "#1e293b", border: "2px solid #334155", borderRadius: 12, padding: 14, fontSize: 16, fontWeight: 700, color: "#f1f5f9", cursor: "pointer" }}>
              {isPaused ? "▶ RESUME" : "⏸ PAUSE"}
            </button>
            <button onClick={handleStop}
              style={{ flex: 1, background: "#1e293b", border: "2px solid #dc2626", borderRadius: 12, padding: 14, fontSize: 16, fontWeight: 700, color: "#dc2626", cursor: "pointer" }}>
              ✕ STOP
            </button>
          </div>
        </div>
      )}

      {/* ══════════════════ HISTORY SCREEN ══════════════════ */}
      {screen === SCREEN.HISTORY && (
        <div style={{ width: "100%", maxWidth: 480, padding: 20, display: "flex", flexDirection: "column", gap: 14 }}>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>📋 Workout History</h2>

          {/* Stats row */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
            <StatCard label="Workouts" value={totalWorkouts} icon="🏋️" />
            <StatCard label="Total Reps" value={totalRepsAll.toLocaleString()} icon="💪" />
            <StatCard label="Day Streak" value={`${streak} 🔥`} icon="📅" />
          </div>

          {/* Filter */}
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {["all", ...historyExercises].map((ex) => (
              <button key={ex} onClick={() => setHistoryFilter(ex)}
                style={{ background: historyFilter === ex ? "#f97316" : "#1e293b", border: "none", borderRadius: 20, padding: "5px 12px", fontSize: 12, fontWeight: 600, color: "#f1f5f9", cursor: "pointer" }}>
                {ex === "all" ? "All" : ex}
              </button>
            ))}
          </div>

          {/* Log entries */}
          {filteredHistory.length === 0 ? (
            <div style={{ textAlign: "center", padding: 40, color: "#475569" }}>
              <div style={{ fontSize: 40 }}>🌱</div>
              <div style={{ marginTop: 8 }}>No workouts yet. Go crush it!</div>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {filteredHistory.map((h, i) => (
                <div key={i} style={{ background: "#1e293b", borderRadius: 12, padding: "12px 16px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>{h.exercise}</div>
                    <div style={{ fontSize: 12, color: "#64748b" }}>{h.date} · {h.rounds} rounds · {h.reps} reps · {h.intervalSec}s interval</div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontWeight: 800, fontSize: 16, color: "#f97316" }}>{h.reps * h.rounds}</div>
                    <div style={{ fontSize: 10, color: "#64748b" }}>total reps</div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {history.length > 0 && (
            <button onClick={() => { if (confirm("Clear all history?")) { setHistory([]); saveHistory([]); } }}
              style={{ background: "transparent", border: "1px solid #dc2626", borderRadius: 10, padding: "8px", fontSize: 12, color: "#dc2626", cursor: "pointer" }}>
              🗑 Clear History
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Sub-components ──────────────────────────────────────────────────────────
function SectionCard({ title, children }) {
  return (
    <div style={{ background: "#111827", borderRadius: 14, padding: 14, border: "1px solid #1e293b" }}>
      <div style={{ fontSize: 12, fontWeight: 700, color: "#64748b", marginBottom: 10, textTransform: "uppercase", letterSpacing: 0.5 }}>{title}</div>
      {children}
    </div>
  );
}

function SliderRow({ label, value, min, max, onChange, color }) {
  return (
    <div style={{ marginBottom: 12 }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
        <span style={{ fontSize: 12, color: "#94a3b8" }}>{label}</span>
        <span style={{ fontSize: 14, fontWeight: 800, color }}>{value}</span>
      </div>
      <input type="range" min={min} max={max} value={value} onChange={(e) => onChange(Number(e.target.value))}
        style={{ width: "100%", accentColor: color, cursor: "pointer" }} />
    </div>
  );
}

function InfoChip({ label, value }) {
  return (
    <div style={{ textAlign: "center" }}>
      <div style={{ fontSize: 10, color: "#64748b" }}>{label}</div>
      <div style={{ fontSize: 14, fontWeight: 800, color: "#f1f5f9" }}>{value}</div>
    </div>
  );
}

function StatPill({ label, value }) {
  return (
    <div style={{ background: "#1e293b", borderRadius: 8, padding: "4px 8px", textAlign: "center" }}>
      <div style={{ fontSize: 10, color: "#64748b" }}>{label}</div>
      <div style={{ fontSize: 13, fontWeight: 800, color: "#f97316" }}>{value}</div>
    </div>
  );
}

function StatCard({ label, value, icon }) {
  return (
    <div style={{ background: "#1e293b", borderRadius: 12, padding: "12px 10px", textAlign: "center" }}>
      <div style={{ fontSize: 22 }}>{icon}</div>
      <div style={{ fontSize: 16, fontWeight: 800, color: "#f1f5f9", marginTop: 2 }}>{value}</div>
      <div style={{ fontSize: 11, color: "#64748b" }}>{label}</div>
    </div>
  );
}
