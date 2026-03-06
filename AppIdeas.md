# 40 App Ideas for the 100-App Challenge

Small, fun, and engaging apps that fit the Vite + React + TypeScript template. Each can live as a single route with optional SQLite (D1) for persistence where noted.

---

## 1. **Pomodoro Focus Timer**
A minimal timer: 25 min work, 5 min break, with soft sounds or visual cues. Show current phase, next phase, and optional session count. Persist today’s completed pomodoros in D1.

## 2. **Dice Roller**
Roll 1–6 dice (or d4, d8, d12, d20). Big, satisfying animation and sound-like feedback (e.g. haptic-style pulse). Show last few rolls and a simple total.

## 3. **Mood Tracker (One-Click)**
One tap to log mood (e.g. 5 emoji buttons). Store entries in D1 with timestamp. Show a simple week view (e.g. bar or dots per day).

## 4. **Quote of the Day**
Fetch or store a small set of quotes; show one at random with a “shuffle” button. Optional: copy to clipboard, minimal share-style UI.

## 5. **Unit Converter**
Convert between length, weight, volume, or temperature. Clean inputs, instant result, maybe a small history of recent conversions in state.

## 6. **Stopwatch & Laps**
Start/stop/reset stopwatch with lap times. List laps; optional export as text. All in-memory (no backend needed).

## 7. **Color Palette Generator**
Generate a 5-color palette (e.g. from a seed or random). Display hex/rgb, copy-on-click. Optional: lock one color and regenerate the rest.

## 8. **Typing Speed Test**
Short fixed paragraph; measure WPM and accuracy. Show result and optional “try again.” Store best score in localStorage or D1.

## 9. **Countdown to Date**
Pick a date; show “X days/hours/minutes until [event].” Optional: save one or two events in D1 for next visit.

## 10. **Rock Paper Scissors vs CPU**
Classic game with simple AI (random or simple pattern). Track wins/losses/ties in session; big, playful UI and micro-animations.

## 11. **Tip Calculator**
Bill amount + tip % (or preset buttons). Show tip and total; optional split-by-people. Clean, mobile-friendly layout.

## 12. **Random Name Picker**
Paste or type a list of names (one per line). “Pick” button picks one at random with a short spinning/reveal animation. Optional: remove after pick or “pick again.”

## 13. **Password Generator**
Length + toggles (uppercase, numbers, symbols). Generate password, show strength, copy button. No storage.

## 14. **Breathe / Calm**
Guided breathing: 4s in, 4s hold, 4s out (or customizable). One big circle that grows/shrinks with the phase. Optional sound or vibration.

## 15. **To-Do List (Single List)**
Add/complete/delete tasks. Persist in D1 or localStorage. Optional: filter active/completed. Keep UI minimal.

## 16. **Flashcards**
Create a small deck (front/back). Flip card on tap, “next” and “previous.” Store decks in D1; one active deck per session.

## 17. **BMI Calculator**
Height + weight (metric/imperial). Show BMI number and a simple category (underweight, normal, etc.) with a clear, non-judgy message.

## 18. **Coin Flip**
Animated coin flip; show heads/tails. Optional: track streak or last N results in state.

## 19. **QR Code Generator**
Text or URL input; generate QR code (use a small lib or API). Show image and optional download.

## 20. **Word Counter**
Paste text; show word count, character count, and approximate reading time. Simple, instant feedback.

## 21. **Habit Streak**
Log habits with one tap per day (e.g. “Meditate,” “Read”). Store in D1; show current streak and a simple calendar-style view.

## 22. **Expense Splitter**
Enter total and people; add items with optional assignees. Show who pays what and who owes whom. In-memory or D1.

## 23. **Timer (Countdown)**
Set minutes (and seconds); count down with optional sound at zero. One main timer, minimal controls.

## 24. **Lorem Ipsum Generator**
Select length (sentences/paragraphs); generate placeholder text. Copy button. No backend.

## 25. **Number Guessing Game**
“Guess 1–100”: fewer/more hints, show attempts. Optional: computer guesses your number (you say higher/lower). Track best score in localStorage.

## 26. **Daily Gratitude Log**
Three fields: “Today I’m grateful for…” Store in D1 with date. Show past entries in a simple list or calendar.

## 27. **Celsius ↔ Fahrenheit**
Dual inputs: changing one updates the other. Include a few reference points (e.g. “Water boils at 100°C”).

## 28. **Reaction Time Test**
“Click when the screen turns green.” Show delay in ms; run 5 rounds and show average. Optional: store best in localStorage.

## 29. **Simple Drawing / Doodle**
Canvas: brush, color picker, clear. Optional: save as image (download). No backend.

## 30. **Recipe Scaler**
Recipe with servings; scale up/down (e.g. 4 → 6). List ingredients with quantities that update live.

## 31. **Pomodoro Task List**
Combine a short task list with one Pomodoro timer. Check off tasks; optional: “focus on this task” for the current timer.

## 32. **Yes/No / Magic 8-Ball**
Ask a question; “shake” or tap to get a random answer from a fixed list. Fun, subtle animation.

## 33. **Age in Days**
Birth date input; show “You are X days old” and optional “next birthday in X days.”

## 34. **Random Meal Picker**
List of meals (editable). “What’s for dinner?” picks one at random. Store list in localStorage or D1.

## 35. **Pace Calculator**
Distance + time → pace (min/km or min/mile). Or target pace + distance → predicted time. Runners-focused, minimal UI.

## 36. **Screen Break Reminder**
Set interval (e.g. 20 min); notify (browser notification or fullscreen message) to look away. Optional: 20-20-20 rule (every 20 min, look 20 ft for 20 s).

## 37. **Simple Poll / Voting**
Create a single question + options. Vote; show live counts (stored in D1 or in-memory). Optional: one vote per session (localStorage).

## 38. **Reverse Timer (Count-Up)**
“How long since…?” Pick start time; show elapsed time (days, hours, minutes). Optional: save a couple of events in D1.

## 39. **Joke of the Day**
Display one random joke from a small curated list (or API). “Another one” button; optional copy.

## 40. **Personal Dashboard (Mini)**
One screen: time, date, optional greeting, and 3–4 quick links or “today’s focus” line. Store focus text in localStorage. No auth—single-user, one page.

---

## Summary

- **No auth:** All ideas avoid login/signup.
- **Scope:** Each is one main screen + optional second screen or modal.
- **Backend:** Use D1 (SQLite) only where persistence really helps (mood, habits, gratitude, tasks, flashcards, polls). Many are localStorage or in-memory.
- **Fun factor:** Games (dice, RPS, guessing, reaction time, 8-ball), timers (Pomodoro, breathe, break reminder), and creative tools (palette, doodle, quote/joke) keep things engaging.
- **Tech fit:** React components, client-side state, optional `fetch` to serverless/D1—all match the template.

Use this list as `AppIdeas.md` and pick any subset (e.g. 40) to implement in the gallery; each app gets its own route and visual style.
