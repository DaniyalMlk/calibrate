import { describe, expect, it } from 'vitest';
import { MISSING, parseResponseCsv, ResponseMatrix, type Cell } from '../src/calibration/matrix.js';
import { inferNotReached, scoreOmitted, speededness } from '../src/calibration/missing.js';
import { marginalCalibrate } from '../src/calibration/mml.js';
import { createRng } from '../src/core/random.js';
import type { Item } from '../src/models/item.js';
import { drawPopulation, normalPopulation } from '../src/simulation/population.js';
import { simulateMatrix } from '../src/simulation/respondent.js';

const _ = MISSING;

describe('the not-reached mark on a response matrix', () => {
  it('defaults to none, so every missing cell reads as omitted', () => {
    const matrix = new ResponseMatrix({ rows: [[1, _, 0]] });
    expect(matrix.missingKind(0, 0)).toBeUndefined();
    expect(matrix.missingKind(0, 1)).toBe('omitted');
    expect(matrix.notReachedMask()).toEqual([[false, false, false]]);
  });

  it('reads a mark as not reached', () => {
    const matrix = new ResponseMatrix({ rows: [[1, _, _]], notReached: [[false, false, true]] });
    expect(matrix.missingKind(0, 1)).toBe('omitted');
    expect(matrix.missingKind(0, 2)).toBe('notReached');
  });

  it('refuses a mark on a cell that holds a response', () => {
    expect(
      () => new ResponseMatrix({ rows: [[1, 0]], notReached: [[true, false]] }),
    ).toThrow(/cell \(0, 0\) is marked not reached but holds a response/);
  });

  it('refuses a mask of the wrong shape', () => {
    expect(() => new ResponseMatrix({ rows: [[1, 0]], notReached: [] })).toThrow(/0 rows, expected 1/);
    expect(
      () => new ResponseMatrix({ rows: [[1, 0]], notReached: [[false]] }),
    ).toThrow(/1 flags, expected 2/);
  });

  it('refuses a flag that is not a boolean', () => {
    const notReached = [[false, 1 as unknown as boolean]];
    expect(() => new ResponseMatrix({ rows: [[1, _]], notReached })).toThrow(/must be true or false/);
  });

  it('does not let a caller change the mask through the copy it hands out', () => {
    const matrix = new ResponseMatrix({ rows: [[_]], notReached: [[true]] });
    const mask = matrix.notReachedMask();
    (mask[0] as boolean[])[0] = false;
    expect(matrix.missingKind(0, 0)).toBe('notReached');
  });
});

describe('the not-reached marker in a CSV file', () => {
  it('reads NR as missing and not reached, and a blank as omitted', () => {
    const matrix = parseResponseCsv('a,b,c\n1,,NR\n0,1,1\n');
    expect(matrix.row(0)).toEqual([1, _, _]);
    expect(matrix.missingKind(0, 1)).toBe('omitted');
    expect(matrix.missingKind(0, 2)).toBe('notReached');
    expect(matrix.missingKind(1, 2)).toBeUndefined();
  });

  it('takes other markers in place of NR', () => {
    const matrix = parseResponseCsv('a,b\n1,-9\n', { notReached: ['-9'] });
    expect(matrix.missingKind(0, 1)).toBe('notReached');
    expect(() => parseResponseCsv('a,b\n1,NR\n', { notReached: ['-9'] })).toThrow(
      /not-reached marker, received "NR"/,
    );
  });

  it('refuses a not-reached marker that already means something', () => {
    for (const marker of ['NA', '', '0', '1']) {
      expect(() => parseResponseCsv('a\n1\n', { notReached: [marker] })).toThrow(
        /cannot mark a not-reached item/,
      );
    }
  });
});

describe('inferNotReached', () => {
  const matrix = new ResponseMatrix({
    rows: [
      [1, _, 0, _, _],
      [_, _, _, _, _],
      [1, 1, 0, 1, 0],
      [_, 1, _, 1, _],
    ],
    itemIds: ['a', 'b', 'c', 'd', 'e'],
    personIds: ['w', 'x', 'y', 'z'],
  });
  const inferred = inferNotReached(matrix);
  const kinds = (m: ResponseMatrix): (string | undefined)[][] =>
    m.toArray().map((row, person) => row.map((_cell, item) => m.missingKind(person, item)));

  it('marks the trailing run of each row and nothing before the last response', () => {
    expect(kinds(inferred)).toEqual([
      [undefined, 'omitted', undefined, 'notReached', 'notReached'],
      ['notReached', 'notReached', 'notReached', 'notReached', 'notReached'],
      [undefined, undefined, undefined, undefined, undefined],
      ['omitted', undefined, 'omitted', undefined, 'notReached'],
    ]);
  });

  it('changes no cell and keeps the identifiers', () => {
    expect(inferred.toArray()).toEqual(matrix.toArray());
    expect(inferred.itemIds).toEqual(matrix.itemIds);
    expect(inferred.personIds).toEqual(matrix.personIds);
  });

  it('keeps a mark the file already carried, even before a later response', () => {
    const marked = new ResponseMatrix({ rows: [[_, 1]], notReached: [[true, false]] });
    expect(inferNotReached(marked).missingKind(0, 0)).toBe('notReached');
  });

  it('is idempotent', () => {
    expect(kinds(inferNotReached(inferred))).toEqual(kinds(inferred));
  });
});

describe('scoreOmitted', () => {
  it('scores an omission as incorrect and leaves an item never reached missing', () => {
    const matrix = inferNotReached(new ResponseMatrix({ rows: [[1, _, 1, _, _]] }));
    const scored = scoreOmitted(matrix);
    expect(scored.row(0)).toEqual([1, 0, 1, _, _]);
    expect(scored.missingKind(0, 3)).toBe('notReached');
    expect(scored.personScore(0)).toEqual({ correct: 2, answered: 3 });
  });

  it('scores every missing cell when nothing is marked, which is why marking comes first', () => {
    const scored = scoreOmitted(new ResponseMatrix({ rows: [[1, _, _]] }));
    expect(scored.row(0)).toEqual([1, 0, 0]);
  });

  it('leaves the matrix it was given alone', () => {
    const matrix = new ResponseMatrix({ rows: [[_, 1]] });
    scoreOmitted(matrix);
    expect(matrix.at(0, 0)).toBe(_);
  });
});

describe('speededness', () => {
  it('counts who reached each item and who finished', () => {
    const matrix = inferNotReached(
      new ResponseMatrix({
        rows: [
          [1, 0, 1, 1],
          [1, _, 0, _],
          [0, 1, _, _],
          [1, 1, 1, 0],
        ],
      }),
    );
    const summary = speededness(matrix);
    expect(summary.reached).toEqual([4, 4, 3, 2]);
    expect(summary.reachedShare).toEqual([1, 1, 0.75, 0.5]);
    expect(summary.completedShare).toBe(0.5);
    expect(summary.notReachedCells).toBe(3);
    expect(summary.omittedCells).toBe(1);
  });

  it('counts only what is marked, so an unmarked file reads as finished', () => {
    const summary = speededness(new ResponseMatrix({ rows: [[1, _, _]] }));
    expect(summary.completedShare).toBe(1);
    expect(summary.omittedCells).toBe(2);
    expect(summary.notReachedCells).toBe(0);
  });
});

/**
 * What the two kinds of missing do to a calibration.
 *
 * Twenty Rasch items spread evenly from -1.5 to 1.5, two thousand candidates
 * from a standard normal, fitted by marginal maximum likelihood. Each check is
 * run over five seeds and compared against the fit to the same candidates with
 * nothing missing, rather than against the generating values, so that the
 * sampling error of the sample itself is not mistaken for the effect.
 */
const ITEMS: Item[] = Array.from({ length: 20 }, (_cell, index) => ({
  id: `i-${index}`,
  parameters: { a: 1, b: -1.5 + (3 * index) / 19, c: 0, d: 1, metric: 'logistic' as const },
}));
const SEEDS = [1, 2, 3, 4, 5];

function difficulties(matrix: ResponseMatrix): number[] {
  return marginalCalibrate(matrix).items.map((item) => item.difficulty);
}

function complete(seed: number): ResponseMatrix {
  return simulateMatrix(ITEMS, drawPopulation(normalPopulation(), 2000, seed), seed + 100);
}

describe('a speeded test', () => {
  // Four candidates in ten run out of time, somewhere in the last six items,
  // independently of their ability. The remaining responses are untouched.
  function speeded(full: ResponseMatrix, seed: number): ResponseMatrix {
    const rng = createRng(seed + 200);
    const rows = full.toArray().map((row): Cell[] => {
      const stop = rng.next() < 0.4 ? row.length - 1 - Math.floor(rng.next() * 6) : row.length;
      return row.map((cell, item) => (item >= stop ? _ : cell));
    });
    return new ResponseMatrix({ rows });
  }

  const runs = SEEDS.map((seed) => {
    const full = complete(seed);
    const cut = speeded(full, seed);
    const asWrong = new ResponseMatrix({
      rows: cut.toArray().map((row) => row.map((cell) => (cell === _ ? 0 : cell))),
    });
    return {
      full: difficulties(full),
      wrong: difficulties(asWrong),
      marked: difficulties(scoreOmitted(inferNotReached(cut))),
      completed: speededness(inferNotReached(cut)).completedShare,
    };
  });

  it('left about six candidates in ten finishing', () => {
    for (const run of runs) {
      expect(run.completed).toBeGreaterThan(0.55);
      expect(run.completed).toBeLessThan(0.65);
    }
  });

  it('makes the last item far too hard when unreached items are scored as wrong', () => {
    // Measured at 0.69 to 0.75 logits over these seeds.
    for (const run of runs) {
      const shift = (run.wrong[19] as number) - (run.full[19] as number);
      expect(shift).toBeGreaterThan(0.5);
      expect(shift).toBeLessThan(1);
    }
  });

  it('leaves the last item where the complete data put it once they are marked and dropped', () => {
    // Measured within 0.07 logits over these seeds: the sampling error of
    // calibrating that item on fewer candidates, and with no sign to it.
    const shifts = runs.map((run) => (run.marked[19] as number) - (run.full[19] as number));
    for (const shift of shifts) expect(Math.abs(shift)).toBeLessThan(0.15);
    expect(shifts.some((shift) => shift > 0)).toBe(true);
    expect(shifts.some((shift) => shift < 0)).toBe(true);
  });

  it('does not move the first item, which every candidate reached, under either policy', () => {
    for (const run of runs) {
      expect(Math.abs((run.wrong[0] as number) - (run.full[0] as number))).toBeLessThan(0.05);
      expect(Math.abs((run.marked[0] as number) - (run.full[0] as number))).toBeLessThan(0.05);
    }
  });
});

describe('informative omissions', () => {
  // Candidates leave blank three in ten of the items they would have failed
  // and three in a hundred of those they would have passed. Nothing is marked
  // not reached, because nobody ran out of time.
  function omitted(full: ResponseMatrix, seed: number): ResponseMatrix {
    const rng = createRng(seed + 300);
    const rows = full.toArray().map((row) =>
      row.map((cell): Cell => {
        const draw = rng.next();
        if (cell === 0 && draw < 0.3) return _;
        if (cell === 1 && draw < 0.03) return _;
        return cell;
      }),
    );
    return new ResponseMatrix({ rows });
  }

  const mean = (values: readonly number[]): number =>
    values.reduce((total, value) => total + value, 0) / values.length;
  const runs = SEEDS.map((seed) => {
    const full = complete(seed);
    const blanks = omitted(full, seed);
    const reference = difficulties(full);
    const shift = (estimates: readonly number[]): number =>
      mean(estimates.map((value, index) => value - (reference[index] as number)));
    return {
      dropped: shift(difficulties(blanks)),
      incorrect: shift(difficulties(scoreOmitted(blanks))),
    };
  });

  it('makes every item look easier when the omissions are dropped', () => {
    // Measured at -0.34 logits on average over these seeds.
    for (const run of runs) {
      expect(run.dropped).toBeLessThan(-0.25);
      expect(run.dropped).toBeGreaterThan(-0.45);
    }
  });

  it('overshoots the other way, by much less, when they are scored as incorrect', () => {
    // The few passes left blank are scored as failures, so the items now come
    // out slightly hard: measured at 0.07 to 0.09 logits over these seeds.
    for (const run of runs) {
      expect(run.incorrect).toBeGreaterThan(0.03);
      expect(run.incorrect).toBeLessThan(0.15);
      expect(Math.abs(run.incorrect)).toBeLessThan(Math.abs(run.dropped) / 2);
    }
  });
});
