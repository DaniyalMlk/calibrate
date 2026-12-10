import { MISSING, ResponseMatrix, type Cell } from './matrix.js';

/**
 * Mark the trailing run of missing responses in each row as not reached.
 *
 * Column order is taken to be the order the items were administered in, so the
 * missing cells after a candidate's last response are the items they never got
 * to. Missing cells before it were reached and left blank, and stay omitted.
 * Marks already on the matrix are kept: a cell a file said was not reached is
 * not turned back into an omission because something follows it.
 *
 * This is an inference from position and nothing else. A candidate who reached
 * the last three items and chose to leave them blank reads here exactly as one
 * who ran out of time, which is why a file that records the difference should
 * carry a not-reached marker instead.
 */
export function inferNotReached(matrix: ResponseMatrix): ResponseMatrix {
  const rows = matrix.toArray();
  const mask = matrix.notReachedMask();
  for (const [person, row] of rows.entries()) {
    const flags = mask[person] as boolean[];
    for (let item = row.length - 1; item >= 0 && row[item] === MISSING; item -= 1) {
      flags[item] = true;
    }
  }
  return rebuild(matrix, rows, mask);
}

/**
 * Score every omitted response as incorrect, and leave not-reached ones missing.
 *
 * An omission is informative when candidates leave blank the items they expect
 * to fail, and dropping it then credits them with the failures they avoided:
 * difficulties come out low and abilities high. An item never reached carries
 * no such information, and scoring it as a failure is the opposite mistake,
 * which lands hardest on the last items of a timed test and on the candidates
 * who were slowest. So the two are treated differently, and which cells are
 * which has to be known first, from a marker in the file or from
 * `inferNotReached`. On a matrix with no not-reached marks every missing cell
 * is an omission and every one of them is scored as a failure.
 */
export function scoreOmitted(matrix: ResponseMatrix): ResponseMatrix {
  const rows = matrix.toArray();
  for (const [person, row] of rows.entries()) {
    for (const [item, cell] of row.entries()) {
      if (cell === MISSING && matrix.missingKind(person, item) === 'omitted') row[item] = 0;
    }
  }
  return rebuild(matrix, rows, matrix.notReachedMask());
}

/** How far through the test candidates got, read off the not-reached marks. */
export interface Speededness {
  /** For each item, the number of candidates who reached it. */
  readonly reached: readonly number[];
  /** For each item, the share of candidates who reached it. */
  readonly reachedShare: readonly number[];
  /** The share of candidates with no item marked not reached. */
  readonly completedShare: number;
  /** Missing cells marked not reached. */
  readonly notReachedCells: number;
  /** Missing cells not marked, read as items reached and left blank. */
  readonly omittedCells: number;
}

/**
 * Summarise how much of a test went unreached.
 *
 * The share reaching each item is the plain reading of whether a test was
 * speeded: if it falls away towards the end, the last items were calibrated on
 * the candidates who worked fastest, and their difficulties describe that group
 * rather than everyone. It counts only what is marked, so call
 * `inferNotReached` first on a file that carries no marker.
 */
export function speededness(matrix: ResponseMatrix): Speededness {
  const reached = new Array<number>(matrix.itemCount).fill(0);
  let completed = 0;
  let notReachedCells = 0;
  let omittedCells = 0;
  for (let person = 0; person < matrix.personCount; person += 1) {
    let finished = true;
    for (let item = 0; item < matrix.itemCount; item += 1) {
      const kind = matrix.missingKind(person, item);
      if (kind === 'notReached') {
        notReachedCells += 1;
        finished = false;
        continue;
      }
      if (kind === 'omitted') omittedCells += 1;
      reached[item] = (reached[item] as number) + 1;
    }
    if (finished) completed += 1;
  }
  const people = matrix.personCount;
  return {
    reached,
    reachedShare: reached.map((count) => count / people),
    completedShare: completed / people,
    notReachedCells,
    omittedCells,
  };
}

function rebuild(
  matrix: ResponseMatrix,
  rows: readonly (readonly Cell[])[],
  notReached: readonly (readonly boolean[])[],
): ResponseMatrix {
  return new ResponseMatrix({
    rows,
    notReached,
    personIds: matrix.personIds,
    itemIds: matrix.itemIds,
  });
}
