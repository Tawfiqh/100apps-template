import { useState, useEffect, useRef, useCallback } from "react";
import "./PomodoroTimer.css";

type Mode = "focus" | "shortBreak" | "longBreak";

const DURATIONS: Record<Mode, number> = {
  focus: 25 * 60,
  shortBreak: 5 * 60,
  longBreak: 15 * 60,
};

const MODE_LABELS: Record<Mode, string> = {
  focus: "Focus",
  shortBreak: "Short Break",
  longBreak: "Long Break",
};

function getTodayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function loadTodayCount(): number {
  try {
    const raw = localStorage.getItem("pomodoro_stats");
    if (!raw) return 0;
    const data = JSON.parse(raw);
    return data[getTodayKey()] ?? 0;
  } catch {
    return 0;
  }
}

function saveTodayCount(count: number): void {
  try {
    const raw = localStorage.getItem("pomodoro_stats");
    const data = raw ? JSON.parse(raw) : {};
    data[getTodayKey()] = count;
    localStorage.setItem("pomodoro_stats", JSON.stringify(data));
  } catch {
    // ignore
  }
}

function playTone(): void {
  try {
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.type = "sine";
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.setValueAtTime(660, ctx.currentTime + 0.15);
    osc.frequency.setValueAtTime(880, ctx.currentTime + 0.3);
    gain.gain.setValueAtTime(0.3, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.6);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.6);
    setTimeout(() => ctx.close(), 1000);
  } catch {
    // Web Audio not available
  }
}

export default function PomodoroTimer() {
  const [mode, setMode] = useState<Mode>("focus");
  const [timeLeft, setTimeLeft] = useState(DURATIONS.focus);
  const [running, setRunning] = useState(false);
  const [completed, setCompleted] = useState(loadTodayCount);
  const [sessionCount, setSessionCount] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const totalTime = DURATIONS[mode];
  const progress = timeLeft / totalTime;
  const minutes = String(Math.floor(timeLeft / 60)).padStart(2, "0");
  const seconds = String(timeLeft % 60).padStart(2, "0");

  const radius = 135;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);

  const switchMode = useCallback((newMode: Mode) => {
    setMode(newMode);
    setTimeLeft(DURATIONS[newMode]);
    setRunning(false);
  }, []);

  useEffect(() => {
    if (!running) {
      if (intervalRef.current) clearInterval(intervalRef.current);
      return;
    }
    intervalRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          playTone();
          if (mode === "focus") {
            const newCompleted = completed + 1;
            setCompleted(newCompleted);
            saveTodayCount(newCompleted);
            const newSession = sessionCount + 1;
            setSessionCount(newSession);
            if (newSession % 4 === 0) {
              switchMode("longBreak");
            } else {
              switchMode("shortBreak");
            }
          } else {
            switchMode("focus");
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [running, mode, completed, sessionCount, switchMode]);

  const handleReset = () => {
    setRunning(false);
    setTimeLeft(DURATIONS[mode]);
  };

  const handleModeSwitch = (newMode: Mode) => {
    switchMode(newMode);
  };

  return (
    <div className="pomodoro">
      <h1 className="pomodoro__title">Pomodoro</h1>

      <div className="pomodoro__modes">
        {(Object.keys(DURATIONS) as Mode[]).map((m) => (
          <button
            key={m}
            className={`pomodoro__mode-btn${mode === m ? " pomodoro__mode-btn--active" : ""}`}
            onClick={() => handleModeSwitch(m)}
          >
            {MODE_LABELS[m]}
          </button>
        ))}
      </div>

      <div className="pomodoro__timer-wrap">
        <svg className="pomodoro__svg" viewBox="0 0 300 300">
          <defs>
            <linearGradient id="ring-grad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ff6b6b" />
              <stop offset="100%" stopColor="#ee5a6f" />
            </linearGradient>
          </defs>
          <circle className="pomodoro__ring-bg" cx="150" cy="150" r={radius} />
          <circle
            className="pomodoro__ring-fg"
            cx="150"
            cy="150"
            r={radius}
            stroke="url(#ring-grad)"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
          />
        </svg>
        <div className="pomodoro__time">
          <span className="pomodoro__digits">
            {minutes}:{seconds}
          </span>
          <span className="pomodoro__label">{MODE_LABELS[mode]}</span>
        </div>
      </div>

      <div className="pomodoro__controls">
        <button className="pomodoro__btn" onClick={handleReset} title="Reset">
          ↺
        </button>
        <button
          className="pomodoro__btn pomodoro__btn--primary"
          onClick={() => setRunning((r) => !r)}
          title={running ? "Pause" : "Start"}
        >
          {running ? "❚❚" : "▶"}
        </button>
        <button
          className="pomodoro__btn"
          onClick={() => {
            setRunning(false);
            setTimeLeft(0);
            // trigger completion on next tick
            setTimeout(() => {
              playTone();
              if (mode === "focus") {
                const newCompleted = completed + 1;
                setCompleted(newCompleted);
                saveTodayCount(newCompleted);
                const newSession = sessionCount + 1;
                setSessionCount(newSession);
                if (newSession % 4 === 0) {
                  switchMode("longBreak");
                } else {
                  switchMode("shortBreak");
                }
              } else {
                switchMode("focus");
              }
            }, 0);
          }}
          title="Skip"
        >
          ⏭
        </button>
      </div>

      <div className="pomodoro__stats">
        <span className="pomodoro__stats-count">{completed}</span>
        pomodoros completed today
      </div>
    </div>
  );
}
