import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import BarcodeLabelModal, { normalizeEAN13 } from '../components/BarcodeLabelModal';
import {
  DOC,
  DOC_COLS,
  NAV,
  REF,
  calcStock,
  docSum,
  dt,
  iso,
  money,
  numFmt,
  seed,
} from '../utils/erpEngine';

const STORAGE_KEY = 'erp-demo-v2';
const PREFS_KEY = 'erp-prefs-v2';
const THEME_KEY = 'erp-theme-v2';
const LANG_KEY = 'erp-lang-v2';
const CUSTOM_TITLES_KEY = 'erp-custom-titles-v2';

const LANGS = [
  { code: 'ru', label: 'Русский', short: 'RU' },
  { code: 'en', label: 'English', short: 'EN' },
  { code: 'uz', label: 'Oʻzbekcha', short: 'UZ' },
];

const I18N = {
  ru: {
    brand: 'Склад — ERP',
    localDb: 'Локальная база',
    themeDark: 'Тёмная',
    themeLight: 'Светлая',
    undo: 'Отменить',
    undoTitle: 'Отменить последнее действие (Ctrl+Z)',
    undoEmpty: 'Нечего отменять',
    backup: 'Бэкап',
    restore: 'Загрузить',
    newTab: 'Новая вкладка',
    closeTab: 'Закрыть вкладку',
    close: 'Закрыть',
    stockTitle: 'Остатки на складах',
    periodRub: 'Учётный период · RUB',
    create: 'Создать',
    edit: 'Изменить',
    copy: 'Копировать',
    onBasis: 'На основании',
    post: 'Провести',
    unpost: 'Отменить проведение',
    delete: 'Удалить',
    totals: 'Итоги',
    columns: 'Колонки',
    barcodes: 'Этикетки',
    tsd: 'ТСД',
    tsdDocType: 'Тип документа',
    tsdSearchLabel: 'EAN-13 / Номенклатура',
    tsdHint: 'Сканируйте штрихкод или введите название...',
    tsdStock: 'остаток',
    tsdNoBarcode: 'без штрихкода',
    tsdEmpty: 'Список сканирования пуст',
    searchPlaceholder: 'Поиск по номеру, контрагенту, названию, штрихкоду...',
    all: 'Все',
    posted: 'Проведённые',
    drafts: 'Черновики',
    allWh: 'Все склады',
    lowStock: 'Ниже минимума',
    zeroStock: 'Нулевые / минус',
    specTitle: 'Спецификация документа',
    selectDocHint: 'Выберите документ в таблице выше',
    sumLabel: 'Сумма',
    recordsCount: 'Записей',
    stockCount: 'Позиций в отчёте',
    hotkeys: 'Ins — создать · F2 — изменить · Del — удалить · Alt+T — ТСД · Ctrl+Z — отмена',
    undone: 'Отменено',
    saved: 'Сохранено',
    docPosted: 'Документ проведён',
    docUnposted: 'Проведение отменено',
    copied: 'Создана копия',
    deletedDoc: 'Удалён документ',
    deletedRef: 'Запись удалена',
    noLinesErr: 'Добавьте хотя бы одну строку товара',
    nameReqErr: 'Укажите наименование',
    backupExported: 'Резервная копия скачана',
    backupLoaded: 'База успешно загружена',
    badJsonErr: 'Неверный формат файла JSON',
    newDoc: 'Новый документ',
    editDoc: 'Редактирование',
    newRef: 'Новая запись',
    editRef: 'Редактирование записи',
    number: 'Номер',
    date: 'Дата',
    warehouse: 'Склад',
    counterparty: 'Контрагент',
    warehouseTo: 'Склад получатель',
    basis: 'Основание',
    basisPlaceholder: 'Договор, акт или накладная',
    docLines: 'Строки документа',
    addLine: '+ Строка',
    nomenclature: 'Номенклатура',
    qty: 'Кол-во',
    priceRub: 'Цена, ₽',
    total: 'Итого',
    cancel: 'Отмена',
    saveDraft: 'Сохранить черновик',
    postAndClose: 'Провести и закрыть',
    save: 'Сохранить',
    draftBadge: 'Черновик',
    postedBadge: 'Проведён',
    docsInFilter: 'Документов',
    totalByFilter: 'Итого по отбору',
    defaultUnit: 'шт',
    labelPrintTitle: 'Печать этикеток и ценников со штрихкодами',
    printerFormat: 'Формат принтера / размер этикетки',
    orgHeader: 'Заголовок / Организация на этикетке',
    printPrice: 'Печатать цену',
    printOrg: 'Название организации',
    addAllItems: 'Добавить все товары',
    labelsCount: 'Этикеток, шт',
    addPosition: 'Добавить позицию',
    labelPreviewTitle: 'Предпросмотр этикеток (готово к сканированию с экрана или бумаги)',
    totalLabelsToPrint: 'Всего этикеток к печати',
    printButton: 'Печать на принтер',
    units: {
      шт: 'шт',
      уп: 'уп',
      кг: 'кг',
      л: 'л',
      м: 'м',
    },
    whNames: {
      'Основной склад': 'Основной склад',
    },
    cpNames: {
      'ООО «Рассвет»': 'ООО «Рассвет»',
    },
    docPrefixes: {
      ПН: 'ПН',
      РН: 'РН',
      ПМ: 'ПМ',
      ОП: 'ОП',
      СП: 'СП',
      ВП: 'ВП',
      ВС: 'ВС',
      ИН: 'ИН',
    },
    nav: {
      'Документы': 'Документы',
      'Склад и остатки': 'Склад и остатки',
      'Справочники': 'Справочники',
    },
    views: {
      in: 'Поступление товаров',
      out: 'Реализация товаров',
      mv: 'Перемещение товаров',
      po: 'Оприходование',
      wo: 'Списание',
      rc: 'Возврат от покупателя',
      rs: 'Возврат поставщику',
      inv: 'Инвентаризация',
      stock: 'Остатки на складах',
      nom: 'Номенклатура',
      cp: 'Контрагенты',
      wh: 'Склады',
    },
    cols: {
      date: 'Дата',
      num: 'Номер',
      cp: 'Контрагент',
      wh: 'Склад',
      whTo: 'Склад получатель',
      basis: 'Основание',
      posCnt: 'Позиций',
      sum: 'Сумма',
      posted: 'Статус',
      note: 'Примечание',
    },
    fields: {
      name: 'Наименование',
      unit: 'Ед. изм.',
      price: 'Цена',
      minQty: 'Мин. остаток',
      barcode: 'Штрихкод EAN-13',
      inn: 'ИНН',
      phone: 'Телефон',
      address: 'Адрес',
    },
  },
  en: {
    brand: 'Warehouse — ERP',
    localDb: 'Local DB',
    themeDark: 'Dark',
    themeLight: 'Light',
    undo: 'Undo',
    undoTitle: 'Undo last action (Ctrl+Z)',
    undoEmpty: 'Nothing to undo',
    backup: 'Backup',
    restore: 'Load',
    newTab: 'New tab',
    closeTab: 'Close tab',
    close: 'Close',
    stockTitle: 'Warehouse Stock',
    periodRub: 'Accounting period · RUB',
    create: 'Create',
    edit: 'Edit',
    copy: 'Duplicate',
    onBasis: 'Create based on',
    post: 'Post',
    unpost: 'Unpost',
    delete: 'Delete',
    totals: 'Totals',
    columns: 'Columns',
    barcodes: 'Labels',
    tsd: 'MDC',
    tsdDocType: 'Document type',
    tsdSearchLabel: 'EAN-13 / Item',
    tsdHint: 'Scan barcode or type item name...',
    tsdStock: 'stock',
    tsdNoBarcode: 'no barcode',
    tsdEmpty: 'Scanned items list is empty',
    searchPlaceholder: 'Search by number, counterparty, name, barcode...',
    all: 'All',
    posted: 'Posted',
    drafts: 'Drafts',
    allWh: 'All warehouses',
    lowStock: 'Below minimum',
    zeroStock: 'Zero / negative',
    specTitle: 'Document specification',
    selectDocHint: 'Select a document in the table above',
    sumLabel: 'Amount',
    recordsCount: 'Records',
    stockCount: 'Stock rows',
    hotkeys: 'Ins — create · F2 — edit · Del — delete · Alt+T — MDC · Ctrl+Z — undo',
    undone: 'Undone',
    saved: 'Saved',
    docPosted: 'Document posted',
    docUnposted: 'Document unposted',
    copied: 'Created copy',
    deletedDoc: 'Deleted document',
    deletedRef: 'Record deleted',
    noLinesErr: 'Add at least one item row',
    nameReqErr: 'Enter a name',
    backupExported: 'Backup downloaded',
    backupLoaded: 'Database loaded',
    badJsonErr: 'Invalid JSON file format',
    newDoc: 'New document',
    editDoc: 'Editing',
    newRef: 'New record',
    editRef: 'Editing record',
    number: 'Number',
    date: 'Date',
    warehouse: 'Warehouse',
    counterparty: 'Counterparty',
    warehouseTo: 'Destination warehouse',
    basis: 'Basis',
    basisPlaceholder: 'Contract, act or invoice',
    docLines: 'Document lines',
    addLine: '+ Row',
    nomenclature: 'Item',
    qty: 'Qty',
    priceRub: 'Price, ₽',
    total: 'Total',
    cancel: 'Cancel',
    saveDraft: 'Save draft',
    postAndClose: 'Post & close',
    save: 'Save',
    draftBadge: 'Draft',
    postedBadge: 'Posted',
    docsInFilter: 'Documents',
    totalByFilter: 'Filtered total',
    defaultUnit: 'pcs',
    labelPrintTitle: 'Barcode Labels & Price Tags Printing',
    printerFormat: 'Printer format / label size',
    orgHeader: 'Header / Organization on label',
    printPrice: 'Print price',
    printOrg: 'Organization name',
    addAllItems: 'Add all items',
    labelsCount: 'Labels, pcs',
    addPosition: 'Add item',
    labelPreviewTitle: 'Label preview (ready to scan from screen or print)',
    totalLabelsToPrint: 'Total labels to print',
    printButton: 'Print to printer',
    units: {
      шт: 'pcs',
      уп: 'pack',
      кг: 'kg',
      л: 'l',
      м: 'm',
    },
    whNames: {
      'Основной склад': 'Main Warehouse',
    },
    cpNames: {
      'ООО «Рассвет»': 'Rassvet LLC',
    },
    docPrefixes: {
      ПН: 'GR',
      РН: 'SH',
      ПМ: 'TR',
      ОП: 'SR',
      СП: 'WO',
      ВП: 'CR',
      ВС: 'SRT',
      ИН: 'INV',
    },
    nav: {
      'Документы': 'Documents',
      'Склад и остатки': 'Warehouse & Stock',
      'Справочники': 'Directories',
    },
    views: {
      in: 'Goods Receipt',
      out: 'Sales Shipment',
      mv: 'Stock Transfer',
      po: 'Inventory Surplus',
      wo: 'Write-Off Act',
      rc: 'Customer Return',
      rs: 'Supplier Return',
      inv: 'Stocktaking',
      stock: 'Warehouse Stock',
      nom: 'Nomenclature',
      cp: 'Counterparties',
      wh: 'Warehouses',
    },
    cols: {
      date: 'Date',
      num: 'Number',
      cp: 'Counterparty',
      wh: 'Warehouse',
      whTo: 'To Warehouse',
      basis: 'Basis',
      posCnt: 'Items',
      sum: 'Amount',
      posted: 'Status',
      note: 'Note',
    },
    fields: {
      name: 'Name',
      unit: 'Unit',
      price: 'Price',
      minQty: 'Min Qty',
      barcode: 'Barcode EAN-13',
      inn: 'Tax ID',
      phone: 'Phone',
      address: 'Address',
    },
  },
  uz: {
    brand: 'Ombor — ERP',
    localDb: 'Mahalliy baza',
    themeDark: 'Tungi',
    themeLight: 'Kunduzgi',
    undo: 'Bekor qilish',
    undoTitle: 'Oxirgi amalni bekor qilish (Ctrl+Z)',
    undoEmpty: 'Bekor qilish uchun amal yoʻq',
    backup: 'Zaxira',
    restore: 'Yuklash',
    newTab: 'Yangi ichki oyna',
    closeTab: 'Oynani yopish',
    close: 'Yopish',
    stockTitle: 'Ombor qoldiqlari',
    periodRub: 'Hisob davri · RUB',
    create: 'Yaratish',
    edit: 'Oʻzgartirish',
    copy: 'Nusxalash',
    onBasis: 'Asosida yaratish',
    post: 'Oʻtkazish',
    unpost: 'Oʻtkazmani bekor qilish',
    delete: 'Oʻchirish',
    totals: 'Jami',
    columns: 'Ustunlar',
    barcodes: 'Yorliqlar',
    tsd: 'TSD',
    tsdDocType: 'Hujjat turi',
    tsdSearchLabel: 'EAN-13 / Nomenklatura',
    tsdHint: 'Shtrix-kodni skanerlang yoki nomini kiriting...',
    tsdStock: 'qoldiq',
    tsdNoBarcode: 'shtrix-kodsiz',
    tsdEmpty: 'Skanerlangan mahsulotlar roʻyxati boʻsh',
    searchPlaceholder: 'Raqam, kontragent, nomi, shtrix-kod boʻyicha qidiruv...',
    all: 'Barchasi',
    posted: 'Oʻtkazilgan',
    drafts: 'Qoralamalar',
    allWh: 'Barcha omborlar',
    lowStock: 'Minimumdan kam',
    zeroStock: 'Nol / manfiy',
    specTitle: 'Hujjat spetsifikatsiyasi',
    selectDocHint: 'Yuqoridagi jadvaldan hujjatni tanlang',
    sumLabel: 'Summa',
    recordsCount: 'Yozuvlar',
    stockCount: 'Qatorlar soni',
    hotkeys: 'Ins — yaratish · F2 — oʻzgartirish · Del — oʻchirish · Alt+T — TSD · Ctrl+Z — bekor qilish',
    undone: 'Bekor qilindi',
    saved: 'Saqlandi',
    docPosted: 'Hujjat oʻtkazildi',
    docUnposted: 'Oʻtkazma bekor qilindi',
    copied: 'Nusxa yaratildi',
    deletedDoc: 'Hujjat oʻchirildi',
    deletedRef: 'Yozuv oʻchirildi',
    noLinesErr: 'Kamida bitta tovar qatorini qoʻshing',
    nameReqErr: 'Nomini kiriting',
    backupExported: 'Zaxira nusxa yuklab olindi',
    backupLoaded: 'Baza muvaffaqiyatli yuklandi',
    badJsonErr: 'JSON fayl formati notoʻgʻri',
    newDoc: 'Yangi hujjat',
    editDoc: 'Tahrirlash',
    newRef: 'Yangi yozuv',
    editRef: 'Yozuvni tahrirlash',
    number: 'Raqam',
    date: 'Sana',
    warehouse: 'Ombor',
    counterparty: 'Kontragent',
    warehouseTo: 'Qabul qiluvchi ombor',
    basis: 'Asos',
    basisPlaceholder: 'Shartnoma, dalolatnoma yoki hisob-faktura',
    docLines: 'Hujjat satrlari',
    addLine: '+ Satr',
    nomenclature: 'Nomenklatura',
    qty: 'Miqdor',
    priceRub: 'Narx, ₽',
    total: 'Jami',
    cancel: 'Bekor qilish',
    saveDraft: 'Qoralama saqlash',
    postAndClose: 'Oʻtkazish va yopish',
    save: 'Saqlash',
    draftBadge: 'Qoralama',
    postedBadge: 'Oʻtkazilgan',
    docsInFilter: 'Hujjatlar',
    totalByFilter: 'Tanlanma boʻyicha jami',
    defaultUnit: 'dona',
    labelPrintTitle: 'Shtrix-kodli yorliqlar va narxnomalarni chop etish',
    printerFormat: 'Printer formati / yorliq oʻlchami',
    orgHeader: 'Yorliqdagi sarlavha / Tashkilot',
    printPrice: 'Narxni chop etish',
    printOrg: 'Tashkilot nomi',
    addAllItems: 'Barcha mahsulotlarni qoʻshish',
    labelsCount: 'Yorliqlar, dona',
    addPosition: 'Pozitsiya qoʻshish',
    labelPreviewTitle: 'Yorliqlar koʻrinishi (ekrandan yoki qogʻozdan skanerlashga tayyor)',
    totalLabelsToPrint: 'Chop etiladigan yorliqlar soni',
    printButton: 'Printerga chop etish',
    units: {
      шт: 'dona',
      уп: 'qadoq',
      кг: 'kg',
      л: 'l',
      м: 'm',
    },
    whNames: {
      'Основной склад': 'Asosiy ombor',
    },
    cpNames: {
      'ООО «Рассвет»': '«Rassvet» MChJ',
    },
    docPrefixes: {
      ПН: 'TK',
      РН: 'RL',
      ПМ: 'KO',
      ОП: 'KT',
      СП: 'CH',
      ВП: 'XK',
      ВС: 'YK',
      ИН: 'INV',
    },
    nav: {
      'Документы': 'Hujjatlar',
      'Склад и остатки': 'Ombor va qoldiqlar',
      'Справочники': 'Maʼlumotnomalar',
    },
    views: {
      in: 'Tovarlar kirim qilish',
      out: 'Tovarlar realizatsiyasi',
      mv: 'Tovarlar koʻchirish',
      po: 'Kirim qilish (ortiqcha)',
      wo: 'Hisobdan chiqarish',
      rc: 'Xaridordan qaytish',
      rs: 'Yetkazib beruvchiga qaytarish',
      inv: 'Inventarizatsiya',
      stock: 'Ombor qoldiqlari',
      nom: 'Nomenklatura',
      cp: 'Kontragentlar',
      wh: 'Omborlar',
    },
    cols: {
      date: 'Sana',
      num: 'Raqam',
      cp: 'Kontragent',
      wh: 'Ombor',
      whTo: 'Qabul qiluvchi ombor',
      basis: 'Asos',
      posCnt: 'Pozitsiyalar',
      sum: 'Summa',
      posted: 'Holat',
      note: 'Izoh',
    },
    fields: {
      name: 'Nomi',
      unit: 'Oʻlchov birligi',
      price: 'Narx',
      minQty: 'Min. qoldiq',
      barcode: 'Shtrix-kod EAN-13',
      inn: 'STIR (ИНН)',
      phone: 'Telefon',
      address: 'Manzil',
    },
  },
};

function sanitizeNumberInput(raw) {
  if (raw === '' || raw === null || raw === undefined) return '';
  let str = String(raw).replace(',', '.');
  str = str.replace(/^0+(?=\d)/, '');
  return str;
}

function LangFlag({ lang }) {
  const code = lang?.code;

  if (code === 'en') {
    return (
      <svg
        width="18"
        height="12"
        viewBox="0 0 18 12"
        style={{ display: 'block', borderRadius: 2, flexShrink: 0 }}
      >
        <rect x="0" y="0" width="18" height="12" fill="#012169" />
        <line x1="0" y1="0" x2="18" y2="12" stroke="#ffffff" strokeWidth="2.4" />
        <line x1="18" y1="0" x2="0" y2="12" stroke="#ffffff" strokeWidth="2.4" />
        <line x1="0" y1="0" x2="18" y2="12" stroke="#c8102e" strokeWidth="1.2" />
        <line x1="18" y1="0" x2="0" y2="12" stroke="#c8102e" strokeWidth="1.2" />
        <rect x="7.5" y="0" width="3" height="12" fill="#ffffff" />
        <rect x="0" y="4.5" width="18" height="3" fill="#ffffff" />
        <rect x="8.1" y="0" width="1.8" height="12" fill="#c8102e" />
        <rect x="0" y="5.1" width="18" height="1.8" fill="#c8102e" />
      </svg>
    );
  }

  if (code === 'uz') {
    return (
      <svg
        width="18"
        height="12"
        viewBox="0 0 18 12"
        style={{ display: 'block', borderRadius: 2, flexShrink: 0 }}
      >
        <rect x="0" y="0" width="18" height="3.7" fill="#0099b5" />
        <rect x="0" y="3.7" width="18" height="0.6" fill="#ce1126" />
        <rect x="0" y="4.3" width="18" height="3.4" fill="#ffffff" />
        <rect x="0" y="7.7" width="18" height="0.6" fill="#ce1126" />
        <rect x="0" y="8.3" width="18" height="3.7" fill="#1eb53a" />
        <circle cx="3.3" cy="1.85" r="1.1" fill="#ffffff" />
        <circle cx="3.7" cy="1.85" r="0.9" fill="#0099b5" />
      </svg>
    );
  }

  return (
    <svg
      width="18"
      height="12"
      viewBox="0 0 18 12"
      style={{ display: 'block', borderRadius: 2, flexShrink: 0 }}
    >
      <rect x="0" y="0" width="18" height="4" fill="#ffffff" />
      <rect x="0" y="4" width="18" height="4" fill="#0039a6" />
      <rect x="0" y="8" width="18" height="4" fill="#d52b1e" />
    </svg>
  );
}

function defaultPref(view) {
  const isDocView = !!DOC[view];
  return {
    q: '',
    status: 'all',
    wh: 0,
    sortBy: isDocView ? 'date' : 'name',
    sortDir: 'desc',
    cols: DOC_COLS.filter((c) => c.id !== 'whTo' && c.id !== 'note').map((c) => c.id),
  };
}

export default function HomePage() {
  const [S, setS] = useState(() => seed());
  const [hydrated, setHydrated] = useState(false);

  const [tabs, setTabs] = useState([{ id: 1, view: 'in', sel: null }]);
  const [activeTabId, setActiveTabId] = useState(1);
  const [prefs, setPrefs] = useState({});

  const [customTitles, setCustomTitles] = useState({});
  const [editingTitleTarget, setEditingTitleTarget] = useState(null);
  const [draftTitleValue, setDraftTitleValue] = useState('');

  const [undoStack, setUndoStack] = useState([]);
  const [toasts, setToasts] = useState([]);
  const [showTotals, setShowTotals] = useState(false);
  const [openMenu, setOpenMenu] = useState('');
  const [sideOpen, setSideOpen] = useState(false);
  const [theme, setTheme] = useState('light');
  const [lang, setLang] = useState('ru');
  const [modal, setModal] = useState(null);
  const [labelsModalOpen, setLabelsModalOpen] = useState(false);

  const [tsdOpen, setTsdOpen] = useState(false);
  const [tsdWh, setTsdWh] = useState(1);
  const [tsdDocType, setTsdDocType] = useState('in');
  const [tsdQuery, setTsdQuery] = useState('');
  const [tsdQty, setTsdQty] = useState(1);
  const [tsdItems, setTsdItems] = useState([]);

  const restoreInputRef = useRef(null);
  const langMenuRef = useRef(null);

  const t = useMemo(() => I18N[lang] || I18N.ru, [lang]);
  const currentLangObj = useMemo(
    () => LANGS.find((item) => item.code === lang) || LANGS[0],
    [lang]
  );

  const localizeWhName = useCallback(
    (name) => (name && t.whNames?.[name]) || name || '—',
    [t]
  );

  const localizeCpName = useCallback(
    (name) => (name && t.cpNames?.[name]) || name || '—',
    [t]
  );

  const localizeUnit = useCallback(
    (unit) => (unit && t.units?.[unit]) || unit || t.defaultUnit,
    [t]
  );

  const localizeDocNum = useCallback(
    (num) => {
      if (!num) return '';
      const str = String(num);
      const match = str.match(/^([А-ЯA-Z]+)(-\d+)$/i);
      if (!match) return str;
      const prefix = match[1].toUpperCase();
      const mapped = t.docPrefixes?.[prefix];
      return mapped ? `${mapped}${match[2]}` : str;
    },
    [t]
  );

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setS(JSON.parse(raw));
    } catch {}
    try {
      const rawPrefs = localStorage.getItem(PREFS_KEY);
      if (rawPrefs) setPrefs(JSON.parse(rawPrefs));
    } catch {}
    try {
      const savedTitles = localStorage.getItem(CUSTOM_TITLES_KEY);
      if (savedTitles) setCustomTitles(JSON.parse(savedTitles));
    } catch {}
    try {
      const savedTheme = localStorage.getItem(THEME_KEY);
      const initialTheme = savedTheme === 'dark' ? 'dark' : 'light';
      setTheme(initialTheme);
      document.documentElement.setAttribute('data-theme', initialTheme);
    } catch {}
    try {
      const savedLang = localStorage.getItem(LANG_KEY);
      if (savedLang === 'ru' || savedLang === 'en' || savedLang === 'uz') {
        setLang(savedLang);
      }
    } catch {}
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(S));
    } catch {}
  }, [S, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch {}
  }, [prefs, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(CUSTOM_TITLES_KEY, JSON.stringify(customTitles));
    } catch {}
  }, [customTitles, hydrated]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    if (!hydrated) return;
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {}
  }, [theme, hydrated]);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('lang', lang);
    }
    if (!hydrated) return;
    try {
      localStorage.setItem(LANG_KEY, lang);
    } catch {}
  }, [lang, hydrated]);

  useEffect(() => {
    const onDocClick = (e) => {
      if (openMenu === 'lang' && langMenuRef.current && !langMenuRef.current.contains(e.target)) {
        setOpenMenu('');
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [openMenu]);

  const notify = useCallback((text, type = '', canUndo = false) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, text, type, canUndo }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4200);
  }, []);

  const commitState = useCallback((label, updater, canUndo = true) => {
    setS((prev) => {
      const snapshot = JSON.stringify(prev);
      if (canUndo) {
        setUndoStack((u) => [...u.slice(-24), { label, snapshot }]);
      }
      return typeof updater === 'function' ? updater(prev) : updater;
    });
  }, []);

  const handleUndo = useCallback(() => {
    setUndoStack((prev) => {
      if (!prev.length) return prev;
      const last = prev[prev.length - 1];
      setS(JSON.parse(last.snapshot));
      notify(`${t.undone}: ${last.label}`, 'ok', false);
      return prev.slice(0, -1);
    });
  }, [notify, t.undone]);

  const activeTab = useMemo(
    () => tabs.find((tab) => tab.id === activeTabId) || tabs[0],
    [tabs, activeTabId]
  );

  const currentView = activeTab?.view || 'in';
  const selectedId = activeTab?.sel ?? null;
  const isDocView = !!DOC[currentView];
  const isRefView = !!REF[currentView];

  const setSelectedId = useCallback(
    (id) => {
      setTabs((prev) =>
        prev.map((tab) => (tab.id === activeTabId ? { ...tab, sel: id } : tab))
      );
    },
    [activeTabId]
  );

  const pref = useMemo(
    () => ({ ...defaultPref(currentView), ...(prefs[currentView] || {}) }),
    [prefs, currentView]
  );

  const updatePref = useCallback(
    (patch) => {
      setPrefs((prev) => ({
        ...prev,
        [currentView]: { ...defaultPref(currentView), ...(prev[currentView] || {}), ...patch },
      }));
    },
    [currentView]
  );

  const byId = useCallback(
    (listKey, id) => (S[listKey] || []).find((x) => x.id === Number(id)),
    [S]
  );

  const stockMap = useMemo(() => calcStock(S), [S]);

  const rows = useMemo(() => {
    const q = (pref.q || '').trim().toLowerCase();
    let list = [];

    if (isDocView) {
      list = (S.docs[currentView] || []).filter((d) => {
        if (pref.status === 'posted' && !d.posted) return false;
        if (pref.status === 'draft' && d.posted) return false;
        if (pref.wh && Number(d.wh) !== Number(pref.wh) && Number(d.whTo) !== Number(pref.wh)) {
          return false;
        }
        if (q) {
          const cpRaw = byId('cp', d.cp)?.name || '';
          const whRaw = byId('wh', d.wh)?.name || '';
          const hay =
            `${d.num} ${localizeDocNum(d.num)} ${cpRaw} ${localizeCpName(cpRaw)} ` +
            `${whRaw} ${localizeWhName(whRaw)} ${d.basis || ''} ${d.note || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
    } else if (isRefView) {
      list = (S[currentView] || []).filter(
        (r) => !q || JSON.stringify(r).toLowerCase().includes(q)
      );
    }

    const dir = pref.sortDir === 'asc' ? 1 : -1;
    const sb = pref.sortBy;
    return [...list].sort((a, b) => {
      let va = a[sb];
      let vb = b[sb];
      if (sb === 'sum') {
        va = docSum(a);
        vb = docSum(b);
      } else if (sb === 'posCnt') {
        va = a.lines?.length || 0;
        vb = b.lines?.length || 0;
      } else if (sb === 'cp') {
        va = localizeCpName(byId('cp', a.cp)?.name || '');
        vb = localizeCpName(byId('cp', b.cp)?.name || '');
      } else if (sb === 'wh') {
        va = localizeWhName(byId('wh', a.wh)?.name || '');
        vb = localizeWhName(byId('wh', b.wh)?.name || '');
      }
      if (typeof va === 'number' && typeof vb === 'number') return (va - vb) * dir;
      return String(va ?? '').localeCompare(String(vb ?? ''), lang) * dir;
    });
  }, [
    S,
    currentView,
    isDocView,
    isRefView,
    pref,
    byId,
    lang,
    localizeDocNum,
    localizeCpName,
    localizeWhName,
  ]);

  const selectedRow = useMemo(
    () => rows.find((r) => r.id === selectedId) || null,
    [rows, selectedId]
  );

  const viewTitle = useCallback(
    (key) => {
      const custom = customTitles?.[`${lang}_${key}`];
      if (custom && String(custom).trim()) return String(custom).trim();
      if (t.views?.[key]) return t.views[key];
      if (key === 'stock') return t.stockTitle;
      return (DOC[key] || REF[key])?.t || key;
    },
    [t, customTitles, lang]
  );

  const startRename = (targetId, initialValue) => {
    setEditingTitleTarget(targetId);
    setDraftTitleValue(initialValue);
  };

  const commitRename = (key, value) => {
    const clean = String(value || '').trim();
    const storageKey = `${lang}_${key}`;
    setCustomTitles((prev) => {
      const next = { ...prev };
      if (!clean) {
        delete next[storageKey];
      } else {
        next[storageKey] = clean;
      }
      return next;
    });
    setEditingTitleTarget(null);
    setDraftTitleValue('');
  };

  const cancelRename = () => {
    setEditingTitleTarget(null);
    setDraftTitleValue('');
  };

  const colLabel = useCallback((col) => t.cols?.[col.id] || col.label, [t]);
  const fieldLabel = useCallback((field, fallback) => t.fields?.[field] || fallback, [t]);

  const viewCount = (key) => {
    if (DOC[key]) return (S.docs[key] || []).length;
    if (REF[key]) return (S[key] || []).length;
    return null;
  };

  const goView = (key) => {
    setTabs((prev) =>
      prev.map((tab) => (tab.id === activeTabId ? { ...tab, view: key, sel: null } : tab))
    );
    setOpenMenu('');
    setSideOpen(false);
  };

  const addTab = () => {
    const id = Date.now() + Math.floor(Math.random() * 999);
    setTabs((prev) => [...prev, { id, view: currentView, sel: null }]);
    setActiveTabId(id);
  };

  const closeTab = (e, id) => {
    e.stopPropagation();
    if (tabs.length <= 1) return;
    const idx = tabs.findIndex((tab) => tab.id === id);
    const next = tabs.filter((tab) => tab.id !== id);
    setTabs(next);
    if (activeTabId === id) {
      setActiveTabId(next[Math.max(0, idx - 1)].id);
    }
  };

  const toggleSort = (field) => {
    if (pref.sortBy === field) {
      updatePref({ sortDir: pref.sortDir === 'asc' ? 'desc' : 'asc' });
    } else {
      updatePref({ sortBy: field, sortDir: 'asc' });
    }
  };

  const sortArrow = (field) =>
    pref.sortBy === field ? (pref.sortDir === 'asc' ? ' ▲' : ' ▼') : '';

  const openDocForm = (edit = false, preset = null) => {
    const defMeta = DOC[currentView];
    const source = preset || (edit && selectedRow ? selectedRow : null);
    const nextSeq = S.seq + 1;
    const draft = source
      ? {
          id: edit && !preset ? source.id : null,
          date: preset ? iso(0) : source.date,
          num: edit && !preset ? source.num : `${defMeta.p}-${String(nextSeq).padStart(4, '0')}`,
          cp: source.cp || S.cp[0]?.id || 0,
          wh: source.wh || S.wh[0]?.id || 1,
          whTo: source.whTo || S.wh[1]?.id || S.wh[0]?.id || 1,
          basis: preset ? `${localizeDocNum(source.num)} (${dt(source.date)})` : source.basis || '',
          note: source.note || '',
          posted: preset ? 0 : source.posted || 0,
          lines: (source.lines || []).map((l) => ({
            n: l.n || S.nom[0]?.id || 1,
            q: l.q ?? 1,
            fact: l.fact ?? l.q ?? 1,
            p: l.p ?? byId('nom', l.n)?.price ?? '',
          })),
        }
      : {
          id: null,
          date: iso(0),
          num: `${defMeta.p}-${String(nextSeq).padStart(4, '0')}`,
          cp: S.cp[0]?.id || 0,
          wh: S.wh[0]?.id || 1,
          whTo: S.wh[1]?.id || S.wh[0]?.id || 1,
          basis: '',
          note: '',
          posted: 0,
          lines: [
            {
              n: S.nom[0]?.id || 1,
              q: 1,
              fact: 1,
              p: S.nom[0]?.price || '',
            },
          ],
        };

    setOpenMenu('');
    setModal({ kind: 'doc', view: currentView, editId: edit && !preset ? source.id : null, draft });
  };

  const openRefForm = (edit = false) => {
    const meta = REF[currentView];
    const src = edit && selectedRow ? selectedRow : null;
    const draft = { id: src?.id || null };
    meta.f.forEach(([key, , type]) => {
      if (src) {
        draft[key] = src[key] ?? '';
      } else {
        draft[key] = type === 'number' ? '' : '';
      }
    });
    if (!src && currentView === 'nom' && !draft.unit) draft.unit = t.defaultUnit;
    setModal({ kind: 'ref', view: currentView, editId: src?.id || null, draft });
  };

  const saveModal = (postImmediately = false) => {
    if (!modal) return;
    if (modal.kind === 'doc') {
      const { view, editId, draft } = modal;
      const cleanLines = (draft.lines || [])
        .filter((l) => Number(l.n) > 0)
        .map((l) => ({
          n: Number(l.n),
          q: Number(l.q) || 0,
          fact: Number(l.fact ?? l.q) || 0,
          p: Number(l.p) || 0,
        }));
      if (!cleanLines.length) {
        notify(t.noLinesErr, 'wr');
        return;
      }
      const docObj = {
        id: editId || S.seq + 1,
        date: draft.date || iso(0),
        num: (draft.num || '').trim() || `${DOC[view].p}-${S.seq + 1}`,
        cp: Number(draft.cp) || 0,
        wh: Number(draft.wh) || 1,
        whTo: Number(draft.whTo) || 0,
        basis: draft.basis || '',
        note: draft.note || '',
        posted: postImmediately ? 1 : Number(draft.posted) || 0,
        lines: cleanLines,
      };
      const displayNum = localizeDocNum(docObj.num);
      commitState(editId ? `${t.editDoc} ${displayNum}` : `${t.newDoc} ${displayNum}`, (prev) => {
        const list = prev.docs[view] || [];
        const nextList = editId
          ? list.map((d) => (d.id === editId ? docObj : d))
          : [docObj, ...list];
        return {
          ...prev,
          seq: editId ? prev.seq : Math.max(prev.seq + 1, docObj.id),
          docs: { ...prev.docs, [view]: nextList },
        };
      });
      setSelectedId(docObj.id);
      setModal(null);
      notify(`${t.saved}: ${displayNum}`, 'ok', true);
    } else {
      const { view, editId, draft } = modal;
      if (!String(draft.name || '').trim()) {
        notify(t.nameReqErr, 'wr');
        return;
      }
      const itemObj = { ...draft, id: editId || S.seq + 1 };
      REF[view].f.forEach(([field, , type]) => {
        if (type === 'number') {
          itemObj[field] = Number(itemObj[field]) || 0;
        }
      });
      commitState(editId ? t.editRef : t.newRef, (prev) => {
        const list = prev[view] || [];
        const nextList = editId
          ? list.map((r) => (r.id === editId ? itemObj : r))
          : [...list, itemObj];
        return {
          ...prev,
          seq: editId ? prev.seq : Math.max(prev.seq + 1, itemObj.id),
          [view]: nextList,
        };
      });
      setSelectedId(itemObj.id);
      setModal(null);
      notify(t.saved, 'ok', true);
    }
  };

  const togglePostDoc = (doc) => {
    if (!doc || !isDocView) return;
    const nextPosted = doc.posted ? 0 : 1;
    const displayNum = localizeDocNum(doc.num);
    commitState(
      `${nextPosted ? t.post : t.unpost} ${displayNum}`,
      (prev) => ({
        ...prev,
        docs: {
          ...prev.docs,
          [currentView]: (prev.docs[currentView] || []).map((d) =>
            d.id === doc.id ? { ...d, posted: nextPosted } : d
          ),
        },
      })
    );
    notify(
      nextPosted ? `${t.docPosted}: ${displayNum}` : `${t.docUnposted}: ${displayNum}`,
      'ok',
      true
    );
  };

  const duplicateDoc = () => {
    if (!selectedRow || !isDocView) return;
    const nextNum = `${DOC[currentView].p}-${String(S.seq + 1).padStart(4, '0')}`;
    const copy = {
      ...selectedRow,
      id: S.seq + 1,
      num: nextNum,
      posted: 0,
      lines: selectedRow.lines.map((l) => ({ ...l })),
    };
    const displayNum = localizeDocNum(copy.num);
    commitState(`${t.copy} ${displayNum}`, (prev) => ({
      ...prev,
      seq: prev.seq + 1,
      docs: { ...prev.docs, [currentView]: [copy, ...(prev.docs[currentView] || [])] },
    }));
    setSelectedId(copy.id);
    notify(`${t.copied}: ${displayNum}`, 'ok', true);
  };

  const createOnBasis = (targetView) => {
    if (!selectedRow || !DOC[targetView]) return;
    setOpenMenu('');
    setTabs((prev) =>
      prev.map((tab) => (tab.id === activeTabId ? { ...tab, view: targetView, sel: null } : tab))
    );
    const nextNum = `${DOC[targetView].p}-${String(S.seq + 1).padStart(4, '0')}`;
    setModal({
      kind: 'doc',
      view: targetView,
      editId: null,
      draft: {
        id: null,
        date: iso(0),
        num: nextNum,
        cp: selectedRow.cp || S.cp[0]?.id || 0,
        wh: targetView === 'mv' ? selectedRow.wh || 1 : selectedRow.whTo || selectedRow.wh || 1,
        whTo: selectedRow.wh === 1 ? 2 : 1,
        basis: `${localizeDocNum(selectedRow.num)} (${dt(selectedRow.date)})`,
        note: '',
        posted: 0,
        lines: (selectedRow.lines || []).map((l) => ({
          n: l.n,
          q: l.q,
          fact: l.fact ?? l.q,
          p: l.p,
        })),
      },
    });
  };

  const deleteSelected = useCallback(() => {
    if (!selectedRow) return;
    if (isDocView) {
      const displayNum = localizeDocNum(selectedRow.num);
      commitState(`${t.delete} ${displayNum}`, (prev) => ({
        ...prev,
        docs: {
          ...prev.docs,
          [currentView]: (prev.docs[currentView] || []).filter((d) => d.id !== selectedRow.id),
        },
      }));
      setSelectedId(null);
      notify(`${t.deletedDoc}: ${displayNum}`, 'wr', true);
    } else if (isRefView) {
      commitState(`${t.delete} «${viewTitle(currentView)}»`, (prev) => ({
        ...prev,
        [currentView]: (prev[currentView] || []).filter((r) => r.id !== selectedRow.id),
      }));
      setSelectedId(null);
      notify(t.deletedRef, 'wr', true);
    }
  }, [
    selectedRow,
    isDocView,
    isRefView,
    currentView,
    commitState,
    setSelectedId,
    notify,
    t,
    viewTitle,
    localizeDocNum,
  ]);

  const matchedTsdNom = useMemo(() => {
    const q = tsdQuery.trim().toLowerCase();
    if (!q) return null;
    const digitsOnly = q.replace(/\D/g, '');
    return (
      (S.nom || []).find((n) => {
        const itemCode = normalizeEAN13(n.barcode, n.id);
        return (
          String(n.barcode || '').trim().toLowerCase() === q ||
          (digitsOnly.length >= 12 && itemCode === normalizeEAN13(digitsOnly, n.id))
        );
      }) ||
      (S.nom || []).find((n) => String(n.name || '').toLowerCase().includes(q)) ||
      null
    );
  }, [S.nom, tsdQuery]);

  const addTsdItem = (nomObj, addCount = Number(tsdQty) || 1) => {
    if (!nomObj || addCount <= 0) return;
    const code13 = normalizeEAN13(nomObj.barcode, nomObj.id);
    setTsdItems((prev) => {
      const idx = prev.findIndex((row) => row.n === nomObj.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], q: (Number(next[idx].q) || 0) + addCount };
        return next;
      }
      return [
        ...prev,
        {
          n: nomObj.id,
          name: nomObj.name,
          unit: nomObj.unit || 'шт',
          barcode: code13,
          p: Number(nomObj.price) || 0,
          q: addCount,
        },
      ];
    });
    setTsdQuery('');
    setTsdQty(1);
  };

  const applyTsdToDoc = (postNow = true) => {
    if (!tsdItems.length) {
      notify(t.noLinesErr, 'wr');
      return;
    }
    const meta = DOC[tsdDocType] || DOC.in;
    const nextSeq = S.seq + 1;
    const newDoc = {
      id: nextSeq,
      date: iso(0),
      num: `${meta.p}-${String(nextSeq).padStart(4, '0')}`,
      cp: S.cp?.[0]?.id || 0,
      wh: Number(tsdWh) || S.wh?.[0]?.id || 1,
      whTo: S.wh?.[1]?.id || S.wh?.[0]?.id || 1,
      basis: t.tsd,
      note: t.tsd,
      posted: postNow ? 1 : 0,
      lines: tsdItems.map((row) => ({
        n: row.n,
        q: Number(row.q) || 0,
        fact: Number(row.q) || 0,
        p: row.p,
      })),
    };

    const displayNum = localizeDocNum(newDoc.num);
    commitState(`${t.tsd} · ${displayNum}`, (prev) => ({
      ...prev,
      seq: prev.seq + 1,
      docs: {
        ...prev.docs,
        [tsdDocType]: [newDoc, ...(prev.docs[tsdDocType] || [])],
      },
    }));

    setTsdItems([]);
    setTsdOpen(false);
    goView(tsdDocType);
    setSelectedId(newDoc.id);
    notify(`${t.saved}: ${displayNum}`, 'ok', true);
  };

  const exportBackup = () => {
    const blob = new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sklad-erp-${iso(0)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify(t.backupExported, 'ok');
  };

  const restoreBackup = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!parsed.nom || !parsed.docs) throw new Error('bad schema');
        commitState(t.restore, () => parsed);
        notify(t.backupLoaded, 'ok', true);
      } catch {
        notify(t.badJsonErr, 'wr');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        handleUndo();
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        if (modal) {
          e.preventDefault();
          saveModal(modal.kind === 'doc');
          return;
        }
        if (tsdOpen && tsdItems.length) {
          e.preventDefault();
          applyTsdToDoc(true);
          return;
        }
      }

      if (e.altKey && e.key.toLowerCase() === 't') {
        e.preventDefault();
        setTsdWh(pref.wh || S.wh?.[0]?.id || 1);
        setTsdOpen((v) => !v);
        return;
      }

      if (labelsModalOpen) {
        if (e.key === 'Escape') setLabelsModalOpen(false);
        return;
      }
      if (modal) {
        if (e.key === 'Escape') setModal(null);
        return;
      }
      if (tsdOpen) {
        if (e.key === 'Escape') setTsdOpen(false);
        return;
      }

      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;

      if (e.key === 'Insert') {
        e.preventDefault();
        if (isDocView) openDocForm(false);
        else if (isRefView) openRefForm(false);
      } else if ((e.key === 'F2' || e.key === 'Enter') && selectedRow) {
        e.preventDefault();
        if (isDocView) openDocForm(true);
        else if (isRefView) openRefForm(true);
      } else if (e.key === 'Delete' && selectedRow) {
        e.preventDefault();
        deleteSelected();
      } else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && rows.length) {
        e.preventDefault();
        const curIdx = rows.findIndex((r) => r.id === selectedId);
        const nextIdx =
          e.key === 'ArrowDown'
            ? Math.min(rows.length - 1, curIdx + 1)
            : Math.max(0, curIdx <= 0 ? 0 : curIdx - 1);
        if (rows[nextIdx]) setSelectedId(rows[nextIdx].id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const basisOptions = useMemo(() => {
    if (!isDocView) return [];
    const list = [];
    if (currentView === 'out') list.push(['rc', 'ВП']);
    if (currentView === 'in') list.push(['rs', 'ВС']);
    if (['in', 'out', 'po'].includes(currentView)) list.push(['mv', 'НП']);
    if (currentView === 'inv') {
      list.push(['po', 'АО'], ['wo', 'АС']);
    }
    return list;
  }, [isDocView, currentView]);

  const totalSumInList = useMemo(
    () => (isDocView ? rows.reduce((acc, d) => acc + docSum(d), 0) : 0),
    [isDocView, rows]
  );

  const stockRows = useMemo(() => {
    const q = (pref.q || '').trim().toLowerCase();
    const list = [];
    (S.nom || []).forEach((item) => {
      (S.wh || []).forEach((w) => {
        if (pref.wh && Number(pref.wh) !== w.id) return;
        const qty = stockMap[`${w.id}_${item.id}`] || 0;
        if (pref.status === 'zero' && qty > 0) return;
        if (pref.status === 'low' && qty > (Number(item.minQty) || 0)) return;
        const whDisp = localizeWhName(w.name);
        const hay = `${item.name} ${item.barcode || ''} ${w.name} ${whDisp}`.toLowerCase();
        if (q && !hay.includes(q)) return;
        list.push({
          key: `${w.id}_${item.id}`,
          item,
          wh: w,
          whName: whDisp,
          qty,
          sum: qty * (Number(item.price) || 0),
        });
      });
    });
    return list;
  }, [S.nom, S.wh, stockMap, pref, localizeWhName]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  return (
    <>
      <div id="top">
        <button
          type="button"
          className="btn"
          id="menu"
          aria-label="Menu"
          onClick={() => setSideOpen((v) => !v)}
        >
          ☰
        </button>
        <span className="brand">📦 {t.brand}</span>
        <span className="badge-db" id="dbStatus">
          {t.localDb} · {theme === 'dark' ? t.themeDark : t.themeLight}
        </span>
        <div className="top-actions" style={{ display: 'inline-flex', alignItems: 'center' }}>
          <button
            type="button"
            className="btn sm"
            disabled={!undoStack.length}
            onClick={handleUndo}
            title={undoStack.length ? t.undoTitle : t.undoEmpty}
          >
            ↩ {t.undo} {undoStack.length ? `(${undoStack.length})` : ''}
          </button>

          <div
            className="dd"
            ref={langMenuRef}
            style={{ display: 'inline-flex', alignItems: 'center', verticalAlign: 'middle' }}
          >
            <button
              type="button"
              className="btn sm"
              onClick={() => setOpenMenu((m) => (m === 'lang' ? '' : 'lang'))}
              title={currentLangObj.label}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
            >
              <LangFlag lang={currentLangObj} />
              <span>{currentLangObj.short}</span>
              <span>▾</span>
            </button>
            {openMenu === 'lang' && (
              <div className="dd-menu" style={{ right: 0, left: 'auto', minWidth: 165 }}>
                {LANGS.map((item) => {
                  const isCurrent = lang === item.code;
                  return (
                    <div
                      key={item.code}
                      onClick={() => {
                        setLang(item.code);
                        setOpenMenu('');
                      }}
                      style={{
                        background: isCurrent ? 'var(--sel)' : undefined,
                        fontWeight: isCurrent ? 600 : 400,
                      }}
                    >
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                        <LangFlag lang={item} />
                        <span>{item.label}</span>
                      </span>
                      <span style={{ fontSize: 11, color: 'var(--mu)' }}>
                        {isCurrent ? '✓' : item.short}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <button type="button" className="btn sm" onClick={exportBackup}>
            💾 {t.backup}
          </button>
          <button
            type="button"
            className="btn sm"
            onClick={() => restoreInputRef.current?.click()}
          >
            📂 {t.restore}
          </button>
          <input
            ref={restoreInputRef}
            type="file"
            accept=".json"
            style={{ display: 'none' }}
            onChange={restoreBackup}
          />
          <button
            type="button"
            className="btn sm"
            onClick={toggleTheme}
            title={theme === 'dark' ? t.themeLight : t.themeDark}
          >
            {theme === 'dark' ? '🌙' : '☀️'}
          </button>
        </div>
      </div>

      <div id="tabs">
        {tabs.map((tab) => {
          const cnt = viewCount(tab.view);
          return (
            <div
              key={tab.id}
              className={`tab ${tab.id === activeTabId ? 'on' : ''}`}
              onClick={() => setActiveTabId(tab.id)}
            >
              <span>{viewTitle(tab.view)}</span>
              {typeof cnt === 'number' && <span className="tcnt">{cnt}</span>}
              {tabs.length > 1 && (
                <button
                  type="button"
                  className="tx"
                  title={t.closeTab}
                  onClick={(e) => closeTab(e, tab.id)}
                >
                  ×
                </button>
              )}
            </div>
          );
        })}
        <button type="button" className="tab-add" title={t.newTab} onClick={addTab}>
          +
        </button>
      </div>

      <div id="app">
        <aside id="side" className={sideOpen ? 'open' : ''}>
          {NAV.map(([groupTitle, keys]) => (
            <div className="grp" key={groupTitle}>
              <h4>{t.nav?.[groupTitle] || groupTitle}</h4>
              {keys.map((k) => {
                const cnt = viewCount(k);
                const sideTarget = `side:${k}`;
                const isEditing = editingTitleTarget === sideTarget;

                if (isEditing) {
                  return (
                    <input
                      key={k}
                      type="text"
                      autoFocus
                      value={draftTitleValue}
                      onChange={(e) => setDraftTitleValue(e.target.value)}
                      onBlur={() => commitRename(k, draftTitleValue)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          commitRename(k, draftTitleValue);
                        } else if (e.key === 'Escape') {
                          cancelRename();
                        }
                      }}
                      style={{
                        width: '100%',
                        padding: '5px 8px',
                        fontSize: 13,
                        borderRadius: 6,
                      }}
                    />
                  );
                }

                return (
                  <button
                    type="button"
                    key={k}
                    className={k === currentView ? 'on' : ''}
                    onClick={() => goView(k)}
                    onDoubleClick={(e) => {
                      e.stopPropagation();
                      startRename(sideTarget, viewTitle(k));
                    }}
                  >
                    <span>{viewTitle(k)}</span>
                    {typeof cnt === 'number' && <span className="cnt">{cnt}</span>}
                  </button>
                );
              })}
            </div>
          ))}
        </aside>

        <section>
          <div className="title">
            {editingTitleTarget === `header:${currentView}` ? (
              <input
                type="text"
                autoFocus
                value={draftTitleValue}
                onChange={(e) => setDraftTitleValue(e.target.value)}
                onBlur={() => commitRename(currentView, draftTitleValue)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    commitRename(currentView, draftTitleValue);
                  } else if (e.key === 'Escape') {
                    cancelRename();
                  }
                }}
                style={{ fontSize: 16, fontWeight: 600, padding: '3px 8px', borderRadius: 6 }}
              />
            ) : (
              <span
                id="ttl"
                onDoubleClick={() => startRename(`header:${currentView}`, viewTitle(currentView))}
              >
                {viewTitle(currentView)}
              </span>
            )}
            <small id="sub">{isDocView ? t.periodRub : ''}</small>
          </div>

          <div className="tb" id="tb">
            {currentView !== 'stock' && (
              <>
                <button
                  type="button"
                  className="btn primary"
                  onClick={() => (isDocView ? openDocForm(false) : openRefForm(false))}
                >
                  ➕ {t.create}
                </button>
                <button
                  type="button"
                  className="btn"
                  disabled={!selectedRow}
                  onClick={() => (isDocView ? openDocForm(true) : openRefForm(true))}
                >
                  ✎ {t.edit}
                </button>
              </>
            )}

            {isDocView && (
              <>
                <button
                  type="button"
                  className="btn"
                  disabled={!selectedRow}
                  onClick={duplicateDoc}
                >
                  📋 {t.copy}
                </button>
                <div className="dd">
                  <button
                    type="button"
                    className="btn"
                    disabled={!selectedRow || !basisOptions.length}
                    onClick={() => setOpenMenu((m) => (m === 'basis' ? '' : 'basis'))}
                  >
                    ↳ {t.onBasis} ▾
                  </button>
                  {openMenu === 'basis' && selectedRow && (
                    <div className="dd-menu">
                      {basisOptions.map(([targetKey, code]) => (
                        <div key={targetKey} onClick={() => createOnBasis(targetKey)}>
                          <span>
                            {viewTitle(targetKey)} ({code})
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <div className="sep" />
                <button
                  type="button"
                  className="btn"
                  disabled={!selectedRow}
                  onClick={() => togglePostDoc(selectedRow)}
                >
                  {selectedRow?.posted ? `↩ ${t.unpost}` : `✓ ${t.post}`}
                </button>
                <button
                  type="button"
                  className="btn danger"
                  disabled={!selectedRow}
                  onClick={deleteSelected}
                >
                  🗑 {t.delete}
                </button>
                <button
                  type="button"
                  className="btn"
                  onClick={() => setShowTotals((v) => !v)}
                >
                  Σ {t.totals}
                </button>
                <div className="dd">
                  <button
                    type="button"
                    className="btn"
                    onClick={() => setOpenMenu((m) => (m === 'cols' ? '' : 'cols'))}
                  >
                    ⚙ {t.columns} ▾
                  </button>
                  {openMenu === 'cols' && (
                    <div className="dd-menu">
                      {DOC_COLS.map((c) => {
                        const checked = pref.cols.includes(c.id);
                        return (
                          <label key={c.id}>
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => {
                                const nextCols = checked
                                  ? pref.cols.filter((x) => x !== c.id)
                                  : [...pref.cols, c.id];
                                updatePref({ cols: nextCols.length ? nextCols : [c.id] });
                              }}
                            />
                            <span>{colLabel(c)}</span>
                          </label>
                        );
                      })}
                    </div>
                  )}
                </div>
              </>
            )}

            {isRefView && (
              <>
                <button
                  type="button"
                  className="btn danger"
                  disabled={!selectedRow}
                  onClick={deleteSelected}
                >
                  🗑 {t.delete}
                </button>
                {currentView === 'nom' && (
                  <button
                    type="button"
                    className="btn"
                    onClick={() => setLabelsModalOpen(true)}
                  >
                    🏷️ {t.barcodes}
                  </button>
                )}
              </>
            )}

            <button
              type="button"
              className="btn"
              onClick={() => {
                setTsdWh(pref.wh || S.wh?.[0]?.id || 1);
                setTsdOpen(true);
              }}
            >
              📱 {t.tsd}
            </button>
          </div>

          <div className="flt" id="flt">
            <input
              type="search"
              value={pref.q}
              onChange={(e) => updatePref({ q: e.target.value })}
              placeholder={t.searchPlaceholder}
            />

            {isDocView && (
              <>
                <div className="seg">
                  {[
                    ['all', t.all],
                    ['posted', t.posted],
                    ['draft', t.drafts],
                  ].map(([val, label]) => (
                    <button
                      type="button"
                      key={val}
                      className={pref.status === val ? 'on' : ''}
                      onClick={() => updatePref({ status: val })}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <select
                  value={pref.wh}
                  onChange={(e) => updatePref({ wh: Number(e.target.value) })}
                >
                  <option value={0}>{t.allWh}</option>
                  {(S.wh || []).map((w) => (
                    <option key={w.id} value={w.id}>
                      {localizeWhName(w.name)}
                    </option>
                  ))}
                </select>
              </>
            )}

            {currentView === 'stock' && (
              <>
                <div className="seg">
                  {[
                    ['all', t.all],
                    ['low', t.lowStock],
                    ['zero', t.zeroStock],
                  ].map(([val, label]) => (
                    <button
                      type="button"
                      key={val}
                      className={pref.status === val ? 'on' : ''}
                      onClick={() => updatePref({ status: val })}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <select
                  value={pref.wh}
                  onChange={(e) => updatePref({ wh: Number(e.target.value) })}
                >
                  <option value={0}>{t.allWh}</option>
                  {(S.wh || []).map((w) => (
                    <option key={w.id} value={w.id}>
                      {localizeWhName(w.name)}
                    </option>
                  ))}
                </select>
              </>
            )}
          </div>

          <div id="mainArea" style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
            <div className="tw" id="tw">
              {currentView === 'stock' ? (
                <table>
                  <thead>
                    <tr>
                      <th>{t.warehouse}</th>
                      <th>{t.nomenclature}</th>
                      <th>{t.fields.barcode}</th>
                      <th>{t.fields.unit}</th>
                      <th className="n">{t.fields.minQty}</th>
                      <th className="n">{t.qty}</th>
                      <th className="n">{t.sumLabel}, ₽</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stockRows.map((sr) => {
                      const isZero = sr.qty <= 0;
                      const isLow = !isZero && sr.qty <= (Number(sr.item.minQty) || 0);
                      return (
                        <tr key={sr.key} className={`r ${isZero ? 'zero' : ''}`}>
                          <td>{sr.whName}</td>
                          <td>{sr.item.name}</td>
                          <td>{sr.item.barcode ? normalizeEAN13(sr.item.barcode, sr.item.id) : '—'}</td>
                          <td>{localizeUnit(sr.item.unit)}</td>
                          <td className="n">{numFmt(sr.item.minQty)}</td>
                          <td className="n">
                            <span className={`pill ${isZero ? 'wr' : isLow ? 'warn' : 'ok'}`}>
                              {numFmt(sr.qty)}
                            </span>
                          </td>
                          <td className="n">{money(sr.sum)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              ) : isDocView ? (
                <table>
                  <thead>
                    <tr>
                      {DOC_COLS.filter((c) => pref.cols.includes(c.id)).map((c) => {
                        const isNum = c.id === 'posCnt' || c.id === 'sum';
                        return (
                          <th
                            key={c.id}
                            className={`sort ${isNum ? 'n' : ''}`}
                            onClick={() => toggleSort(c.id)}
                          >
                            {colLabel(c)}
                            {sortArrow(c.id)}
                          </th>
                        );
                      })}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((d) => {
                      const isSel = d.id === selectedId;
                      return (
                        <tr
                          key={d.id}
                          className={`r ${!d.posted ? 'draft' : ''} ${isSel ? 'sel' : ''}`}
                          onClick={() => setSelectedId(d.id)}
                          onDoubleClick={() => {
                            setSelectedId(d.id);
                            openDocForm(true);
                          }}
                        >
                          {DOC_COLS.filter((c) => pref.cols.includes(c.id)).map((c) => {
                            if (c.id === 'date') return <td key={c.id}>{dt(d.date)}</td>;
                            if (c.id === 'num') return <td key={c.id}>{localizeDocNum(d.num)}</td>;
                            if (c.id === 'cp') {
                              return (
                                <td key={c.id}>
                                  {localizeCpName(byId('cp', d.cp)?.name || '')}
                                </td>
                              );
                            }
                            if (c.id === 'wh') {
                              return (
                                <td key={c.id}>
                                  {localizeWhName(byId('wh', d.wh)?.name || '')}
                                </td>
                              );
                            }
                            if (c.id === 'whTo') {
                              return (
                                <td key={c.id}>
                                  {localizeWhName(byId('wh', d.whTo)?.name || '')}
                                </td>
                              );
                            }
                            if (c.id === 'basis') return <td key={c.id}>{d.basis || ''}</td>;
                            if (c.id === 'posCnt') {
                              return (
                                <td key={c.id} className="n">
                                  {d.lines?.length || 0}
                                </td>
                              );
                            }
                            if (c.id === 'sum') {
                              return (
                                <td key={c.id} className="n">
                                  {money(docSum(d))}
                                </td>
                              );
                            }
                            if (c.id === 'posted') {
                              return (
                                <td key={c.id}>
                                  <span className={`pill ${d.posted ? 'ok' : 'draft'}`}>
                                    {d.posted ? `✓ ${t.postedBadge}` : t.draftBadge}
                                  </span>
                                </td>
                              );
                            }
                            if (c.id === 'note') return <td key={c.id}>{d.note || ''}</td>;
                            return <td key={c.id} />;
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                  {showTotals && (
                    <tfoot>
                      <tr>
                        <td colSpan={pref.cols.length}>
                          {t.docsInFilter}: {rows.length} · {t.totalByFilter}: {money(totalSumInList)} ₽
                        </td>
                      </tr>
                    </tfoot>
                  )}
                </table>
              ) : (
                <table>
                  <thead>
                    <tr>
                      {REF[currentView].f.map(([field, label, type]) => (
                        <th
                          key={field}
                          className={`sort ${type === 'number' ? 'n' : ''}`}
                          onClick={() => toggleSort(field)}
                        >
                          {fieldLabel(field, label)}
                          {sortArrow(field)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr
                        key={r.id}
                        className={`r ${r.id === selectedId ? 'sel' : ''}`}
                        onClick={() => setSelectedId(r.id)}
                        onDoubleClick={() => {
                          setSelectedId(r.id);
                          openRefForm(true);
                        }}
                      >
                        {REF[currentView].f.map(([field, , type]) => {
                          let val = r[field] ?? '';
                          if (field === 'price') val = money(r[field]);
                          else if (field === 'unit') val = localizeUnit(r[field]);
                          else if (field === 'barcode' && val) {
                            val = normalizeEAN13(val, r.id);
                          } else if (currentView === 'wh' && field === 'name') {
                            val = localizeWhName(r[field]);
                          } else if (currentView === 'cp' && field === 'name') {
                            val = localizeCpName(r[field]);
                          }
                          return (
                            <td key={field} className={type === 'number' ? 'n' : ''}>
                              {val}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            {isDocView && (
              <div className="lines" id="ln">
                <div className="lh">
                  <span>
                    {t.specTitle} {selectedRow ? `— ${localizeDocNum(selectedRow.num)}` : ''}
                  </span>
                  <span>
                    {selectedRow ? `${t.sumLabel}: ${money(docSum(selectedRow))} ₽` : ''}
                  </span>
                </div>
                <div className="tw">
                  {!selectedRow ? (
                    <div style={{ padding: 14, color: 'var(--mu)' }}>{t.selectDocHint}</div>
                  ) : (
                    <table>
                      <thead>
                        <tr>
                          <th>#</th>
                          <th>{t.nomenclature}</th>
                          <th>{t.fields.unit}</th>
                          <th className="n">{t.qty}</th>
                          <th className="n">{t.priceRub}</th>
                          <th className="n">{t.sumLabel}, ₽</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(selectedRow.lines || []).map((l, idx) => {
                          const item = byId('nom', l.n);
                          const qty = Number(l.inv ? l.fact : l.q) || 0;
                          const price = Number(l.p) || 0;
                          return (
                            <tr key={idx}>
                              <td>{idx + 1}</td>
                              <td>{item?.name || `#${l.n}`}</td>
                              <td>{localizeUnit(item?.unit)}</td>
                              <td className="n">{numFmt(qty)}</td>
                              <td className="n">{money(price)}</td>
                              <td className="n">{money(qty * price)}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            )}
          </div>

          <div id="st">
            <span>
              {currentView === 'stock'
                ? `${t.stockCount}: ${stockRows.length}`
                : `${t.recordsCount}: ${rows.length}`}
            </span>
            <span>{t.hotkeys}</span>
          </div>
        </section>
      </div>

      <BarcodeLabelModal
        open={labelsModalOpen}
        onClose={() => setLabelsModalOpen(false)}
        nomList={S.nom || []}
        initialSelectedId={currentView === 'nom' ? selectedId : null}
        localizeUnit={localizeUnit}
        t={t}
      />

      {tsdOpen && (
        <div className="ov" onClick={() => setTsdOpen(false)}>
          <div className="dlg" onClick={(e) => e.stopPropagation()}>
            <div className="dlg-h">
              <h2>
                📱 {t.brand} · {t.tsd}
              </h2>
              <button type="button" className="btn sm" onClick={() => setTsdOpen(false)}>
                ×
              </button>
            </div>
            <div className="dlg-b">
              <div className="grid2">
                <div className="fld">
                  <label>{t.warehouse}</label>
                  <select value={tsdWh} onChange={(e) => setTsdWh(Number(e.target.value))}>
                    {(S.wh || []).map((w) => (
                      <option key={w.id} value={w.id}>
                        {localizeWhName(w.name)}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="fld">
                  <label>{t.tsdDocType}</label>
                  <select value={tsdDocType} onChange={(e) => setTsdDocType(e.target.value)}>
                    {Object.entries(DOC).map(([k, v]) => (
                      <option key={k} value={k}>
                        {viewTitle(k) || v.t}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid3">
                <div className="fld" style={{ gridColumn: 'span 2' }}>
                  <label>{t.tsdSearchLabel}</label>
                  <input
                    type="text"
                    autoFocus
                    value={tsdQuery}
                    onChange={(e) => setTsdQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && matchedTsdNom) {
                        e.preventDefault();
                        addTsdItem(matchedTsdNom);
                      }
                    }}
                    placeholder={t.tsdHint}
                  />
                </div>
                <div className="fld">
                  <label>{t.qty}</label>
                  <div style={{ display: 'flex', gap: 4 }}>
                    <input
                      type="number"
                      min="1"
                      value={tsdQty}
                      onChange={(e) => setTsdQty(sanitizeNumberInput(e.target.value))}
                      onBlur={() => setTsdQty((q) => Math.max(1, Number(q) || 1))}
                    />
                    {[1, 5, 10].map((step) => (
                      <button
                        type="button"
                        key={step}
                        className="btn sm"
                        onClick={() => setTsdQty((q) => (Number(q) || 0) + step)}
                      >
                        +{step}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {matchedTsdNom && (
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '8px 10px',
                    borderRadius: 6,
                    background: 'var(--sel)',
                  }}
                >
                  <div>
                    <strong>{matchedTsdNom.name}</strong>{' '}
                    <span style={{ color: 'var(--mu)', fontSize: 12 }}>
                      ({normalizeEAN13(matchedTsdNom.barcode, matchedTsdNom.id)} · {t.tsdStock}:{' '}
                      {numFmt(stockMap[`${tsdWh}_${matchedTsdNom.id}`] || 0)}{' '}
                      {localizeUnit(matchedTsdNom.unit)})
                    </span>
                  </div>
                  <button
                    type="button"
                    className="btn sm primary"
                    onClick={() => addTsdItem(matchedTsdNom)}
                  >
                    {t.addLine}
                  </button>
                </div>
              )}

              <table className="kgrid">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>{t.nomenclature}</th>
                    <th>{t.fields.barcode}</th>
                    <th className="n">{t.qty}</th>
                    <th className="n">{t.sumLabel}</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {tsdItems.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ color: 'var(--mu)', textAlign: 'center', padding: 12 }}>
                        {t.tsdEmpty}
                      </td>
                    </tr>
                  ) : (
                    tsdItems.map((row, i) => (
                      <tr key={row.n}>
                        <td>{i + 1}</td>
                        <td>{row.name}</td>
                        <td>{row.barcode || '—'}</td>
                        <td className="n">
                          <input
                            type="number"
                            className="num"
                            min="1"
                            value={row.q}
                            onChange={(e) => {
                              const val = sanitizeNumberInput(e.target.value);
                              setTsdItems((prev) =>
                                prev.map((item, idx) => (idx === i ? { ...item, q: val } : item))
                              );
                            }}
                            onBlur={() => {
                              setTsdItems((prev) =>
                                prev.map((item, idx) =>
                                  idx === i ? { ...item, q: Math.max(1, Number(item.q) || 1) } : item
                                )
                              );
                            }}
                          />
                        </td>
                        <td className="n">{money((Number(row.q) || 0) * row.p)}</td>
                        <td>
                          <button
                            type="button"
                            className="btn sm danger"
                            onClick={() =>
                              setTsdItems((prev) => prev.filter((_, idx) => idx !== i))
                            }
                          >
                            ×
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <div className="dlg-f">
              <strong>
                {t.total}:{' '}
                {money(tsdItems.reduce((acc, row) => acc + (Number(row.q) || 0) * row.p, 0))} ₽
              </strong>
              <div style={{ display: 'flex', gap: 6 }}>
                <button type="button" className="btn" onClick={() => setTsdItems([])}>
                  {t.cancel}
                </button>
                <button type="button" className="btn" onClick={() => applyTsdToDoc(false)}>
                  {t.saveDraft}
                </button>
                <button
                  type="button"
                  className="btn primary"
                  onClick={() => applyTsdToDoc(true)}
                >
                  ✓ {t.postAndClose}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {modal && modal.kind === 'doc' && (
        <div className="ov" onClick={() => setModal(null)}>
          <div className="dlg" onClick={(e) => e.stopPropagation()}>
            <div className="dlg-h">
              <h2>
                {modal.editId
                  ? `${t.editDoc} ${localizeDocNum(modal.draft.num)}`
                  : `${t.newDoc} · ${viewTitle(modal.view)}`}
              </h2>
              <button type="button" className="btn sm" onClick={() => setModal(null)}>
                ×
              </button>
            </div>
            <div className="dlg-b">
              <div className="grid3">
                <div className="fld">
                  <label>{t.number}</label>
                  <input
                    value={modal.draft.num}
                    onChange={(e) =>
                      setModal((m) => ({ ...m, draft: { ...m.draft, num: e.target.value } }))
                    }
                  />
                </div>
                <div className="fld">
                  <label>{t.date}</label>
                  <input
                    type="date"
                    value={modal.draft.date}
                    onChange={(e) =>
                      setModal((m) => ({ ...m, draft: { ...m.draft, date: e.target.value } }))
                    }
                  />
                </div>
                <div className="fld">
                  <label>{t.warehouse}</label>
                  <select
                    value={modal.draft.wh}
                    onChange={(e) =>
                      setModal((m) => ({
                        ...m,
                        draft: { ...m.draft, wh: Number(e.target.value) },
                      }))
                    }
                  >
                    {(S.wh || []).map((w) => (
                      <option key={w.id} value={w.id}>
                        {localizeWhName(w.name)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid2">
                {DOC[modal.view].cp ? (
                  <div className="fld">
                    <label>{t.counterparty}</label>
                    <select
                      value={modal.draft.cp}
                      onChange={(e) =>
                        setModal((m) => ({
                          ...m,
                          draft: { ...m.draft, cp: Number(e.target.value) },
                        }))
                      }
                    >
                      {(S.cp || []).map((c) => (
                        <option key={c.id} value={c.id}>
                          {localizeCpName(c.name)}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div className="fld">
                    <label>{t.warehouseTo}</label>
                    <select
                      value={modal.draft.whTo}
                      onChange={(e) =>
                        setModal((m) => ({
                          ...m,
                          draft: { ...m.draft, whTo: Number(e.target.value) },
                        }))
                      }
                    >
                      {(S.wh || []).map((w) => (
                        <option key={w.id} value={w.id}>
                          {localizeWhName(w.name)}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                <div className="fld">
                  <label>{t.basis}</label>
                  <input
                    value={modal.draft.basis}
                    onChange={(e) =>
                      setModal((m) => ({ ...m, draft: { ...m.draft, basis: e.target.value } }))
                    }
                    placeholder={t.basisPlaceholder}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong>{t.docLines}</strong>
                <button
                  type="button"
                  className="btn sm"
                  onClick={() =>
                    setModal((m) => ({
                      ...m,
                      draft: {
                        ...m.draft,
                        lines: [
                          ...m.draft.lines,
                          {
                            n: S.nom[0]?.id || 1,
                            q: 1,
                            fact: 1,
                            p: S.nom[0]?.price || '',
                          },
                        ],
                      },
                    }))
                  }
                >
                  {t.addLine}
                </button>
              </div>

              <table className="kgrid">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>{t.nomenclature}</th>
                    <th>{t.qty}</th>
                    <th>{t.priceRub}</th>
                    <th className="n">{t.sumLabel}</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {modal.draft.lines.map((l, idx) => (
                    <tr key={idx}>
                      <td>{idx + 1}</td>
                      <td>
                        <select
                          style={{ width: '100%', padding: 5 }}
                          value={l.n}
                          onChange={(e) => {
                            const nomId = Number(e.target.value);
                            const nomObj = byId('nom', nomId);
                            setModal((m) => {
                              const nextLines = [...m.draft.lines];
                              nextLines[idx] = {
                                ...nextLines[idx],
                                n: nomId,
                                p: nomObj?.price ?? nextLines[idx].p,
                              };
                              return { ...m, draft: { ...m.draft, lines: nextLines } };
                            });
                          }}
                        >
                          {(S.nom || []).map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.name} ({localizeUnit(item.unit)})
                            </option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <input
                          type="number"
                          className="num"
                          value={l.q}
                          onChange={(e) => {
                            const val = sanitizeNumberInput(e.target.value);
                            setModal((m) => {
                              const nextLines = [...m.draft.lines];
                              nextLines[idx] = { ...nextLines[idx], q: val, fact: val };
                              return { ...m, draft: { ...m.draft, lines: nextLines } };
                            });
                          }}
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          step="0.01"
                          className="num no-spin"
                          value={l.p}
                          onChange={(e) => {
                            const val = sanitizeNumberInput(e.target.value);
                            setModal((m) => {
                              const nextLines = [...m.draft.lines];
                              nextLines[idx] = { ...nextLines[idx], p: val };
                              return { ...m, draft: { ...m.draft, lines: nextLines } };
                            });
                          }}
                        />
                      </td>
                      <td className="n">{money((Number(l.q) || 0) * (Number(l.p) || 0))}</td>
                      <td>
                        <button
                          type="button"
                          className="btn sm danger"
                          disabled={modal.draft.lines.length <= 1}
                          onClick={() =>
                            setModal((m) => ({
                              ...m,
                              draft: {
                                ...m.draft,
                                lines: m.draft.lines.filter((_, i) => i !== idx),
                              },
                            }))
                          }
                        >
                          ×
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="dlg-f">
              <strong>
                {t.total}:{' '}
                {money(
                  modal.draft.lines.reduce(
                    (s, l) => s + (Number(l.q) || 0) * (Number(l.p) || 0),
                    0
                  )
                )}{' '}
                ₽
              </strong>
              <div style={{ display: 'flex', gap: 6 }}>
                <button type="button" className="btn" onClick={() => setModal(null)}>
                  {t.cancel}
                </button>
                <button type="button" className="btn" onClick={() => saveModal(false)}>
                  {t.saveDraft}
                </button>
                <button
                  type="button"
                  className="btn primary"
                  onClick={() => saveModal(true)}
                >
                  ✓ {t.postAndClose}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {modal && modal.kind === 'ref' && (
        <div className="ov" onClick={() => setModal(null)}>
          <div className="dlg sm" onClick={(e) => e.stopPropagation()}>
            <div className="dlg-h">
              <h2>
                {modal.editId ? t.editRef : `${t.newRef} · ${viewTitle(modal.view)}`}
              </h2>
              <button type="button" className="btn sm" onClick={() => setModal(null)}>
                ×
              </button>
            </div>
            <div className="dlg-b">
              {REF[modal.view].f.map(([field, label, type]) => (
                <div className="fld" key={field}>
                  <label>{fieldLabel(field, label)}</label>
                  <input
                    type={type === 'number' ? 'number' : 'text'}
                    className={field === 'price' ? 'no-spin' : undefined}
                    value={modal.draft[field] ?? ''}
                    onChange={(e) =>
                      setModal((m) => ({
                        ...m,
                        draft: {
                          ...m.draft,
                          [field]:
                            type === 'number'
                              ? sanitizeNumberInput(e.target.value)
                              : e.target.value,
                        },
                      }))
                    }
                  />
                </div>
              ))}
            </div>
            <div className="dlg-f">
              <button type="button" className="btn" onClick={() => setModal(null)}>
                {t.cancel}
              </button>
              <button type="button" className="btn primary" onClick={() => saveModal(false)}>
                {t.save}
              </button>
            </div>
          </div>
        </div>
      )}

      <div id="toasts">
        {toasts.map((item) => (
          <div key={item.id} className={`toast ${item.type}`}>
            <span>{item.text}</span>
            {item.canUndo && (
              <button type="button" onClick={handleUndo}>
                {t.undo}
              </button>
            )}
          </div>
        ))}
      </div>
    </>
  );
}