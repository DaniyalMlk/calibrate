import { parseResponseCsv, type ResponseMatrix } from '../calibration/matrix.js';
import { inferNotReached, scoreOmitted, speededness } from '../calibration/missing.js';
import type { OptionSpecs, ParsedOptions } from './options.js';

/** The flags every command that reads a response file takes for its missing cells. */
export const MISSING_OPTIONS = {
  omitted: {
    kind: 'string',
    fallback: 'drop',
    describe: 'An item reached and left blank: drop it, or score it as incorrect',
    choices: ['drop', 'incorrect'],
  },
  'not-reached': {
    kind: 'string',
    fallback: 'trailing',
    describe: 'Items never reached: each row\'s trailing blanks, or only cells holding the marker',
    choices: ['trailing', 'marked'],
  },
  'not-reached-marker': {
    kind: 'string',
    fallback: 'NR',
    describe: 'Value in the file marking an item the respondent never reached',
  },
} as const satisfies OptionSpecs;

export interface Responses {
  readonly matrix: ResponseMatrix;
  /** One line saying what was missing and what was done with it, or empty. */
  readonly note: string;
}

/**
 * Read a response file and apply the missing-response policy the flags chose.
 *
 * Items never reached are always dropped, since they carry nothing about the
 * respondent. Omissions are dropped by default, as they always were, and scored
 * as incorrect on request.
 */
export function readResponses(
  text: string,
  options: ParsedOptions<typeof MISSING_OPTIONS> & { readonly index: number },
): Responses {
  const parsed = parseResponseCsv(text, {
    index: options.index === 1,
    notReached: [options['not-reached-marker']],
  });
  const marked = options['not-reached'] === 'trailing' ? inferNotReached(parsed) : parsed;
  const summary = speededness(marked);
  const matrix = options.omitted === 'incorrect' ? scoreOmitted(marked) : marked;
  if (summary.omittedCells === 0 && summary.notReachedCells === 0) return { matrix, note: '' };

  const share = (summary.completedShare * 100).toFixed(1);
  const last = ((summary.reachedShare.at(-1) ?? 1) * 100).toFixed(1);
  const omissions = options.omitted === 'incorrect' ? 'scored as incorrect' : 'dropped';
  return {
    matrix,
    note:
      `Missing: ${summary.omittedCells} omitted (${omissions}), ` +
      `${summary.notReachedCells} not reached (dropped); ` +
      `${share}% of respondents finished, ${last}% reached the last item`,
  };
}
