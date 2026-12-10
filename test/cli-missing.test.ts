import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import { readResponses } from '../src/cli/missing.js';
import { main } from '../src/cli/run.js';

function capture(argv: readonly string[]): { code: number; out: string; err: string } {
  let out = '';
  let err = '';
  vi.spyOn(process.stdout, 'write').mockImplementation((chunk) => {
    out += String(chunk);
    return true;
  });
  vi.spyOn(process.stderr, 'write').mockImplementation((chunk) => {
    err += String(chunk);
    return true;
  });
  try {
    return { code: main(argv), out, err };
  } finally {
    vi.restoreAllMocks();
  }
}

afterEach(() => {
  vi.restoreAllMocks();
});

const dir = mkdtempSync(join(tmpdir(), 'calibrate-missing-'));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

// Six respondents, four items. Respondent 2 left b blank and never reached d;
// respondent 3 is marked as never reaching c or d; respondent 5 never reached d.
const TEXT = 'a,b,c,d\n1,0,1,1\n1,,0,\n0,1,NR,NR\n1,1,1,0\n0,0,1,\n1,1,0,1\n';
const FILE = join(dir, 'responses.csv');
writeFileSync(FILE, TEXT);

const defaults = {
  index: 0,
  omitted: 'drop',
  'not-reached': 'trailing',
  'not-reached-marker': 'NR',
} as const;

describe('reading a response file under a missing-response policy', () => {
  it('reads trailing blanks as never reached by default and drops everything missing', () => {
    const { matrix, note } = readResponses(TEXT, defaults);
    expect(matrix.missingKind(1, 1)).toBe('omitted');
    expect(matrix.missingKind(1, 3)).toBe('notReached');
    expect(matrix.at(1, 1)).toBeNull();
    expect(note).toBe(
      'Missing: 1 omitted (dropped), 4 not reached (dropped); ' +
        '50.0% of respondents finished, 50.0% reached the last item',
    );
  });

  it('reads only the marker as never reached when asked, so trailing blanks become omissions', () => {
    const { matrix, note } = readResponses(TEXT, { ...defaults, 'not-reached': 'marked' });
    expect(matrix.missingKind(1, 3)).toBe('omitted');
    expect(matrix.missingKind(2, 3)).toBe('notReached');
    expect(note).toContain('3 omitted (dropped), 2 not reached (dropped)');
    expect(note).toContain('83.3% of respondents finished');
  });

  it('scores omissions as incorrect and never an item that was not reached', () => {
    const { matrix, note } = readResponses(TEXT, { ...defaults, omitted: 'incorrect' });
    expect(matrix.at(1, 1)).toBe(0);
    expect(matrix.at(1, 3)).toBeNull();
    expect(matrix.at(2, 2)).toBeNull();
    expect(note).toContain('1 omitted (scored as incorrect)');
  });

  it('takes another marker', () => {
    const text = TEXT.replaceAll('NR', '-9');
    const { matrix } = readResponses(text, { ...defaults, 'not-reached-marker': '-9' });
    expect(matrix.missingKind(2, 2)).toBe('notReached');
  });

  it('says nothing about missing responses when there are none', () => {
    expect(readResponses('a,b\n1,0\n0,1\n', defaults).note).toBe('');
  });
});

describe('the fit and mml commands', () => {
  for (const command of ['fit', 'mml']) {
    it(`${command} reports what was missing and what it did with it`, () => {
      const { code, out } = capture([command, '--file', FILE]);
      expect(code).toBe(0);
      expect(out).toContain(
        `Source: ${FILE}: 6 respondents, 4 items\nMissing: 1 omitted (dropped), 4 not reached (dropped)`,
      );
    });

    it(`${command} scores omissions as incorrect on request`, () => {
      const { code, out } = capture([command, '--file', FILE, '--omitted', 'incorrect']);
      expect(code).toBe(0);
      expect(out).toContain('Missing: 1 omitted (scored as incorrect), 4 not reached (dropped)');
    });

    it(`${command} refuses a policy it does not have, with the usage`, () => {
      const { code, out, err } = capture([command, '--file', FILE, '--omitted', 'maybe']);
      expect(code).toBe(1);
      expect(out + err).toContain('option "--omitted" must be one of: drop, incorrect');
      expect(out + err).toContain('--not-reached-marker');
    });
  }

  it('reaches a different difficulty for the item someone left blank once that is scored', () => {
    const difficultyOfB = (out: string): string => {
      const line = out.split('\n').find((row) => /^\s*b\s/.test(row));
      expect(line, out).toBeDefined();
      return line as string;
    };
    const dropped = capture(['fit', '--file', FILE]).out;
    const scored = capture(['fit', '--file', FILE, '--omitted', 'incorrect']).out;
    expect(difficultyOfB(scored)).not.toBe(difficultyOfB(dropped));
  });
});
