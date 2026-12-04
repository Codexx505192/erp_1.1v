import { useEffect, useMemo, useState } from 'react';
import { money } from '../utils/erpEngine';

// Таблицы кодирования EAN-13
const EAN_PARITY = [
  'LLLLLL',
  'LLGLGG',
  'LLGGLG',
  'LLGGGL',
  'LGLLGG',
  'LGGLLG',
  'LGGGLL',
  'LGLGLG',
  'LGLGGL',
  'LGGLGL',
];

const L_CODES = {
  0: '0001101',
  1: '0011001',
  2: '0010011',
  3: '0111101',
  4: '0100011',
  5: '0110001',
  6: '0101111',
  7: '0111011',
  8: '0110111',
  9: '0001011',
};

const G_CODES = {
  0: '0100111',
  1: '0110011',
  2: '0011011',
  3: '0100001',
  4: '0011101',
  5: '0111001',
  6: '0000101',
  7: '0010001',
  8: '0001001',
  9: '0010111',
};

const R_CODES = {
  0: '1110010',
  1: '1100110',
  2: '1101100',
  3: '1000010',
  4: '1011100',
  5: '1001110',
  6: '1010000',
  7: '1000100',
  8: '1001000',
  9: '1110100',
};

export function calcEAN13CheckDigit(digits12) {
  const clean = String(digits12 || '').replace(/\D/g, '').padEnd(12, '0').slice(0, 12);
  let sum = 0;
  for (let i = 0; i < 12; i += 1) {
    const d = Number(clean[i]);
    sum += i % 2 === 0 ? d : d * 3;
  }
  return String((10 - (sum % 10)) % 10);
}

export function normalizeEAN13(rawCode, fallbackSeed = 1) {
  const digits = String(rawCode || '').replace(/\D/g, '');
  if (digits.length === 13) {
    const base12 = digits.slice(0, 12);
    return base12 + calcEAN13CheckDigit(base12);
  }
  if (digits.length === 12) {
    return digits + calcEAN13CheckDigit(digits);
  }
  const base12 = `4607001${String(Math.abs(Number(fallbackSeed) || 1)).padStart(5, '0')}`.slice(
    0,
    12
  );
  return base12 + calcEAN13CheckDigit(base12);
}

function buildEAN13Bars(code13) {
  const firstDigit = Number(code13[0]);
  const parity = EAN_PARITY[firstDigit] || EAN_PARITY[0];
  const leftDigits = code13.slice(1, 7);
  const rightDigits = code13.slice(7, 13);

  const segments = [];
  // Левый ограничитель (guard): 101 (длинные штрихи)
  segments.push({ bits: '101', guard: true });

  for (let i = 0; i < 6; i += 1) {
    const ch = leftDigits[i];
    const bits = parity[i] === 'G' ? G_CODES[ch] : L_CODES[ch];
    segments.push({ bits, guard: false });
  }

  // Центральный разделитель: 01010 (длинные штрихи)
  segments.push({ bits: '01010', guard: true });

  for (let i = 0; i < 6; i += 1) {
    const ch = rightDigits[i];
    segments.push({ bits: R_CODES[ch], guard: false });
  }

  // Правый ограничитель: 101 (длинные штрихи)
  segments.push({ bits: '101', guard: true });

  const bars = [];
  let x = 0;
  segments.forEach((seg) => {
    for (let i = 0; i < seg.bits.length; i += 1) {
      if (seg.bits[i] === '1') {
        bars.push({ x, guard: seg.guard });
      }
      x += 1;
    }
  });

  return { totalModules: x, bars };
}

export function EAN13BarcodeSvg({ value, fallbackId = 1, compact = false }) {
  const code13 = useMemo(() => normalizeEAN13(value, fallbackId), [value, fallbackId]);
  const { totalModules, bars } = useMemo(() => buildEAN13Bars(code13), [code13]);

  const moduleW = compact ? 1.45 : 1.7;
  const normalH = compact ? 38 : 46;
  const guardH = compact ? 44 : 52;
  const textY = guardH + (compact ? 11 : 13);
  const svgW = totalModules * moduleW + 16;
  const svgH = textY + 3;

  const first = code13[0];
  const leftGroup = code13.slice(1, 7);
  const rightGroup = code13.slice(7, 13);

  return (
    <svg
      width={svgW}
      height={svgH}
      viewBox={`0 0 ${svgW} ${svgH}`}
      style={{ display: 'block', maxWidth: '100%', height: 'auto' }}
      aria-label={`EAN-13 ${code13}`}
    >
      <rect x="0" y="0" width={svgW} height={svgH} fill="#ffffff" />
      <g transform="translate(8, 2)">
        {bars.map((b, idx) => (
          <rect
            key={idx}
            x={b.x * moduleW}
            y={0}
            width={moduleW}
            height={b.guard ? guardH : normalH}
            fill="#111827"
          />
        ))}
        <text
          x={-6}
          y={textY}
          fontSize={compact ? 10 : 11}
          fontFamily="monospace"
          fill="#111827"
        >
          {first}
        </text>
        <text
          x={totalModules * moduleW * 0.27}
          y={textY}
          fontSize={compact ? 10 : 11}
          fontFamily="monospace"
          letterSpacing={1.2}
          textAnchor="middle"
          fill="#111827"
        >
          {leftGroup}
        </text>
        <text
          x={totalModules * moduleW * 0.75}
          y={textY}
          fontSize={compact ? 10 : 11}
          fontFamily="monospace"
          letterSpacing={1.2}
          textAnchor="middle"
          fill="#111827"
        >
          {rightGroup}
        </text>
      </g>
    </svg>
  );
}

const PRESETS = [
  { id: '58x40', label: 'Термопринтер 58×40 мм (стандарт)', w: 220, h: 155 },
  { id: '58x30', label: 'Термопринтер 58×30 мм (компакт)', w: 215, h: 125 },
  { id: '80x50', label: 'Термопринтер 80×50 мм (ценник)', w: 265, h: 175 },
];

export default function BarcodeLabelModal({
  open,
  onClose,
  nomList = [],
  initialSelectedId = null,
  localizeUnit,
  t,
}) {
  const [presetId, setPresetId] = useState('58x40');
  const [orgTitle, setOrgTitle] = useState('ООО «Склад-Маркет»');
  const [showPrice, setShowPrice] = useState(true);
  const [showUnit, setShowUnit] = useState(true);
  const [showOrg, setShowOrg] = useState(true);
  const [items, setItems] = useState([]);

  useEffect(() => {
    if (!open) return;
    const defaultNom =
      nomList.find((n) => n.id === initialSelectedId) || nomList[0] || null;
    if (defaultNom) {
      setItems([
        {
          rowId: Date.now() + 1,
          nomId: defaultNom.id,
          count: 1,
        },
      ]);
    } else {
      setItems([]);
    }
  }, [open, initialSelectedId, nomList]);

  const activePreset = useMemo(
    () => PRESETS.find((p) => p.id === presetId) || PRESETS[0],
    [presetId]
  );

  const nomById = useMemo(() => {
    const map = {};
    (nomList || []).forEach((n) => {
      map[n.id] = n;
    });
    return map;
  }, [nomList]);

  const addRow = () => {
    const first = nomList[0];
    if (!first) return;
    setItems((prev) => [
      ...prev,
      {
        rowId: Date.now() + Math.random(),
        nomId: first.id,
        count: 1,
      },
    ]);
  };

  const addAllNom = () => {
    if (!nomList.length) return;
    setItems(
      nomList.map((n, idx) => ({
        rowId: Date.now() + idx + Math.random(),
        nomId: n.id,
        count: 1,
      }))
    );
  };

  const updateRow = (rowId, patch) => {
    setItems((prev) =>
      prev.map((r) => (r.rowId === rowId ? { ...r, ...patch } : r))
    );
  };

  const removeRow = (rowId) => {
    setItems((prev) => prev.filter((r) => r.rowId !== rowId));
  };

  const previewLabels = useMemo(() => {
    const list = [];
    items.forEach((row) => {
      const nom = nomById[row.nomId];
      if (!nom) return;
      const qty = Math.max(1, Number(row.count) || 1);
      const code13 = normalizeEAN13(nom.barcode, nom.id);
      for (let i = 0; i < qty; i += 1) {
        list.push({
          key: `${row.rowId}_${i}`,
          nom,
          code13,
        });
      }
    });
    return list;
  }, [items, nomById]);

  if (!open) return null;

  return (
    <div className="ov" onClick={onClose}>
      <div
        className="dlg"
        style={{ maxWidth: 820, width: '94vw', maxHeight: '90vh', display: 'flex', flexDirection: 'column' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="dlg-h">
          <h2>🏷️ {t.labelPrintTitle}</h2>
          <button type="button" className="btn sm" onClick={onClose}>
            ×
          </button>
        </div>

        <div className="dlg-b" style={{ overflowY: 'auto', flex: 1 }}>
          <div className="grid2">
            <div className="fld">
              <label>{t.printerFormat}</label>
              <select value={presetId} onChange={(e) => setPresetId(e.target.value)}>
                {PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="fld">
              <label>{t.orgHeader}</label>
              <input
                type="text"
                value={orgTitle}
                onChange={(e) => setOrgTitle(e.target.value)}
              />
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 12,
              marginTop: 4,
              marginBottom: 8,
            }}
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, alignItems: 'center' }}>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={showPrice}
                  onChange={(e) => setShowPrice(e.target.checked)}
                />
                <span>{t.printPrice}</span>
              </label>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={showUnit}
                  onChange={(e) => setShowUnit(e.target.checked)}
                />
                <span>{t.fields.unit}</span>
              </label>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={showOrg}
                  onChange={(e) => setShowOrg(e.target.checked)}
                />
                <span>{t.printOrg}</span>
              </label>
            </div>

            <button type="button" className="btn sm" onClick={addAllNom}>
              + {t.addAllItems}
            </button>
          </div>

          <table className="kgrid">
            <thead>
              <tr>
                <th>{t.nomenclature}</th>
                <th>{t.fields.barcode}</th>
                <th className="n">{t.priceRub}</th>
                <th className="n">{t.labelsCount}</th>
                <th style={{ width: 42 }} />
              </tr>
            </thead>
            <tbody>
              {items.map((row) => {
                const nom = nomById[row.nomId] || nomList[0];
                const code13 = nom ? normalizeEAN13(nom.barcode, nom.id) : '';
                return (
                  <tr key={row.rowId}>
                    <td>
                      <select
                        style={{ width: '100%', padding: 5 }}
                        value={row.nomId}
                        onChange={(e) => updateRow(row.rowId, { nomId: Number(e.target.value) })}
                      >
                        {(nomList || []).map((n) => (
                          <option key={n.id} value={n.id}>
                            {n.name}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td style={{ fontFamily: 'monospace' }}>{code13}</td>
                    <td className="n">{money(nom?.price || 0)}</td>
                    <td className="n" style={{ width: 95 }}>
                      <input
                        type="number"
                        className="num"
                        min="1"
                        value={row.count}
                        onChange={(e) => {
                          const v = Math.max(1, Number(String(e.target.value).replace(/\D/g, '')) || 1);
                          updateRow(row.rowId, { count: v });
                        }}
                      />
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn sm"
                        onClick={() => removeRow(row.rowId)}
                        title={t.delete}
                      >
                        ×
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          <div style={{ marginTop: 10, marginBottom: 12 }}>
            <button type="button" className="btn sm" onClick={addRow}>
              + {t.addPosition}
            </button>
          </div>

          <div
            style={{
              fontSize: 12,
              fontWeight: 600,
              color: 'var(--mu)',
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
              marginBottom: 8,
            }}
          >
            {t.labelPreviewTitle}
          </div>

          <div
            id="printLabelsArea"
            style={{
              background: 'var(--bg2, #e8edf2)',
              borderRadius: 8,
              padding: 14,
              display: 'grid',
              gridTemplateColumns: `repeat(auto-fill, minmax(${activePreset.w}px, 1fr))`,
              gap: 12,
            }}
          >
            {previewLabels.map((lbl) => (
              <div
                key={lbl.key}
                style={{
                  background: '#ffffff',
                  color: '#111827',
                  border: '1px dashed #94a3b8',
                  borderRadius: 6,
                  padding: '8px 10px',
                  minHeight: activePreset.h,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  textAlign: 'center',
                }}
              >
                {showOrg && orgTitle.trim() ? (
                  <div
                    style={{
                      fontSize: 9,
                      letterSpacing: '0.05em',
                      color: '#64748b',
                      textTransform: 'uppercase',
                    }}
                  >
                    {orgTitle.trim()}
                  </div>
                ) : (
                  <div style={{ height: 10 }} />
                )}

                <div style={{ fontSize: 13, fontWeight: 700, lineHeight: 1.2, margin: '4px 0' }}>
                  {lbl.nom.name}
                  {showUnit ? ` (${localizeUnit(lbl.nom.unit)})` : ''}
                </div>

                <EAN13BarcodeSvg value={lbl.code13} fallbackId={lbl.nom.id} compact />

                {showPrice && (
                  <div style={{ fontSize: 12, fontWeight: 700, marginTop: 2 }}>
                    {money(lbl.nom.price || 0)} ₽
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="dlg-f">
          <strong>
            {t.totalLabelsToPrint}: {previewLabels.length} {t.defaultUnit}
          </strong>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn" onClick={onClose}>
              {t.close}
            </button>
            <button
              type="button"
              className="btn primary"
              onClick={() => window.print()}
            >
              🖨️ {t.printButton}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}