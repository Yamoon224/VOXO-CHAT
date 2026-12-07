// Outil `render_chart` : le LLM décrit un graphique à partir de données DÉJÀ lues
// (data_query / data_aggregate). Le serveur valide strictement la forme ; le client
// (widget, dashboard) dessine en SVG, sans exécuter le moindre code venant du modèle.
const TOOL_CHART = 'render_chart';
const TYPES = ['bar', 'line', 'pie'];
const MAX_POINTS = 30;
const MAX_SERIES = 4;
const MAX_CHARTS_PER_TURN = 3;

const text = (value, max) => String(value ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max);

function definition() {
  return { type: 'function', function: {
    name: TOOL_CHART,
    description: "Affiche un graphique à l'utilisateur à partir de données que tu as DÉJÀ obtenues avec data_query ou data_aggregate (n'invente jamais de valeurs). "
      + "Utilise bar pour comparer des catégories, line pour une évolution dans le temps, pie pour une répartition (une seule série). Ajoute ensuite une courte analyse en texte.",
    parameters: {
      type: 'object',
      properties: {
        type: { type: 'string', enum: TYPES },
        title: { type: 'string', description: 'Titre court du graphique' },
        labels: { type: 'array', items: { type: 'string' }, description: `Libellés de l'axe (${MAX_POINTS} max)` },
        series: {
          type: 'array',
          description: `Séries de valeurs numériques, même longueur que labels (${MAX_SERIES} max)`,
          items: { type: 'object', properties: { name: { type: 'string' }, values: { type: 'array', items: { type: 'number' } } }, required: ['name', 'values'] },
        },
        unit: { type: 'string', description: 'Unité facultative (€, %, commandes…)' },
      },
      required: ['type', 'labels', 'series'],
    },
  } };
}

/** Retourne { chart } ou { error } ; jamais d'exception (le résultat est renvoyé au LLM). */
function validate(args = {}) {
  if (!TYPES.includes(args.type)) return { error: 'invalid_chart_type' };
  if (!Array.isArray(args.labels) || args.labels.length < 1 || args.labels.length > MAX_POINTS) return { error: 'invalid_labels' };
  if (!Array.isArray(args.series) || args.series.length < 1 || args.series.length > MAX_SERIES) return { error: 'invalid_series' };
  if (args.type === 'pie' && args.series.length !== 1) return { error: 'pie_needs_one_series' };
  const labels = args.labels.map(label => text(label, 60));
  const series = [];
  for (const item of args.series) {
    if (!Array.isArray(item?.values) || item.values.length !== labels.length) return { error: 'series_length_mismatch' };
    const values = item.values.map(Number);
    if (values.some(value => !Number.isFinite(value))) return { error: 'series_not_numeric' };
    if (args.type === 'pie' && values.some(value => value < 0)) return { error: 'pie_negative_value' };
    series.push({ name: text(item.name, 60), values });
  }
  return { chart: { type: args.type, title: text(args.title, 120), labels, series, unit: text(args.unit, 16) } };
}

module.exports = { TOOL_CHART, MAX_CHARTS_PER_TURN, definition, validate };
