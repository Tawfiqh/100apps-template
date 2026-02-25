import { useState, useEffect, useCallback } from "react";
import "./CountdownTimers.css";

interface Timer {
  id: string;
  name: string;
  targetDate: string;
  accentColor: string;
}

interface TimeLeft {
  total: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

const ACCENT_COLORS = [
  "#6c5ce7",
  "#00cec9",
  "#e17055",
  "#fd79a8",
  "#00b894",
  "#e84393",
  "#0984e3",
  "#fdcb6e",
  "#d63031",
  "#a29bfe",
];

const STORAGE_KEY = "countdown-timers";

function getTimeLeft(targetDate: string): TimeLeft {
  const diff = new Date(targetDate).getTime() - Date.now();
  if (diff <= 0) return { total: 0, days: 0, hours: 0, minutes: 0, seconds: 0 };
  return {
    total: diff,
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / (1000 * 60)) % 60),
    seconds: Math.floor((diff / 1000) % 60),
  };
}

function getProgress(targetDate: string, createdApprox?: number): number {
  const now = Date.now();
  const target = new Date(targetDate).getTime();
  if (target <= now) return 100;
  const total = target - (createdApprox ?? now);
  const elapsed = now - (createdApprox ?? now);
  if (total <= 0) return 100;
  return Math.min(100, Math.max(0, (elapsed / total) * 100));
}

function loadTimers(): Timer[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveTimers(timers: Timer[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(timers));
}

export default function CountdownTimers() {
  const [timers, setTimers] = useState<Timer[]>(loadTimers);
  const [name, setName] = useState("");
  const [targetDate, setTargetDate] = useState("");
  const [, setTick] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    saveTimers(timers);
  }, [timers]);

  const addTimer = useCallback(() => {
    if (!name.trim() || !targetDate) return;
    const timer: Timer = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      name: name.trim(),
      targetDate,
      accentColor: ACCENT_COLORS[timers.length % ACCENT_COLORS.length],
    };
    setTimers((prev) => [...prev, timer]);
    setName("");
    setTargetDate("");
  }, [name, targetDate, timers.length]);

  const deleteTimer = useCallback((id: string) => {
    setTimers((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const now = new Date();
  const minDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}T${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;

  return (
    <div className="ct-root">
      <div className="ct-stars" />
      <div className="ct-stars ct-stars-2" />
      <div className="ct-container">
        <h1 className="ct-title">Countdown Timers</h1>
        <div className="ct-form">
          <input
            className="ct-input"
            type="text"
            placeholder="Timer name..."
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addTimer()}
          />
          <input
            className="ct-input ct-input-date"
            type="datetime-local"
            value={targetDate}
            min={minDate}
            onChange={(e) => setTargetDate(e.target.value)}
          />
          <button className="ct-btn-add" onClick={addTimer} disabled={!name.trim() || !targetDate}>
            Add Timer
          </button>
        </div>

        {timers.length === 0 && (
          <p className="ct-empty">No timers yet. Create one above!</p>
        )}

        <div className="ct-grid">
          {timers.map((timer) => {
            const tl = getTimeLeft(timer.targetDate);
            const completed = tl.total === 0;
            const progress = getProgress(timer.targetDate);

            return (
              <div
                key={timer.id}
                className={`ct-card ${completed ? "ct-card-completed" : ""}`}
                style={{ "--accent": timer.accentColor } as React.CSSProperties}
              >
                <div className="ct-card-header">
                  <span className="ct-card-name">{timer.name}</span>
                  <button className="ct-btn-del" onClick={() => deleteTimer(timer.id)} title="Delete timer">
                    &times;
                  </button>
                </div>

                {completed ? (
                  <div className="ct-completed">
                    <span className="ct-completed-text">Completed!</span>
                    <div className="ct-sparkles">
                      {Array.from({ length: 12 }).map((_, i) => (
                        <span key={i} className="ct-sparkle" style={{ "--i": i } as React.CSSProperties} />
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="ct-digits">
                    <div className="ct-digit-group">
                      <span className="ct-digit-value">{tl.days}</span>
                      <span className="ct-digit-label">days</span>
                    </div>
                    <span className="ct-sep">:</span>
                    <div className="ct-digit-group">
                      <span className="ct-digit-value">{String(tl.hours).padStart(2, "0")}</span>
                      <span className="ct-digit-label">hrs</span>
                    </div>
                    <span className="ct-sep">:</span>
                    <div className="ct-digit-group">
                      <span className="ct-digit-value">{String(tl.minutes).padStart(2, "0")}</span>
                      <span className="ct-digit-label">min</span>
                    </div>
                    <span className="ct-sep">:</span>
                    <div className="ct-digit-group">
                      <span className="ct-digit-value">{String(tl.seconds).padStart(2, "0")}</span>
                      <span className="ct-digit-label">sec</span>
                    </div>
                  </div>
                )}

                <div className="ct-target-date">
                  {new Date(timer.targetDate).toLocaleString()}
                </div>

                <div className="ct-progress-track">
                  <div
                    className="ct-progress-bar"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
