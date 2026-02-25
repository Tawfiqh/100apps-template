import { useState, useEffect, useCallback, useRef } from "react";
import "./ColorPalette.css";

type HarmonyMode =
  | "random"
  | "complementary"
  | "analogous"
  | "triadic"
  | "split-complementary";

type ExportFormat = "css" | "json" | "tailwind";

interface PaletteColor {
  hex: string;
  locked: boolean;
}

interface SavedPalette {
  colors: string[];
  date: string;
}

const STORAGE_KEY = "color-palette-saved";

function hslToHex(h: number, s: number, l: number): string {
  h = ((h % 360) + 360) % 360;
  s = Math.max(0, Math.min(100, s)) / 100;
  l = Math.max(0, Math.min(100, l)) / 100;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * color)
      .toString(16)
      .padStart(2, "0");
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

function randomHsl(): [number, number, number] {
  return [
    Math.floor(Math.random() * 360),
    40 + Math.floor(Math.random() * 45),
    35 + Math.floor(Math.random() * 35),
  ];
}

function generateHarmony(mode: HarmonyMode, count: number): string[] {
  if (mode === "random") {
    return Array.from({ length: count }, () => {
      const [h, s, l] = randomHsl();
      return hslToHex(h, s, l);
    });
  }

  const baseH = Math.floor(Math.random() * 360);
  const baseS = 45 + Math.floor(Math.random() * 40);
  const baseL = 40 + Math.floor(Math.random() * 25);
  const vary = () => baseS + (Math.random() * 16 - 8);
  const varyL = () => baseL + (Math.random() * 20 - 10);

  let hues: number[];
  switch (mode) {
    case "complementary":
      hues = [baseH, baseH, baseH + 180, baseH + 180, baseH + 180];
      break;
    case "analogous":
      hues = [baseH - 30, baseH - 15, baseH, baseH + 15, baseH + 30];
      break;
    case "triadic":
      hues = [baseH, baseH, baseH + 120, baseH + 120, baseH + 240];
      break;
    case "split-complementary":
      hues = [baseH, baseH, baseH + 150, baseH + 180, baseH + 210];
      break;
    default:
      hues = Array.from({ length: count }, () => Math.random() * 360);
  }

  return hues
    .slice(0, count)
    .map((h) => hslToHex(h, vary(), varyL()));
}

function getExportContent(colors: string[], format: ExportFormat): string {
  switch (format) {
    case "css":
      return `:root {\n${colors.map((c, i) => `  --color-${i + 1}: ${c};`).join("\n")}\n}`;
    case "json":
      return JSON.stringify({ palette: colors }, null, 2);
    case "tailwind":
      return `// tailwind.config.js\nmodule.exports = {\n  theme: {\n    extend: {\n      colors: {\n        palette: {\n${colors.map((c, i) => `          ${i + 1}00: '${c}',`).join("\n")}\n        }\n      }\n    }\n  }\n}`;
  }
}

function loadSaved(): SavedPalette[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  } catch {
    return [];
  }
}

export default function ColorPalette() {
  const [colors, setColors] = useState<PaletteColor[]>(() =>
    generateHarmony("random", 5).map((hex) => ({ hex, locked: false }))
  );
  const [mode, setMode] = useState<HarmonyMode>("random");
  const [toast, setToast] = useState<string | null>(null);
  const [toastKey, setToastKey] = useState(0);
  const [showExport, setShowExport] = useState(false);
  const [exportFormat, setExportFormat] = useState<ExportFormat>("css");
  const [showSaved, setShowSaved] = useState(false);
  const [saved, setSaved] = useState<SavedPalette[]>(loadSaved);
  const containerRef = useRef<HTMLDivElement>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setToastKey((k) => k + 1);
    setTimeout(() => setToast(null), 1500);
  }, []);

  const generate = useCallback(() => {
    const newColors = generateHarmony(mode, 5);
    setColors((prev) =>
      prev.map((c, i) => (c.locked ? c : { hex: newColors[i], locked: false }))
    );
  }, [mode]);

  const toggleLock = useCallback((index: number) => {
    setColors((prev) =>
      prev.map((c, i) => (i === index ? { ...c, locked: !c.locked } : c))
    );
  }, []);

  const copyHex = useCallback(
    (hex: string) => {
      navigator.clipboard.writeText(hex).then(() => {
        showToast(`Copied ${hex}`);
      });
    },
    [showToast]
  );

  const savePalette = useCallback(() => {
    const entry: SavedPalette = {
      colors: colors.map((c) => c.hex),
      date: new Date().toLocaleDateString(),
    };
    const updated = [entry, ...saved].slice(0, 20);
    setSaved(updated);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    showToast("Palette saved!");
  }, [colors, saved, showToast]);

  const deleteSaved = useCallback(
    (index: number) => {
      const updated = saved.filter((_, i) => i !== index);
      setSaved(updated);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    },
    [saved]
  );

  const loadPalette = useCallback((palette: SavedPalette) => {
    setColors(palette.colors.map((hex) => ({ hex, locked: false })));
    setShowSaved(false);
  }, []);

  const copyExport = useCallback(() => {
    const content = getExportContent(
      colors.map((c) => c.hex),
      exportFormat
    );
    navigator.clipboard.writeText(content).then(() => {
      showToast("Copied to clipboard!");
    });
  }, [colors, exportFormat, showToast]);

  // Spacebar to generate
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (
        e.code === "Space" &&
        !showExport &&
        !showSaved &&
        !(e.target instanceof HTMLSelectElement) &&
        !(e.target instanceof HTMLInputElement)
      ) {
        e.preventDefault();
        generate();
      }
      if (e.code === "Escape") {
        setShowExport(false);
        setShowSaved(false);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [generate, showExport, showSaved]);

  const hexColors = colors.map((c) => c.hex);

  return (
    <div ref={containerRef}>
      <div className="cp-container">
        {colors.map((color, i) => (
          <div
            key={i}
            className="cp-strip"
            style={{ backgroundColor: color.hex }}
            onClick={() => copyHex(color.hex)}
          >
            <div className="cp-strip-content">
              <button
                className="cp-lock-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  toggleLock(i);
                }}
                title={color.locked ? "Unlock" : "Lock"}
              >
                {color.locked ? "\uD83D\uDD12" : "\uD83D\uDD13"}
              </button>
              <div className="cp-hex">{color.hex}</div>
              <div className="cp-copy-hint">click to copy</div>
            </div>
          </div>
        ))}
      </div>

      {/* Controls */}
      <div className="cp-controls">
        <select
          className="cp-mode-select"
          value={mode}
          onChange={(e) => setMode(e.target.value as HarmonyMode)}
        >
          <option value="random">Random</option>
          <option value="complementary">Complementary</option>
          <option value="analogous">Analogous</option>
          <option value="triadic">Triadic</option>
          <option value="split-complementary">Split-Complementary</option>
        </select>
        <button className="cp-btn" onClick={generate}>
          Generate
        </button>
        <button className="cp-btn" onClick={savePalette}>
          Save
        </button>
        <button className="cp-btn" onClick={() => setShowSaved(true)}>
          Saved
        </button>
        <button className="cp-btn" onClick={() => setShowExport(true)}>
          Export
        </button>
      </div>

      {/* Toast */}
      {toast && (
        <div className="cp-toast" key={toastKey}>
          {toast}
        </div>
      )}

      {/* Spacebar hint */}
      <div className="cp-hint">spacebar to generate</div>

      {/* Export overlay */}
      {showExport && (
        <div className="cp-overlay" onClick={() => setShowExport(false)}>
          <div className="cp-export-panel" onClick={(e) => e.stopPropagation()}>
            <h2>Export Palette</h2>
            <div className="cp-export-tabs">
              {(["css", "json", "tailwind"] as ExportFormat[]).map((fmt) => (
                <button
                  key={fmt}
                  className={`cp-export-tab ${exportFormat === fmt ? "active" : ""}`}
                  onClick={() => setExportFormat(fmt)}
                >
                  {fmt === "css"
                    ? "CSS Variables"
                    : fmt === "json"
                      ? "JSON"
                      : "Tailwind"}
                </button>
              ))}
            </div>
            <div className="cp-export-code">
              {getExportContent(hexColors, exportFormat)}
            </div>
            <div className="cp-export-actions">
              <button
                className="cp-export-btn secondary"
                onClick={() => setShowExport(false)}
              >
                Close
              </button>
              <button className="cp-export-btn primary" onClick={copyExport}>
                Copy
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Saved palettes overlay */}
      {showSaved && (
        <div className="cp-overlay" onClick={() => setShowSaved(false)}>
          <div className="cp-saved-panel" onClick={(e) => e.stopPropagation()}>
            <h2>Saved Palettes</h2>
            {saved.length === 0 ? (
              <div className="cp-saved-empty">No saved palettes yet.</div>
            ) : (
              saved.map((p, i) => (
                <div
                  key={i}
                  className="cp-saved-item"
                  onClick={() => loadPalette(p)}
                >
                  {p.colors.map((c, j) => (
                    <div
                      key={j}
                      className="cp-saved-swatch"
                      style={{ backgroundColor: c }}
                    />
                  ))}
                  <span className="cp-saved-label">{p.date}</span>
                  <button
                    className="cp-saved-delete"
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteSaved(i);
                    }}
                    title="Delete"
                  >
                    ×
                  </button>
                </div>
              ))
            )}
            <div
              className="cp-export-actions"
              style={{ marginTop: 16 }}
            >
              <button
                className="cp-export-btn secondary"
                onClick={() => setShowSaved(false)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
