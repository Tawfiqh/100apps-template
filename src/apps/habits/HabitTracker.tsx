import { useState, useEffect, useCallback } from "react";
import "./HabitTracker.css";

interface Habit {
  id: string;
  name: string;
  emoji: string;
  completedDates: string[];
}

const STORAGE_KEY = "habit-tracker-data";

function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

function dateStr(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function getStreak(completedDates: string[]): number {
  const set = new Set(completedDates);
  let streak = 0;
  const d = new Date();
  // Check today first; if not done today, start from yesterday
  if (!set.has(dateStr(d))) {
    d.setDate(d.getDate() - 1);
  }
  while (set.has(dateStr(d))) {
    streak++;
    d.setDate(d.getDate() - 1);
  }
  return streak;
}

function getLast12Weeks(): { weeks: string[][]; dayLabels: string[] } {
  const today = new Date();
  const dayOfWeek = today.getDay(); // 0=Sun
  // End of grid is today, start is 12 weeks back aligned to Sunday
  const endDate = new Date(today);
  const startDate = new Date(today);
  startDate.setDate(today.getDate() - (12 * 7 - 1) - dayOfWeek);

  const weeks: string[][] = [];
  let currentWeek: string[] = [];
  const d = new Date(startDate);

  while (d <= endDate || currentWeek.length > 0) {
    const ds = dateStr(d);
    if (d > endDate) {
      // Pad remaining cells as future
      while (currentWeek.length < 7) {
        currentWeek.push("future");
      }
      weeks.push(currentWeek);
      break;
    }
    currentWeek.push(ds);
    if (currentWeek.length === 7) {
      weeks.push(currentWeek);
      currentWeek = [];
    }
    d.setDate(d.getDate() + 1);
  }
  if (currentWeek.length > 0 && currentWeek.length < 7) {
    while (currentWeek.length < 7) currentWeek.push("future");
    weeks.push(currentWeek);
  }

  return { weeks, dayLabels: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] };
}

function loadHabits(): Habit[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return [];
}

function saveHabits(habits: Habit[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(habits));
}

export default function HabitTracker() {
  const [habits, setHabits] = useState<Habit[]>(loadHabits);
  const [name, setName] = useState("");
  const [emoji, setEmoji] = useState("");
  const today = todayStr();
  const { weeks, dayLabels } = getLast12Weeks();

  useEffect(() => {
    saveHabits(habits);
  }, [habits]);

  const addHabit = useCallback(() => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const habit: Habit = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      name: trimmed,
      emoji: emoji.trim() || "\u2B50",
      completedDates: [],
    };
    setHabits((h) => [...h, habit]);
    setName("");
    setEmoji("");
  }, [name, emoji]);

  const removeHabit = useCallback((id: string) => {
    setHabits((h) => h.filter((x) => x.id !== id));
  }, []);

  const toggleToday = useCallback(
    (id: string) => {
      setHabits((prev) =>
        prev.map((h) => {
          if (h.id !== id) return h;
          const done = h.completedDates.includes(today);
          return {
            ...h,
            completedDates: done
              ? h.completedDates.filter((d) => d !== today)
              : [...h.completedDates, today],
          };
        })
      );
    },
    [today]
  );

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") addHabit();
  };

  return (
    <div className="habits-app">
      <div className="habits-header">
        <h1>Habit Tracker</h1>
        <p>Build streaks. Stay consistent. Level up your life.</p>
      </div>

      <div className="habits-add-form">
        <input
          className="habits-emoji-input"
          placeholder="😀"
          value={emoji}
          onChange={(e) => setEmoji(e.target.value)}
          maxLength={4}
        />
        <input
          placeholder="New habit name..."
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={handleKeyDown}
        />
        <button className="habits-add-btn" onClick={addHabit}>
          + Add
        </button>
      </div>

      <div className="habits-list">
        {habits.length === 0 && (
          <div className="habits-empty">
            No habits yet. Add one above to get started!
          </div>
        )}
        {habits.map((habit) => {
          const doneToday = habit.completedDates.includes(today);
          const streak = getStreak(habit.completedDates);
          const completedSet = new Set(habit.completedDates);

          return (
            <div className="habit-card" key={habit.id}>
              <div className="habit-card-top">
                <div className="habit-emoji">{habit.emoji}</div>
                <div className="habit-info">
                  <div className="habit-name">{habit.name}</div>
                  <div className="habit-streak">
                    {streak > 0 ? (
                      <>
                        🔥 <span>{streak} day{streak !== 1 ? "s" : ""}</span> streak
                      </>
                    ) : (
                      "No active streak"
                    )}
                  </div>
                </div>
                <div className="habit-actions">
                  <button
                    className={`habit-toggle-btn${doneToday ? " done" : ""}`}
                    onClick={() => toggleToday(habit.id)}
                    title={doneToday ? "Mark as not done" : "Mark as done"}
                  >
                    {doneToday ? "✓" : ""}
                  </button>
                  <button
                    className="habit-remove-btn"
                    onClick={() => removeHabit(habit.id)}
                    title="Remove habit"
                  >
                    ×
                  </button>
                </div>
              </div>

              <div className="habit-heatmap-container">
                <div className="habit-heatmap-labels">
                  {dayLabels.map((label, i) => (
                    <div className="habit-heatmap-label" key={i}>
                      {i % 2 === 1 ? label : ""}
                    </div>
                  ))}
                </div>
                <div className="habit-heatmap">
                  {weeks.map((week, wi) => (
                    <div className="habit-heatmap-week" key={wi}>
                      {week.map((day, di) => {
                        if (day === "future") {
                          return (
                            <div
                              className="habit-heatmap-cell future"
                              key={di}
                            />
                          );
                        }
                        const done = completedSet.has(day);
                        const level = done ? "level-4" : "";
                        return (
                          <div
                            className={`habit-heatmap-cell ${level}`}
                            key={di}
                            title={day}
                          />
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
