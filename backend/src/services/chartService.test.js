const chartService = require('./chartService');

const ok = { type: 'bar', title: 'Ventes', labels: ['jan', 'fév'], series: [{ name: 'CA', values: [10, 20] }] };

describe('chartService.validate', () => {
  test('accepts a well-formed chart and normalises it', () => {
    const { chart } = chartService.validate({ ...ok, unit: '€', series: [{ name: 'CA', values: ['10', 20] }] });
    expect(chart).toEqual({ type: 'bar', title: 'Ventes', labels: ['jan', 'fév'], series: [{ name: 'CA', values: [10, 20] }], unit: '€' });
  });

  test.each([
    [{ ...ok, type: 'scatter' }, 'invalid_chart_type'],
    [{ ...ok, labels: [] }, 'invalid_labels'],
    [{ ...ok, labels: Array.from({ length: 31 }, (_, i) => `l${i}`) }, 'invalid_labels'],
    [{ ...ok, series: [] }, 'invalid_series'],
    [{ ...ok, series: [{ name: 'a', values: [1] }] }, 'series_length_mismatch'],
    [{ ...ok, series: [{ name: 'a', values: [1, 'x'] }] }, 'series_not_numeric'],
    [{ ...ok, type: 'pie', series: [{ name: 'a', values: [1, 1] }, { name: 'b', values: [1, 1] }] }, 'pie_needs_one_series'],
    [{ ...ok, type: 'pie', series: [{ name: 'a', values: [1, -1] }] }, 'pie_negative_value'],
  ])('rejects %#', (args, error) => {
    expect(chartService.validate(args)).toEqual({ error });
  });

  test('strips control characters and truncates texts', () => {
    const { chart } = chartService.validate({ ...ok, title: `x${'y'.repeat(300)}\n`, labels: ['a\u0000b', 'c'] });
    expect(chart.title).toHaveLength(120);
    expect(chart.labels[0]).toBe('a b');
  });
});
