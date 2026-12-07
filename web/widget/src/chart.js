// Graphique SVG (barres, courbes, secteurs) décrit par l'agent, dessiné avec
// createElementNS : aucune chaîne HTML, donc rien d'exécutable venant du modèle.
const NS = 'http://www.w3.org/2000/svg';
const COLORS = ['#2563eb', '#16a34a', '#f59e0b', '#db2777'];
const W = 480;
const H = 240;
const PAD = { top: 12, right: 12, bottom: 44, left: 48 };

const format = value => {
  if (Math.abs(value) >= 1000) return new Intl.NumberFormat(undefined, { notation: 'compact', maximumFractionDigits: 1 }).format(value);
  return String(Math.round(value * 100) / 100);
};
const shorten = (label, max = 10) => (label.length > max ? `${label.slice(0, max - 1)}…` : label);

function svg(tag, attributes = {}, text) {
  const node = document.createElementNS(NS, tag);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, String(value));
  if (text !== undefined) node.textContent = text;
  return node;
}

function withTitle(node, text) {
  node.appendChild(svg('title', {}, text));
  return node;
}

function drawCartesian(root, chart) {
  const all = chart.series.flatMap(serie => serie.values);
  const max = Math.max(0, ...all);
  const min = Math.min(0, ...all);
  const span = max - min || 1;
  const innerW = W - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;
  const count = chart.labels.length;
  const y = value => PAD.top + innerH - ((value - min) / span) * innerH;
  const unit = chart.unit ? ` ${chart.unit}` : '';

  for (let index = 0; index <= 4; index += 1) {
    const value = min + ((max - min) * index) / 4;
    const lineY = PAD.top + innerH - (innerH * index) / 4;
    root.append(
      svg('line', { x1: PAD.left, x2: W - PAD.right, y1: lineY, y2: lineY, stroke: 'currentColor', 'stroke-opacity': 0.12 }),
      svg('text', { x: PAD.left - 6, y: lineY + 3, 'text-anchor': 'end', 'font-size': 10, fill: 'currentColor', 'fill-opacity': 0.6 }, format(value))
    );
  }
  const step = Math.ceil(count / 8);
  chart.labels.forEach((label, index) => {
    if (index % step) return;
    root.appendChild(svg('text', { x: PAD.left + (innerW / count) * (index + 0.5), y: H - PAD.bottom + 14, 'text-anchor': 'middle', 'font-size': 10, fill: 'currentColor', 'fill-opacity': 0.7 }, shorten(label)));
  });

  chart.series.forEach((serie, seriesIndex) => {
    const color = COLORS[seriesIndex % COLORS.length];
    const tip = (index) => `${chart.labels[index]} · ${serie.name}: ${format(serie.values[index])}${unit}`;
    if (chart.type === 'bar') {
      const group = innerW / count;
      const barWidth = Math.max(2, (group * 0.7) / chart.series.length);
      serie.values.forEach((value, index) => {
        root.appendChild(withTitle(svg('rect', {
          x: PAD.left + group * index + group * 0.15 + barWidth * seriesIndex,
          y: Math.min(y(value), y(0)), width: barWidth, height: Math.abs(y(value) - y(0)), rx: 2, fill: color
        }), tip(index)));
      });
      return;
    }
    const cx = index => PAD.left + (innerW / count) * (index + 0.5);
    root.appendChild(svg('polyline', { fill: 'none', stroke: color, 'stroke-width': 2, points: serie.values.map((value, index) => `${cx(index)},${y(value)}`).join(' ') }));
    serie.values.forEach((value, index) => root.appendChild(withTitle(svg('circle', { cx: cx(index), cy: y(value), r: 3, fill: color }), tip(index))));
  });
}

function drawPie(root, chart) {
  const values = chart.series[0].values;
  const total = values.reduce((sum, value) => sum + value, 0) || 1;
  const positive = values.filter(value => value > 0).length;
  const radius = 80;
  const cx = 110;
  const cy = 120;
  let angle = -Math.PI / 2;
  values.forEach((value, index) => {
    const slice = (value / total) * Math.PI * 2;
    const start = angle;
    angle += slice;
    if (value <= 0) return;
    const point = a => `${cx + radius * Math.cos(a)} ${cy + radius * Math.sin(a)}`;
    const d = positive === 1
      ? `M ${cx - radius} ${cy} a ${radius} ${radius} 0 1 0 ${2 * radius} 0 a ${radius} ${radius} 0 1 0 ${-2 * radius} 0`
      : `M ${cx} ${cy} L ${point(start)} A ${radius} ${radius} 0 ${slice > Math.PI ? 1 : 0} 1 ${point(start + slice)} Z`;
    root.appendChild(svg('path', { d, fill: COLORS[index % COLORS.length], 'fill-opacity': 1 - Math.floor(index / COLORS.length) * 0.25, stroke: '#fff' }));
  });
  chart.labels.slice(0, 10).forEach((label, index) => {
    const row = svg('g', { transform: `translate(230 ${24 + index * 20})` });
    row.append(
      svg('rect', { width: 10, height: 10, rx: 2, fill: COLORS[index % COLORS.length], 'fill-opacity': 1 - Math.floor(index / COLORS.length) * 0.25 }),
      svg('text', { x: 16, y: 9, 'font-size': 11, fill: 'currentColor' }, `${shorten(label, 22)} · ${Math.round((values[index] / total) * 100)}%`)
    );
    root.appendChild(row);
  });
}

export function createChart(chart) {
  const figure = document.createElement('figure');
  figure.className = 'vx-chart';
  if (chart.title) {
    const caption = document.createElement('figcaption');
    caption.textContent = chart.unit ? `${chart.title} (${chart.unit})` : chart.title;
    figure.appendChild(caption);
  }
  const root = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': chart.title || 'chart' });
  if (chart.type === 'pie') drawPie(root, chart); else drawCartesian(root, chart);
  figure.appendChild(root);
  if (chart.type !== 'pie' && chart.series.length > 1) {
    const legend = document.createElement('div');
    legend.className = 'vx-chart-legend';
    chart.series.forEach((serie, index) => {
      const item = document.createElement('span');
      const swatch = document.createElement('i');
      swatch.style.background = COLORS[index % COLORS.length];
      item.append(swatch, document.createTextNode(serie.name));
      legend.appendChild(item);
    });
    figure.appendChild(legend);
  }
  return figure;
}
