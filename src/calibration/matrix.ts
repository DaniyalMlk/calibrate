import type { Response } from '../models/response.js';

/**
 * A missing response.
 *
 * Distinct from an incorrect one, and the distinction is not pedantic: an item
 * a candidate never reached carries no information about their ability, while an
 * item they reached and failed carries a great deal. Scoring the first as the
 * second is the single most common way to make a calibration wrong, and it
 * biases hardest against the candidates who ran out of time.
 */
export const MISSING = null;
export type Cell = Response | null;

/**
 * Why a response is missing.
 *
 * `omitted` is an item the candidate reached and left blank; `notReached` is
 * one they never got to. The cell holds `MISSING` either way, so every
 * estimator treats both alike and drops them. The kind is what a caller reads
 * before deciding otherwise, which `scoreOmitted` does.
 */
export type MissingKind = 'omitted' | 'notReached';

export interface ResponseMatrixInit {
  /** One row per person, one column per item. */
  readonly rows: readonly (readonly Cell[])[];
  /** Person identifiers. Defaults to `p-0`, `p-1`, ... */
  readonly personIds?: readonly string[];
  /** Item identifiers. Defaults to `i-0`, `i-1`, ... */
  readonly itemIds?: readonly string[];
  /**
   * Which missing cells were never reached, in the same shape as `rows`.
   * `true` is allowed only on a missing cell. Defaults to none, so every
   * missing cell reads as omitted.
   */
  readonly notReached?: readonly (readonly boolean[])[];
}

/**
 * A rectangular matrix of dichotomous responses.
 *
 * Immutable, and validated at construction: a ragged matrix, a value that is
 * neither 0, 1 nor missing, or a duplicated identifier all throw here rather
 * than surfacing as a strange parameter estimate several thousand iterations
 * later.
 */
export class ResponseMatrix {
  readonly #rows: readonly (readonly Cell[])[];
  readonly #notReached: readonly (readonly boolean[])[];
  readonly personIds: readonly string[];
  readonly itemIds: readonly string[];

  constructor(init: ResponseMatrixInit) {
    const { rows } = init;
    if (rows.length === 0) throw new RangeError('ResponseMatrix: at least one person is required');
    const width = (rows[0] as readonly Cell[]).length;
    if (width === 0) throw new RangeError('ResponseMatrix: at least one item is required');

    for (const [index, row] of rows.entries()) {
      if (row.length !== width) {
        throw new RangeError(
          `ResponseMatrix: row ${index} has ${row.length} responses, expected ${width}`,
        );
      }
      for (const [column, cell] of row.entries()) {
        if (cell !== 0 && cell !== 1 && cell !== MISSING) {
          throw new RangeError(
            `ResponseMatrix: cell (${index}, ${column}) must be 0, 1 or null, received ${String(cell)}`,
          );
        }
      }
    }

    this.personIds = Object.freeze(
      init.personIds === undefined
        ? rows.map((_, index) => `p-${index}`)
        : checkIds(init.personIds, rows.length, 'person'),
    );
    this.itemIds = Object.freeze(
      init.itemIds === undefined
        ? Array.from({ length: width }, (_, index) => `i-${index}`)
        : checkIds(init.itemIds, width, 'item'),
    );
    this.#rows = Object.freeze(rows.map((row) => Object.freeze([...row])));
    this.#notReached = Object.freeze(
      init.notReached === undefined
        ? rows.map((row) => Object.freeze(row.map(() => false)))
        : checkNotReached(init.notReached, rows),
    );
  }

  get personCount(): number {
    return this.#rows.length;
  }

  get itemCount(): number {
    return this.itemIds.length;
  }

  /** The response of person `person` to item `item`, or `null` if missing. */
  at(person: number, item: number): Cell {
    const row = this.#rows[person];
    if (row === undefined) throw new RangeError(`ResponseMatrix: no person at index ${person}`);
    const cell = row[item];
    if (cell === undefined) throw new RangeError(`ResponseMatrix: no item at index ${item}`);
    return cell;
  }

  /**
   * Why the response of `person` to `item` is missing, or `undefined` when
   * there is a response.
   */
  missingKind(person: number, item: number): MissingKind | undefined {
    if (this.at(person, item) !== MISSING) return undefined;
    return (this.#notReached[person] as readonly boolean[])[item] === true ? 'notReached' : 'omitted';
  }

  /** The not-reached mask, as a plain array of arrays, in the shape of `toArray`. */
  notReachedMask(): boolean[][] {
    return this.#notReached.map((row) => [...row]);
  }

  row(person: number): readonly Cell[] {
    const row = this.#rows[person];
    if (row === undefined) throw new RangeError(`ResponseMatrix: no person at index ${person}`);
    return row;
  }

  column(item: number): Cell[] {
    if (item < 0 || item >= this.itemCount) {
      throw new RangeError(`ResponseMatrix: no item at index ${item}`);
    }
    return this.#rows.map((row) => row[item] as Cell);
  }

  /** Number correct and number answered, for one person. */
  personScore(person: number): { correct: number; answered: number } {
    return tally(this.row(person));
  }

  /** Number correct and number answered, for one item. */
  itemScore(item: number): { correct: number; answered: number } {
    return tally(this.column(item));
  }

  /** Every row, as a plain array of arrays. */
  toArray(): Cell[][] {
    return this.#rows.map((row) => [...row]);
  }
}

function tally(cells: readonly Cell[]): { correct: number; answered: number } {
  let correct = 0;
  let answered = 0;
  for (const cell of cells) {
    if (cell === MISSING) continue;
    answered += 1;
    if (cell === 1) correct += 1;
  }
  return { correct, answered };
}

function checkNotReached(
  mask: readonly (readonly boolean[])[],
  rows: readonly (readonly Cell[])[],
): readonly (readonly boolean[])[] {
  if (mask.length !== rows.length) {
    throw new RangeError(
      `ResponseMatrix: notReached has ${mask.length} rows, expected ${rows.length}`,
    );
  }
  return mask.map((flags, index) => {
    const row = rows[index] as readonly Cell[];
    if (flags.length !== row.length) {
      throw new RangeError(
        `ResponseMatrix: notReached row ${index} has ${flags.length} flags, expected ${row.length}`,
      );
    }
    for (const [column, flag] of flags.entries()) {
      if (flag !== true && flag !== false) {
        throw new RangeError(
          `ResponseMatrix: notReached (${index}, ${column}) must be true or false, received ${String(flag)}`,
        );
      }
      if (flag && row[column] !== MISSING) {
        throw new RangeError(
          `ResponseMatrix: cell (${index}, ${column}) is marked not reached but holds a response`,
        );
      }
    }
    return Object.freeze([...flags]);
  });
}

function checkIds(ids: readonly string[], expected: number, label: string): string[] {
  if (ids.length !== expected) {
    throw new RangeError(
      `ResponseMatrix: ${ids.length} ${label} ids for ${expected} ${label}s`,
    );
  }
  const seen = new Set<string>();
  for (const id of ids) {
    if (id.length === 0) throw new RangeError(`ResponseMatrix: empty ${label} id`);
    if (seen.has(id)) throw new RangeError(`ResponseMatrix: duplicate ${label} id "${id}"`);
    seen.add(id);
  }
  return [...ids];
}

export interface ParseCsvOptions {
  /** Treat the first row as item ids. Default true. */
  readonly header?: boolean;
  /** Treat the first column as person ids. Default false. */
  readonly index?: boolean;
  /** Field separator. Default a comma. */
  readonly separator?: string;
  /** Values read as a missing response, in addition to an empty field. */
  readonly missing?: readonly string[];
  /**
   * Values read as an item the candidate never reached. Default `NR`. A cell
   * holding one is missing, as an omission is, and is marked not reached.
   */
  readonly notReached?: readonly string[];
}

/**
 * Parse a response matrix from CSV text.
 *
 * Deliberately strict about what a cell may contain. A response file is nearly
 * always exported from somewhere else, and the interesting failure is not a
 * malformed file — that is obvious — but a file where one column came through as
 * `TRUE`/`FALSE` or `Y`/`N` and would be silently coerced. Anything that is not
 * a recognised score or an explicit missing marker throws, with its position.
 */
export function parseResponseCsv(text: string, options: ParseCsvOptions = {}): ResponseMatrix {
  const header = options.header ?? true;
  const index = options.index ?? false;
  const separator = options.separator ?? ',';
  const missing = new Set(['', 'NA', 'na', '.', ...(options.missing ?? [])]);
  const notReachedMarkers = new Set(options.notReached ?? ['NR']);
  for (const marker of notReachedMarkers) {
    if (missing.has(marker) || marker === '0' || marker === '1') {
      throw new RangeError(
        `parseResponseCsv: "${marker}" cannot mark a not-reached item, it already means something else`,
      );
    }
  }

  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
  if (lines.length === 0) throw new RangeError('parseResponseCsv: no rows found');

  let itemIds: string[] | undefined;
  let start = 0;
  if (header) {
    const cells = (lines[0] as string).split(separator).map((cell) => cell.trim());
    itemIds = index ? cells.slice(1) : cells;
    start = 1;
  }

  const personIds: string[] = [];
  const rows: Cell[][] = [];
  const notReached: boolean[][] = [];
  for (let line = start; line < lines.length; line += 1) {
    const cells = (lines[line] as string).split(separator).map((cell) => cell.trim());
    if (index) {
      const id = cells.shift();
      if (id === undefined || id.length === 0) {
        throw new RangeError(`parseResponseCsv: row ${line + 1} has no person id`);
      }
      personIds.push(id);
    }
    notReached.push(cells.map((cell) => notReachedMarkers.has(cell)));
    rows.push(
      cells.map((cell, column) => {
        if (missing.has(cell) || notReachedMarkers.has(cell)) return MISSING;
        if (cell === '0') return 0;
        if (cell === '1') return 1;
        throw new RangeError(
          `parseResponseCsv: row ${line + 1}, column ${column + 1}: ` +
            `expected 0, 1, a missing marker or a not-reached marker, received "${cell}"`,
        );
      }),
    );
  }

  return new ResponseMatrix({
    rows,
    notReached,
    ...(itemIds === undefined ? {} : { itemIds }),
    ...(index ? { personIds } : {}),
  });
}
