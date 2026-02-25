import { useState, useCallback } from 'react';
import './UnitConverter.css';

type Category = 'Length' | 'Weight' | 'Temperature' | 'Time' | 'Digital Storage' | 'Speed';

interface UnitDef {
  label: string;
  toBase: (v: number) => number;
  fromBase: (v: number) => number;
  formula?: string;
}

const units: Record<Category, Record<string, UnitDef>> = {
  Length: {
    m: { label: 'Meters', toBase: v => v, fromBase: v => v },
    km: { label: 'Kilometers', toBase: v => v * 1000, fromBase: v => v / 1000 },
    cm: { label: 'Centimeters', toBase: v => v / 100, fromBase: v => v * 100 },
    mm: { label: 'Millimeters', toBase: v => v / 1000, fromBase: v => v * 1000 },
    mi: { label: 'Miles', toBase: v => v * 1609.344, fromBase: v => v / 1609.344 },
    ft: { label: 'Feet', toBase: v => v * 0.3048, fromBase: v => v / 0.3048 },
    in: { label: 'Inches', toBase: v => v * 0.0254, fromBase: v => v / 0.0254 },
    yd: { label: 'Yards', toBase: v => v * 0.9144, fromBase: v => v / 0.9144 },
  },
  Weight: {
    kg: { label: 'Kilograms', toBase: v => v, fromBase: v => v },
    g: { label: 'Grams', toBase: v => v / 1000, fromBase: v => v * 1000 },
    mg: { label: 'Milligrams', toBase: v => v / 1e6, fromBase: v => v * 1e6 },
    lb: { label: 'Pounds', toBase: v => v * 0.453592, fromBase: v => v / 0.453592 },
    oz: { label: 'Ounces', toBase: v => v * 0.0283495, fromBase: v => v / 0.0283495 },
    t: { label: 'Metric Tons', toBase: v => v * 1000, fromBase: v => v / 1000 },
  },
  Temperature: {
    C: { label: 'Celsius', toBase: v => v, fromBase: v => v },
    F: { label: 'Fahrenheit', toBase: v => (v - 32) * 5 / 9, fromBase: v => v * 9 / 5 + 32 },
    K: { label: 'Kelvin', toBase: v => v - 273.15, fromBase: v => v + 273.15 },
  },
  Time: {
    s: { label: 'Seconds', toBase: v => v, fromBase: v => v },
    ms: { label: 'Milliseconds', toBase: v => v / 1000, fromBase: v => v * 1000 },
    min: { label: 'Minutes', toBase: v => v * 60, fromBase: v => v / 60 },
    hr: { label: 'Hours', toBase: v => v * 3600, fromBase: v => v / 3600 },
    day: { label: 'Days', toBase: v => v * 86400, fromBase: v => v / 86400 },
    wk: { label: 'Weeks', toBase: v => v * 604800, fromBase: v => v / 604800 },
    yr: { label: 'Years', toBase: v => v * 31557600, fromBase: v => v / 31557600 },
  },
  'Digital Storage': {
    B: { label: 'Bytes', toBase: v => v, fromBase: v => v },
    KB: { label: 'Kilobytes', toBase: v => v * 1024, fromBase: v => v / 1024 },
    MB: { label: 'Megabytes', toBase: v => v * 1048576, fromBase: v => v / 1048576 },
    GB: { label: 'Gigabytes', toBase: v => v * 1073741824, fromBase: v => v / 1073741824 },
    TB: { label: 'Terabytes', toBase: v => v * 1099511627776, fromBase: v => v / 1099511627776 },
    bit: { label: 'Bits', toBase: v => v / 8, fromBase: v => v * 8 },
  },
  Speed: {
    'ms-1': { label: 'm/s', toBase: v => v, fromBase: v => v },
    'kmh-1': { label: 'km/h', toBase: v => v / 3.6, fromBase: v => v * 3.6 },
    'mph': { label: 'mph', toBase: v => v * 0.44704, fromBase: v => v / 0.44704 },
    'kn': { label: 'Knots', toBase: v => v * 0.514444, fromBase: v => v / 0.514444 },
    'fts-1': { label: 'ft/s', toBase: v => v * 0.3048, fromBase: v => v / 0.3048 },
  },
};

const defaultUnits: Record<Category, [string, string]> = {
  Length: ['km', 'mi'],
  Weight: ['kg', 'lb'],
  Temperature: ['C', 'F'],
  Time: ['hr', 'min'],
  'Digital Storage': ['GB', 'MB'],
  Speed: ['kmh-1', 'mph'],
};

const presets: Record<Category, Array<{ label: string; from: string; to: string; value: number }>> = {
  Length: [
    { label: '1 mile in km', from: 'mi', to: 'km', value: 1 },
    { label: '100 m in ft', from: 'm', to: 'ft', value: 100 },
    { label: '1 inch in cm', from: 'in', to: 'cm', value: 1 },
    { label: '5280 ft in mi', from: 'ft', to: 'mi', value: 5280 },
  ],
  Weight: [
    { label: '1 kg in lb', from: 'kg', to: 'lb', value: 1 },
    { label: '1 oz in g', from: 'oz', to: 'g', value: 1 },
    { label: '100 lb in kg', from: 'lb', to: 'kg', value: 100 },
  ],
  Temperature: [
    { label: '0\u00b0C in \u00b0F', from: 'C', to: 'F', value: 0 },
    { label: '100\u00b0C in \u00b0F', from: 'C', to: 'F', value: 100 },
    { label: '98.6\u00b0F in \u00b0C', from: 'F', to: 'C', value: 98.6 },
    { label: '0 K in \u00b0C', from: 'K', to: 'C', value: 0 },
  ],
  Time: [
    { label: '1 day in hr', from: 'day', to: 'hr', value: 1 },
    { label: '1 yr in days', from: 'yr', to: 'day', value: 1 },
    { label: '90 min in hr', from: 'min', to: 'hr', value: 90 },
  ],
  'Digital Storage': [
    { label: '1 GB in MB', from: 'GB', to: 'MB', value: 1 },
    { label: '1 TB in GB', from: 'TB', to: 'GB', value: 1 },
    { label: '1 MB in KB', from: 'MB', to: 'KB', value: 1 },
  ],
  Speed: [
    { label: '100 km/h in mph', from: 'kmh-1', to: 'mph', value: 100 },
    { label: '60 mph in km/h', from: 'mph', to: 'kmh-1', value: 60 },
    { label: '340 m/s in km/h', from: 'ms-1', to: 'kmh-1', value: 340 },
  ],
};

function formatNum(n: number): string {
  if (Number.isNaN(n) || !Number.isFinite(n)) return '';
  const abs = Math.abs(n);
  if (abs === 0) return '0';
  if (abs < 0.0001 || abs >= 1e12) return n.toExponential(6);
  // up to 10 significant digits, strip trailing zeros
  return parseFloat(n.toPrecision(10)).toString();
}

function getFormula(cat: Category, fromKey: string, toKey: string): string {
  const u = units[cat];
  const fromLabel = u[fromKey].label;
  const toLabel = u[toKey].label;
  if (cat === 'Temperature') {
    if (fromKey === 'C' && toKey === 'F') return `${toLabel} = ${fromLabel} \u00d7 9/5 + 32`;
    if (fromKey === 'F' && toKey === 'C') return `${toLabel} = (${fromLabel} \u2212 32) \u00d7 5/9`;
    if (fromKey === 'C' && toKey === 'K') return `${toLabel} = ${fromLabel} + 273.15`;
    if (fromKey === 'K' && toKey === 'C') return `${toLabel} = ${fromLabel} \u2212 273.15`;
    if (fromKey === 'F' && toKey === 'K') return `${toLabel} = (${fromLabel} \u2212 32) \u00d7 5/9 + 273.15`;
    if (fromKey === 'K' && toKey === 'F') return `${toLabel} = (${fromLabel} \u2212 273.15) \u00d7 9/5 + 32`;
    return `${fromLabel} = ${toLabel}`;
  }
  // compute factor: 1 fromUnit = ? toUnit
  const factor = u[toKey].fromBase(u[fromKey].toBase(1));
  return `1 ${fromLabel} = ${formatNum(factor)} ${toLabel}`;
}

const categories: Category[] = ['Length', 'Weight', 'Temperature', 'Time', 'Digital Storage', 'Speed'];

export default function UnitConverter() {
  const [category, setCategory] = useState<Category>('Length');
  const [fromUnit, setFromUnit] = useState(defaultUnits['Length'][0]);
  const [toUnit, setToUnit] = useState(defaultUnits['Length'][1]);
  const [fromValue, setFromValue] = useState('1');
  const [toValue, setToValue] = useState(() => {
    const u = units['Length'];
    return formatNum(u[defaultUnits['Length'][1]].fromBase(u[defaultUnits['Length'][0]].toBase(1)));
  });
  const [swapped, setSwapped] = useState(false);

  const convert = useCallback((val: string, from: string, to: string, cat: Category): string => {
    const n = parseFloat(val);
    if (val === '' || Number.isNaN(n)) return '';
    const u = units[cat];
    return formatNum(u[to].fromBase(u[from].toBase(n)));
  }, []);

  const handleCategoryChange = (cat: Category) => {
    setCategory(cat);
    const [f, t] = defaultUnits[cat];
    setFromUnit(f);
    setToUnit(t);
    setFromValue('1');
    setToValue(convert('1', f, t, cat));
  };

  const handleFromChange = (val: string) => {
    setFromValue(val);
    setToValue(convert(val, fromUnit, toUnit, category));
  };

  const handleToChange = (val: string) => {
    setToValue(val);
    setFromValue(convert(val, toUnit, fromUnit, category));
  };

  const handleFromUnitChange = (key: string) => {
    setFromUnit(key);
    setToValue(convert(fromValue, key, toUnit, category));
  };

  const handleToUnitChange = (key: string) => {
    setToUnit(key);
    setToValue(convert(fromValue, fromUnit, key, category));
  };

  const handleSwap = () => {
    setSwapped(s => !s);
    const oldFrom = fromUnit;
    const oldTo = toUnit;
    const oldFromVal = fromValue;
    const oldToVal = toValue;
    setFromUnit(oldTo);
    setToUnit(oldFrom);
    setFromValue(oldToVal);
    setToValue(oldFromVal);
  };

  const handlePreset = (p: { from: string; to: string; value: number }) => {
    setFromUnit(p.from);
    setToUnit(p.to);
    setFromValue(String(p.value));
    setToValue(convert(String(p.value), p.from, p.to, category));
  };

  const catUnits = units[category];
  const unitKeys = Object.keys(catUnits);

  return (
    <div className="uc">
      <h1 className="uc__title">Unit Converter</h1>

      <div className="uc__categories">
        {categories.map(cat => (
          <button
            key={cat}
            className={`uc__cat-pill${category === cat ? ' uc__cat-pill--active' : ''}`}
            onClick={() => handleCategoryChange(cat)}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="uc__card">
        <div className="uc__input-group">
          <span className="uc__input-label">From</span>
          <div className="uc__input-row">
            <input
              className="uc__input"
              type="number"
              value={fromValue}
              onChange={e => handleFromChange(e.target.value)}
              placeholder="0"
            />
            <select
              className="uc__unit-select"
              value={fromUnit}
              onChange={e => handleFromUnitChange(e.target.value)}
            >
              {unitKeys.map(k => (
                <option key={k} value={k}>{catUnits[k].label}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="uc__swap-wrap">
          <button
            className={`uc__swap-btn${swapped ? ' uc__swap-btn--rotated' : ''}`}
            onClick={handleSwap}
            aria-label="Swap units"
          >
            &#8645;
          </button>
        </div>

        <div className="uc__input-group">
          <span className="uc__input-label">To</span>
          <div className="uc__input-row">
            <input
              className="uc__input"
              type="number"
              value={toValue}
              onChange={e => handleToChange(e.target.value)}
              placeholder="0"
            />
            <select
              className="uc__unit-select"
              value={toUnit}
              onChange={e => handleToUnitChange(e.target.value)}
            >
              {unitKeys.map(k => (
                <option key={k} value={k}>{catUnits[k].label}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="uc__formula">
          {getFormula(category, fromUnit, toUnit)}
        </div>
      </div>

      <div className="uc__presets">
        <div className="uc__presets-title">Common Conversions</div>
        <div className="uc__presets-grid">
          {presets[category].map((p, i) => (
            <button key={i} className="uc__preset" onClick={() => handlePreset(p)}>
              {p.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
