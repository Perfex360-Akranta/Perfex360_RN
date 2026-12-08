import { ColumnFilter } from '../types/GridFilters';

export const DATE_FILTER_CONDITIONS = [
  'greater than',
  'less than',
  'equals',
] as const;

export const NUMBER_FILTER_CONDITIONS = [
  'greater than',
  'less than',
  'equals',
] as const;

export const TEXT_FILTER_CONDITIONS = [
  'Contains',
  'Equals',
  'Starts With',
  'Ends With',
] as const;

const DATE_COLUMN_TYPES = new Set(['DATE', 'DATETIME', 'TIMESTAMP']);
const NUMBER_COLUMN_TYPES = new Set([
  'NUMBER',
  'NUMERIC',
  'INT',
  'INTEGER',
  'DECIMAL',
  'FLOAT',
  'DOUBLE',
]);
const GENERIC_TEXT_TYPES = new Set([
  '',
  'TEXT',
  'VARCHAR',
  'CHAR',
  'CHARACTER VARYING',
  'STRING',
]);

const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

const MONTH_INDEX_MAP: Record<string, number> = {
  JAN: 1,
  FEB: 2,
  MAR: 3,
  APR: 4,
  MAY: 5,
  JUN: 6,
  JUL: 7,
  AUG: 8,
  SEP: 9,
  OCT: 10,
  NOV: 11,
  DEC: 12,
};

const KNOWN_DATE_KEYS = new Set([
  'DATE',
  'DATES',
  'DT',
  'EFFDT',
  'KZBN_DATE',
  'ENTRYDATE',
  'STARTDATE',
  'ENDDATE',
  'FROMDATE',
  'TODATE',
  'OCCURREDON',
  'CREATEDON',
  'MODIFIEDON',
  'UPDATEDON',
  'COMPLETEDON',
  'IMPLEMENTEDON',
  'VERIFIEDON',
  'APPROVEDON',
  'REJECTEDON',
  'ACCEPTREJON',
  'REPORTEDDATE',
  'DETECTEDDATE',
  'TARGETDATE',
  'DUEDATE',
]);

const KNOWN_NUMBER_KEYS = new Set(['ELAPSEDDAYS', 'ELAPSED_DAYS']);

const EXCLUDED_NON_DATE_KEYS = new Set([
  'UPDATEDBY',
  'VALIDATED',
  'SUGGESTEDBY',
  'SUGGESTEDBYKEYID',
  'STATUS',
  'STATUSNEW',
  'UPDATE',
  'LASTUPDATE',
  'CANDIDATE',
  'MANDATE',
]);

export interface ResolveColumnTypeInput {
  meta?: Record<string, string | undefined> | null;
  key?: string | null;
  label?: string | null;
  sampleValues?: unknown[];
}

export interface WholeIntegerColumnInput {
  columnKey?: string | null;
  columnName?: string | null;
  columnType?: string | null;
}

function isValidCalendarDate(year: number, month: number, day: number): boolean {
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day) ||
    year < 1000 ||
    year > 9999 ||
    month < 1 ||
    month > 12 ||
    day < 1
  ) {
    return false;
  }

  const isLeap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  const daysInMonth = [
    31,
    isLeap ? 29 : 28,
    31,
    30,
    31,
    30,
    31,
    31,
    30,
    31,
    30,
    31,
  ];
  return day <= daysInMonth[month - 1];
}

function formatIso(year: number, month: number, day: number): string {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(
    2,
    '0',
  )}-${String(day).padStart(2, '0')}`;
}

export function isDateColumnType(columnType?: string | null): boolean {
  if (!columnType || typeof columnType !== 'string') {
    return false;
  }
  return DATE_COLUMN_TYPES.has(columnType.trim().toUpperCase());
}

export function isNumberColumnType(columnType?: string | null): boolean {
  if (!columnType || typeof columnType !== 'string') {
    return false;
  }
  return NUMBER_COLUMN_TYPES.has(columnType.trim().toUpperCase());
}

export function isWholeIntegerColumn({
  columnKey,
  columnName,
  columnType,
}: WholeIntegerColumnInput): boolean {
  const upperType = (columnType || '').trim().toUpperCase();
  if (upperType === 'INT' || upperType === 'INTEGER') {
    return true;
  }
  return isNumberKey(columnKey) || isNumberLabel(columnName);
}

export function normalizeNumericFilterValue(
  value: string | number | null | undefined,
  options?: { integerOnly?: boolean },
): string | null {
  if (value === null || value === undefined) {
    return null;
  }

  const trimmed = String(value).trim();
  if (!trimmed) {
    return null;
  }

  if (options?.integerOnly) {
    if (!/^-?\d+$/.test(trimmed)) {
      return null;
    }
    const parsed = Number(trimmed);
    if (!Number.isSafeInteger(parsed)) {
      return null;
    }
    return parsed === 0 ? '0' : String(parsed);
  }

  if (!/^-?\d+(?:\.\d+)?$/.test(trimmed)) {
    return null;
  }
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed)) {
    return null;
  }
  if (parsed === 0 && trimmed.startsWith('-')) {
    return '0';
  }
  return trimmed;
}

export function isValidNumberFilterValue(
  value: string | number | null | undefined,
  options?: { integerOnly?: boolean },
): boolean {
  return normalizeNumericFilterValue(value, options) !== null;
}

export function getConditionsForColumnType(columnType: string): string[] {
  if (isDateColumnType(columnType)) {
    return [...DATE_FILTER_CONDITIONS];
  }
  if (isNumberColumnType(columnType)) {
    return [...NUMBER_FILTER_CONDITIONS];
  }
  return [...TEXT_FILTER_CONDITIONS];
}

export function normalizeDateToIso(
  input: string | Date | null | undefined,
): string | null {
  if (input === null || input === undefined) {
    return null;
  }

  if (input instanceof Date) {
    if (isNaN(input.getTime())) {
      return null;
    }
    const year = input.getFullYear();
    const month = input.getMonth() + 1;
    const day = input.getDate();
    return isValidCalendarDate(year, month, day)
      ? formatIso(year, month, day)
      : null;
  }

  if (typeof input !== 'string') {
    return null;
  }

  const trimmed = input.trim();
  if (!trimmed) {
    return null;
  }

  // Match YYYY-MM-DD (optionally followed by time component)
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})(?:[T\s]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})?)?$/.exec(
    trimmed,
  );
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]);
    const day = Number(isoMatch[3]);
    return isValidCalendarDate(year, month, day)
      ? formatIso(year, month, day)
      : null;
  }

  // Match DD-Mon-YYYY (optionally followed by HH:MM or HH:MM:SS)
  const monMatch = /^(\d{1,2})-([A-Za-z]{3})-(\d{4})(?:\s+\d{2}:\d{2}(?::\d{2})?)?$/.exec(
    trimmed,
  );
  if (monMatch) {
    const day = Number(monMatch[1]);
    const month = MONTH_INDEX_MAP[monMatch[2].toUpperCase()];
    const year = Number(monMatch[3]);
    if (!month) {
      return null;
    }
    return isValidCalendarDate(year, month, day)
      ? formatIso(year, month, day)
      : null;
  }

  return null;
}

export function formatDateToDisplay(
  input: string | Date | null | undefined,
): string {
  const iso = normalizeDateToIso(input);
  if (!iso) {
    return '';
  }

  const [yearStr, monthStr, dayStr] = iso.split('-');
  const monthIdx = Number(monthStr) - 1;
  return `${dayStr}-${SHORT_MONTHS[monthIdx]}-${yearStr}`;
}

export function parseFilterDate(
  input: string | Date | null | undefined,
): Date | null {
  const iso = normalizeDateToIso(input);
  if (!iso) {
    return null;
  }

  const [yearStr, monthStr, dayStr] = iso.split('-');
  return new Date(Number(yearStr), Number(monthStr) - 1, Number(dayStr));
}

export function isValidFilterDate(
  input: string | Date | null | undefined,
): boolean {
  return normalizeDateToIso(input) !== null;
}

function isExcludedNonDateKey(key?: string | null): boolean {
  const upperKey = (key || '').trim().toUpperCase();
  return Boolean(upperKey && EXCLUDED_NON_DATE_KEYS.has(upperKey));
}

function isDateKey(key?: string | null): boolean {
  const trimmedKey = (key || '').trim();
  const upperKey = trimmedKey.toUpperCase();

  if (!upperKey) {
    return false;
  }
  if (EXCLUDED_NON_DATE_KEYS.has(upperKey)) {
    return false;
  }
  if (KNOWN_DATE_KEYS.has(upperKey)) {
    return true;
  }
  if (/^(?:[A-Za-z0-9]+_)*(?:date|dates|dt)$/i.test(trimmedKey)) {
    return true;
  }
  if (/[a-z0-9]Date(?:s)?$/.test(trimmedKey)) {
    return true;
  }
  if (
    /^(?:entry|start|end|from|to|due|target|reported|detected|created|modified|updated|completed|implemented|verified|approved|rejected|effective|birth|order|issue|close|plan|actual|schedule|submit|review|audit|log|txn|doc|bill|invoice|pay|ship|delivery|exp|expiry|valid)dates?$/i.test(
      trimmedKey,
    )
  ) {
    return true;
  }
  if (
    /^(?:[A-Za-z0-9]+_)*(?:created|modified|updated|occurred|completed|implemented|verified|approved|rejected|accepted|reported|logged|closed|submitted)_on$/i.test(
      trimmedKey,
    )
  ) {
    return true;
  }

  return false;
}

function isDateLabel(label?: string | null): boolean {
  const trimmedLabel = (label || '').trim();
  if (!trimmedLabel) {
    return false;
  }

  return (
    /\bdates?\b/i.test(trimmedLabel) ||
    /\boccurred\s*on\b/i.test(trimmedLabel) ||
    /\b(?:created|modified|updated|completed|implemented|verified|approved|rejected|submitted)\s*on\b/i.test(
      trimmedLabel,
    )
  );
}

function isNumberKey(key?: string | null): boolean {
  const trimmedKey = (key || '').trim();
  const upperKey = trimmedKey.toUpperCase();
  if (!upperKey) {
    return false;
  }
  if (KNOWN_NUMBER_KEYS.has(upperKey)) {
    return true;
  }
  return /^(?:[A-Za-z0-9]+_)?elapsed_?days$/i.test(trimmedKey);
}

function isNumberLabel(label?: string | null): boolean {
  const trimmedLabel = (label || '').trim();
  if (!trimmedLabel) {
    return false;
  }
  return /\belapsed\s*#?\s*days\b/i.test(trimmedLabel);
}

export function resolveColumnType({
  meta,
  key,
  label,
  sampleValues,
}: ResolveColumnTypeInput): string {
  const rawDt = (meta?.DT || '').trim().toUpperCase();

  if (isDateColumnType(rawDt)) {
    return 'DATE';
  }
  if (isNumberColumnType(rawDt)) {
    return 'NUMBER';
  }

  if (GENERIC_TEXT_TYPES.has(rawDt)) {
    const nonEmptySamples = Array.isArray(sampleValues)
      ? sampleValues.filter(v => {
          if (v === null || v === undefined) {
            return false;
          }
          if (v instanceof Date) {
            return !isNaN(v.getTime());
          }
          const str = String(v).trim();
          return str !== '' && str !== '-';
        })
      : [];

    if (!isExcludedNonDateKey(key)) {
      if (isDateKey(key)) {
        return 'DATE';
      }

      if (isDateLabel(label)) {
        const hasContradictingNonDateSamples =
          nonEmptySamples.length > 0 &&
          !nonEmptySamples.some(v =>
            isValidFilterDate(v as string | Date | null | undefined),
          );
        if (!hasContradictingNonDateSamples) {
          return 'DATE';
        }
      }
    }

    if (
      rawDt === '' &&
      nonEmptySamples.length > 0 &&
      nonEmptySamples.every(v =>
        isValidFilterDate(v as string | Date | null | undefined),
      )
    ) {
      return 'DATE';
    }

    if (isNumberKey(key)) {
      return 'NUMBER';
    }

    if (isNumberLabel(label)) {
      const hasContradictingNonNumericSamples =
        nonEmptySamples.length > 0 &&
        !nonEmptySamples.some(v => isValidNumberFilterValue(String(v)));
      if (!hasContradictingNonNumericSamples) {
        return 'NUMBER';
      }
    }

    return 'TEXT';
  }

  return rawDt;
}

function sanitizeColumnKey(columnKey: string): string {
  return String(columnKey || '')
    .replace(/;/g, '')
    .replace(/[^A-Za-z0-9_]/g, '');
}

function sanitizeFilterValue(value: string): string {
  return String(value ?? '')
    .replace(/;/g, '')
    .trim();
}

export function buildGridFilterString(
  columnFilters?: ColumnFilter[] | null,
): string {
  if (!columnFilters?.length) {
    return '';
  }

  return columnFilters
    .map(f => {
      if (!f) {
        return '';
      }

      const key = sanitizeColumnKey(f.columnKey);
      const rawValue = sanitizeFilterValue(f.value);
      if (!key || !rawValue) {
        return '';
      }

      const safeValue = rawValue.replace(/'/g, "''");
      const condRaw = (f.condition || '').trim();
      const condLower = condRaw.toLowerCase();

      const explicitNumber = isNumberColumnType(f.columnType);
      if (explicitNumber) {
        const integerOnly = isWholeIntegerColumn(f);
        const normalizedNum = normalizeNumericFilterValue(rawValue, {
          integerOnly,
        });
        if (!normalizedNum) {
          return '';
        }

        if (condLower === 'greater than') {
          return ` AND ${key} > ${normalizedNum}`;
        }
        if (condLower === 'less than') {
          return ` AND ${key} < ${normalizedNum}`;
        }
        if (condLower === 'equals') {
          return ` AND ${key} = ${normalizedNum}`;
        }
        if (
          condRaw === '>' ||
          condRaw === '<' ||
          condRaw === '=' ||
          condRaw === '>=' ||
          condRaw === '<=' ||
          condRaw === '!='
        ) {
          return ` AND ${key}${condRaw}${normalizedNum}`;
        }
        return '';
      }

      const explicitDate = isDateColumnType(f.columnType);
      const dateOnlyCondition =
        condLower === 'greater than' ||
        condLower === 'less than' ||
        condLower === 'after' ||
        condLower === 'before';
      const inferredDateEquals =
        !isNumberColumnType(f.columnType) &&
        condRaw === 'equals' &&
        isValidFilterDate(rawValue);

      if (explicitDate || dateOnlyCondition || inferredDateEquals) {
        let sqlOp: '>' | '<' | '=' | null = null;
        if (
          condLower === 'greater than' ||
          condLower === 'after' ||
          condLower === '>'
        ) {
          sqlOp = '>';
        } else if (
          condLower === 'less than' ||
          condLower === 'before' ||
          condLower === '<'
        ) {
          sqlOp = '<';
        } else if (condLower === 'equals' || condLower === '=') {
          sqlOp = '=';
        }

        if (!sqlOp) {
          return '';
        }

        const isoDate = normalizeDateToIso(rawValue);
        if (!isoDate) {
          return '';
        }

        return ` AND ${key} ${sqlOp} '${isoDate}'`;
      }

      switch (condLower) {
        case 'contains':
          return ` AND ${key} LIKE '%${safeValue}%'`;
        case 'equals':
          return ` AND ${key}='${safeValue}'`;
        case 'starts with':
          return ` AND ${key} LIKE '${safeValue}%'`;
        case 'ends with':
          return ` AND ${key} LIKE '%${safeValue}'`;
        case '>':
        case '<':
        case '=':
        case '>=':
        case '<=':
        case '!=':
          if (/^-?\d+(?:\.\d+)?$/.test(rawValue)) {
            return ` AND ${key}${condRaw}${rawValue}`;
          }
          return ` AND ${key}${condRaw}'${safeValue}'`;
        default:
          return '';
      }
    })
    .filter(Boolean)
    .join('');
}
