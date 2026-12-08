const { normalizeDashes } = require('./dashNormalizer');

describe('normalizeDashes', () => {
  it('replaces the en dash and its HTML entities with a plain hyphen', () => {
    expect(normalizeDashes('Offre – août')).toBe('Offre - août');
    expect(normalizeDashes('a &#8211; b &#x2013; c &ndash; d')).toBe('a - b - c - d');
  });

  it('leaves other dashes and non-strings untouched', () => {
    expect(normalizeDashes('em — dash and a-b')).toBe('em — dash and a-b');
    expect(normalizeDashes(null)).toBeNull();
    expect(normalizeDashes(undefined)).toBeUndefined();
  });
});
