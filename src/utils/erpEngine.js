// src/utils/erpEngine.js
export const iso = (n) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
};

export const dt = (s) => (s ? s.split('-').reverse().join('.') : '');
export const money = (n) =>
  Number(n || 0).toLocaleString('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const numFmt = (n) =>
  Number(n || 0).toLocaleString('ru-RU', { maximumFractionDigits: 3 });

export const DOC = {
  in: { t: 'Приходные накладные', cp: 1, p: 'ПН', sign: 1 },
  rc: { t: 'Накладные возврата покупателей', cp: 1, p: 'ВП', sign: 1 },
  out: { t: 'Расходные накладные', cp: 1, p: 'РН', sign: -1 },
  rs: { t: 'Накладные возврата поставщикам', cp: 1, p: 'ВС', sign: -1 },
  mv: { t: 'Накладные перемещения', cp: 0, p: 'НП', mv: 1 },
  inv: { t: 'Акты инвентаризации', cp: 0, p: 'АИ', inv: 1 },
  po: { t: 'Акты оприходования', cp: 0, p: 'АО', sign: 1 },
  wo: { t: 'Акты списания', cp: 0, p: 'АС', sign: -1 },
};

export const REF = {
  nom: {
    t: 'Номенклатура',
    f: [
      ['name', 'Наименование'],
      ['barcode', 'Штрихкод'],
      ['unit', 'Ед.'],
      ['price', 'Цена, ₽', 'number'],
      ['minQty', 'Мин. остаток', 'number'],
    ],
  },
  wh: { t: 'Склады', f: [['name', 'Наименование']] },
  cp: { t: 'Контрагенты', f: [['name', 'Наименование'], ['inn', 'ИНН']] },
};

export const NAV = [
  ['Поступления', ['in', 'rc']],
  ['Расходы', ['out', 'rs']],
  ['Внутренние документы', ['mv', 'inv', 'po', 'wo']],
  ['Склад и отчёты', ['stock']],
  ['Справочники', ['nom', 'wh', 'cp']],
];

export const DOC_COLS = [
  { id: 'date', label: 'Дата' },
  { id: 'num', label: 'Номер' },
  { id: 'cp', label: 'Контрагент' },
  { id: 'wh', label: 'Склад' },
  { id: 'whTo', label: 'Склад получатель' },
  { id: 'basis', label: 'Основание' },
  { id: 'posCnt', label: 'Поз.' },
  { id: 'sum', label: 'Сумма с НДС' },
  { id: 'posted', label: 'Статус' },
  { id: 'note', label: 'Комментарий' },
];

export function seed() {
  const nom = [
    { id: 1, name: 'Молоко 3,2%, 1 л', barcode: '4607001122334', unit: 'шт', price: 89, minQty: 20 },
    { id: 2, name: 'Хлеб пшеничный', barcode: '4607001122341', unit: 'шт', price: 45, minQty: 15 },
    { id: 3, name: 'Сыр «Российский»', barcode: '4607001122358', unit: 'кг', price: 640, minQty: 5 },
    { id: 4, name: 'Кофе зерновой 1 кг', barcode: '4607001122365', unit: 'шт', price: 1450, minQty: 3 },
    { id: 5, name: 'Сахар 1 кг', barcode: '4607001122372', unit: 'шт', price: 78, minQty: 10 },
  ];
  const wh = [
    { id: 1, name: 'Основной склад' },
    { id: 2, name: 'Торговый зал' },
  ];
  const cp = [
    { id: 1, name: 'ООО «Рассвет»', inn: '7701234567' },
    { id: 2, name: 'ИП Смирнов А. В.', inn: '502912345678' },
    { id: 3, name: 'ООО «Вкусный день»', inn: '7802345678' },
  ];
  const mk = (k, i, cpid, n, l, post, whId = 1, whTo = 0, basis = '', note = '') => ({
    id: k.charCodeAt(0) * 1000 + i,
    date: iso(n),
    num: DOC[k].p + '-' + String(i).padStart(4, '0'),
    cp: cpid,
    wh: whId,
    whTo,
    basis,
    note,
    lines: l,
    posted: post,
  });
  const docs = {};
  Object.keys(DOC).forEach((k) => (docs[k] = []));
  docs.in = [
    mk('in', 1, 1, 9, [{ n: 1, q: 120, p: 62 }, { n: 2, q: 80, p: 30 }], 1, 1, 0, '', 'Основная поставка'),
    mk('in', 2, 3, 5, [{ n: 3, q: 15, p: 520 }, { n: 5, q: 40, p: 60 }], 1, 1, 0, '', ''),
    mk('in', 3, 2, 1, [{ n: 4, q: 10, p: 1180 }], 0, 1, 0, '', 'Черновик приёмки'),
  ];
  docs.out = [
    mk('out', 1, 3, 7, [{ n: 1, q: 30, p: 89 }, { n: 2, q: 20, p: 45 }], 1, 2, 0, '', 'Реализация зал'),
    mk('out', 2, 1, 2, [{ n: 4, q: 3, p: 1450 }], 0, 1, 0, '', 'Черновик отгрузки'),
  ];
  docs.wo = [mk('wo', 1, 0, 3, [{ n: 2, q: 4, p: 30 }], 1, 2, 0, '', 'Брак при выкладке')];
  return { nom, wh, cp, docs, seq: 2000 };
}

export const docSum = (d) =>
  (d.lines || []).reduce((a, l) => a + (Number(l.inv ? l.fact : l.q) || 0) * (Number(l.p) || 0), 0);

export function calcStock(S) {
  const map = {};
  const add = (whId, nomId, q) => {
    if (!whId || !nomId) return;
    const k = whId + '_' + nomId;
    map[k] = (map[k] || 0) + Number(q || 0);
  };
  Object.entries(DOC).forEach(([k, D]) => {
    (S.docs[k] || []).forEach((d) => {
      if (!d.posted) return;
      d.lines.forEach((l) => {
        if (D.mv) {
          add(d.wh, l.n, -(Number(l.q) || 0));
          add(d.whTo, l.n, Number(l.q) || 0);
        } else if (D.inv) {
          const diff = (Number(l.fact) || 0) - (Number(l.q) || 0);
          add(d.wh, l.n, diff);
        } else if (D.sign) {
          add(d.wh, l.n, D.sign * (Number(l.q) || 0));
        }
      });
    });
  });
  return map;
}

export function calcEAN13CheckDigit(base12) {
  const digits = String(base12).replace(/\D/g, '').padEnd(12, '0').slice(0, 12);
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    const d = Number(digits[i]);
    sum += i % 2 === 0 ? d : d * 3;
  }
  return (10 - (sum % 10)) % 10;
}

export function generateEAN13(nomList, seedId = null) {
  const used = new Set(nomList.map((n) => String(n.barcode || '').trim()));
  const num = seedId ? Number(seedId) : nomList.length + 1;
  for (let attempt = 0; attempt < 5000; attempt++) {
    const body = String(num + attempt).padStart(9, '0').slice(-9);
    const base12 = '200' + body;
    const full = base12 + calcEAN13CheckDigit(base12);
    if (!used.has(full)) return full;
  }
  const rnd = '200' + String(Math.floor(100000000 + Math.random() * 899999999));
  return rnd + calcEAN13CheckDigit(rnd);
}