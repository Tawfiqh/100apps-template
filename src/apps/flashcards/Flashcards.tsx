import { useState, useEffect, useCallback } from "react";
import "./Flashcards.css";

interface Card {
  id: string;
  front: string;
  back: string;
  interval: number; // days until next review
  easeFactor: number;
  dueDate: number; // timestamp
  lastReviewed: number | null;
}

interface Deck {
  id: string;
  name: string;
  cards: Card[];
  createdAt: number;
}

interface StudiedToday {
  date: string;
  count: number;
}

const STORAGE_KEY = "flashcards-app-data";
const STUDIED_KEY = "flashcards-studied-today";

function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

function loadDecks(): Deck[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveDecks(decks: Deck[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(decks));
}

function loadStudied(): StudiedToday {
  try {
    const raw = localStorage.getItem(STUDIED_KEY);
    if (raw) {
      const data = JSON.parse(raw);
      if (data.date === todayStr()) return data;
    }
  } catch {
    /* ignore */
  }
  return { date: todayStr(), count: 0 };
}

function saveStudied(s: StudiedToday) {
  localStorage.setItem(STUDIED_KEY, JSON.stringify(s));
}

function getDueCards(deck: Deck): Card[] {
  const now = Date.now();
  return deck.cards.filter((c) => c.dueDate <= now);
}

function uid(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

type View =
  | { kind: "home" }
  | { kind: "deck"; deckId: string }
  | { kind: "study"; deckId: string };

export default function Flashcards() {
  const [decks, setDecks] = useState<Deck[]>(loadDecks);
  const [studied, setStudied] = useState<StudiedToday>(loadStudied);
  const [view, setView] = useState<View>({ kind: "home" });
  const [newDeckName, setNewDeckName] = useState("");
  const [newFront, setNewFront] = useState("");
  const [newBack, setNewBack] = useState("");
  const [flipped, setFlipped] = useState(false);
  const [studyIndex, setStudyIndex] = useState(0);
  const [studyQueue, setStudyQueue] = useState<Card[]>([]);

  useEffect(() => {
    saveDecks(decks);
  }, [decks]);

  useEffect(() => {
    saveStudied(studied);
  }, [studied]);

  const totalDue = decks.reduce((sum, d) => sum + getDueCards(d).length, 0);

  const createDeck = () => {
    const name = newDeckName.trim();
    if (!name) return;
    setDecks((prev) => [
      ...prev,
      { id: uid(), name, cards: [], createdAt: Date.now() },
    ]);
    setNewDeckName("");
  };

  const deleteDeck = (id: string) => {
    setDecks((prev) => prev.filter((d) => d.id !== id));
  };

  const currentDeck = decks.find(
    (d) =>
      d.id === (view.kind === "deck" || view.kind === "study" ? view.deckId : "")
  );

  const addCard = () => {
    const front = newFront.trim();
    const back = newBack.trim();
    if (!front || !back || !currentDeck) return;
    const card: Card = {
      id: uid(),
      front,
      back,
      interval: 0,
      easeFactor: 2.5,
      dueDate: Date.now(),
      lastReviewed: null,
    };
    setDecks((prev) =>
      prev.map((d) =>
        d.id === currentDeck.id ? { ...d, cards: [...d.cards, card] } : d
      )
    );
    setNewFront("");
    setNewBack("");
  };

  const removeCard = (deckId: string, cardId: string) => {
    setDecks((prev) =>
      prev.map((d) =>
        d.id === deckId
          ? { ...d, cards: d.cards.filter((c) => c.id !== cardId) }
          : d
      )
    );
  };

  const startStudy = useCallback(
    (deckId: string) => {
      const deck = decks.find((d) => d.id === deckId);
      if (!deck) return;
      const due = getDueCards(deck);
      // Shuffle
      const shuffled = [...due].sort(() => Math.random() - 0.5);
      setStudyQueue(shuffled);
      setStudyIndex(0);
      setFlipped(false);
      setView({ kind: "study", deckId });
    },
    [decks]
  );

  const rateCard = (rating: "again" | "hard" | "good" | "easy") => {
    const card = studyQueue[studyIndex];
    if (!card || !currentDeck) return;

    let newInterval: number;
    let newEase = card.easeFactor;

    switch (rating) {
      case "again":
        newInterval = 0; // due immediately (within 1 minute conceptually)
        newEase = Math.max(1.3, card.easeFactor - 0.2);
        break;
      case "hard":
        newInterval = Math.max(1, card.interval * 1.2);
        newEase = Math.max(1.3, card.easeFactor - 0.15);
        break;
      case "good":
        newInterval = card.interval === 0 ? 1 : card.interval * card.easeFactor;
        break;
      case "easy":
        newInterval =
          card.interval === 0 ? 4 : card.interval * card.easeFactor * 1.3;
        newEase = card.easeFactor + 0.15;
        break;
    }

    const dueDate =
      rating === "again"
        ? Date.now() + 60_000 // 1 minute
        : Date.now() + newInterval! * 86_400_000;

    const updatedCard: Card = {
      ...card,
      interval: newInterval!,
      easeFactor: newEase,
      dueDate,
      lastReviewed: Date.now(),
    };

    setDecks((prev) =>
      prev.map((d) =>
        d.id === currentDeck.id
          ? {
              ...d,
              cards: d.cards.map((c) => (c.id === card.id ? updatedCard : c)),
            }
          : d
      )
    );

    setStudied((prev) => ({ ...prev, count: prev.count + 1 }));
    setFlipped(false);
    setStudyIndex((i) => i + 1);
  };

  // --- Render ---

  if (view.kind === "study" && currentDeck) {
    const card = studyQueue[studyIndex];
    const done = studyIndex >= studyQueue.length;

    return (
      <div className="flashcards-app">
        <div className="flashcards-nav">
          <button className="btn-back" onClick={() => setView({ kind: "home" })}>
            ← Back
          </button>
          <span style={{ color: "#a6adc8" }}>Studying: {currentDeck.name}</span>
        </div>

        {done ? (
          <div className="study-complete">
            <h2>Session Complete</h2>
            <p>
              You reviewed {studyQueue.length} card
              {studyQueue.length !== 1 ? "s" : ""} in this session.
            </p>
            <button
              className="btn-back"
              style={{ marginTop: "1.5rem", fontSize: "1rem", padding: "0.6rem 2rem" }}
              onClick={() => setView({ kind: "home" })}
            >
              Return to Decks
            </button>
          </div>
        ) : (
          <div className="study-view">
            <h2>{currentDeck.name}</h2>
            <div className="study-progress">
              Card {studyIndex + 1} of {studyQueue.length}
            </div>

            <div className="flashcard-container" onClick={() => setFlipped((f) => !f)}>
              <div className={`flashcard-inner ${flipped ? "flipped" : ""}`}>
                <div className="flashcard-face flashcard-front">
                  <span className="face-label">Front</span>
                  <span className="face-text">{card.front}</span>
                </div>
                <div className="flashcard-face flashcard-back">
                  <span className="face-label">Back</span>
                  <span className="face-text">{card.back}</span>
                </div>
              </div>
            </div>

            {!flipped && <p className="flip-hint">Click the card to reveal the answer</p>}

            {flipped && (
              <div className="difficulty-buttons">
                <button className="btn-again" onClick={() => rateCard("again")}>
                  Again
                </button>
                <button className="btn-hard" onClick={() => rateCard("hard")}>
                  Hard
                </button>
                <button className="btn-good" onClick={() => rateCard("good")}>
                  Good
                </button>
                <button className="btn-easy" onClick={() => rateCard("easy")}>
                  Easy
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  if (view.kind === "deck" && currentDeck) {
    return (
      <div className="flashcards-app">
        <div className="flashcards-nav">
          <button className="btn-back" onClick={() => setView({ kind: "home" })}>
            ← Back
          </button>
          <span style={{ color: "#a6adc8" }}>
            {currentDeck.cards.length} card{currentDeck.cards.length !== 1 ? "s" : ""}
            {" · "}
            {getDueCards(currentDeck).length} due
          </span>
        </div>

        <div className="deck-detail">
          <h2>{currentDeck.name}</h2>

          <div className="add-card-form">
            <h4>Add New Card</h4>
            <textarea
              placeholder="Front (question or term)..."
              value={newFront}
              onChange={(e) => setNewFront(e.target.value)}
            />
            <textarea
              placeholder="Back (answer or definition)..."
              value={newBack}
              onChange={(e) => setNewBack(e.target.value)}
            />
            <button onClick={addCard}>Add Card</button>
          </div>

          {currentDeck.cards.length === 0 ? (
            <div className="empty-state">No cards yet. Add your first card above.</div>
          ) : (
            <div className="card-list">
              {currentDeck.cards.map((card) => (
                <div key={card.id} className="card-list-item">
                  <div className="card-texts">
                    <div className="card-front">{card.front}</div>
                    <div className="card-back-preview">{card.back}</div>
                  </div>
                  <button
                    className="btn-remove-card"
                    onClick={() => removeCard(currentDeck.id, card.id)}
                    title="Remove card"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // Home view
  return (
    <div className="flashcards-app">
      <div className="flashcards-header">
        <h1>Flashcard Study</h1>
        <p>Spaced repetition for effective learning</p>
      </div>

      <div className="flashcards-stats">
        <div className="flashcards-stat">
          <div className="stat-value">{studied.count}</div>
          <div className="stat-label">Studied Today</div>
        </div>
        <div className="flashcards-stat">
          <div className="stat-value">{totalDue}</div>
          <div className="stat-label">Cards Due</div>
        </div>
        <div className="flashcards-stat">
          <div className="stat-value">
            {decks.reduce((s, d) => s + d.cards.length, 0)}
          </div>
          <div className="stat-label">Total Cards</div>
        </div>
      </div>

      <div className="create-deck-form">
        <input
          placeholder="New deck name..."
          value={newDeckName}
          onChange={(e) => setNewDeckName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && createDeck()}
        />
        <button onClick={createDeck}>Create Deck</button>
      </div>

      {decks.length === 0 ? (
        <div className="empty-state">
          No decks yet. Create your first deck to get started.
        </div>
      ) : (
        <div className="deck-list">
          {decks.map((deck) => {
            const due = getDueCards(deck).length;
            return (
              <div key={deck.id} className="deck-card">
                <h3 onClick={() => setView({ kind: "deck", deckId: deck.id })}>
                  {deck.name}
                </h3>
                <div className="deck-info">
                  {deck.cards.length} card{deck.cards.length !== 1 ? "s" : ""}
                </div>
                {due > 0 && (
                  <div className="deck-due">
                    {due} due for review
                  </div>
                )}
                <div className="deck-actions">
                  <button onClick={() => setView({ kind: "deck", deckId: deck.id })}>
                    Edit
                  </button>
                  <button
                    className="btn-study"
                    onClick={() => startStudy(deck.id)}
                    disabled={due === 0}
                    style={due === 0 ? { opacity: 0.4, cursor: "default" } : {}}
                  >
                    Study ({due})
                  </button>
                  <button className="btn-delete" onClick={() => deleteDeck(deck.id)}>
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
