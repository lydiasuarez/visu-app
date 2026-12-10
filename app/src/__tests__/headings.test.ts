import { describe, expect, it } from 'vitest';

import { sourceFiles } from './sourceFiles';

describe('encabezados', () => {
  it('se declaran con heading(n), no con accessibilityRole="header" (que no lleva nivel)', () => {
    const old = sourceFiles()
      .filter(({ code }) => /accessibilityRole=["{']*header|role=["']heading/.test(code))
      .map(({ file }) => file);
    expect(old).toEqual([]);
  });
});
