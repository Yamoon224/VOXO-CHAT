// Conversion entre un agent (API) et le brouillon du formulaire (champs texte).
const list = text => [...new Set(String(text || '').split(/[\s,;]+/).map(item => item.trim()).filter(Boolean))]

export function draftFromAgent(agent) {
  const restrictions = agent.restrictions || {}
  return {
    name: agent.name, description: agent.description, instructions: agent.instructions, model: agent.model || '',
    connectorIds: agent.connectorIds, actionIds: agent.actionIds,
    role: agent.role || '',
    allowedRolesText: (agent.allowedRoles || []).join(', '),
    permissions: { dataRead: agent.permissions?.dataRead !== false, apiActions: agent.permissions?.apiActions !== false, charts: agent.permissions?.charts !== false, knowledge: agent.permissions?.knowledge !== false },
    resources: restrictions.resources || {},
    hiddenColumnsText: (restrictions.hiddenColumns || []).join(', '),
    maxRows: restrictions.maxRows ? String(restrictions.maxRows) : '',
  }
}

export function payloadFromDraft(draft) {
  const { allowedRolesText, hiddenColumnsText, resources, maxRows, ...rest } = draft
  const rows = parseInt(maxRows, 10)
  return {
    ...rest,
    model: draft.model.trim(),
    role: draft.role.trim(),
    allowedRoles: list(allowedRolesText).map(role => role.toLowerCase()),
    restrictions: {
      resources: Object.fromEntries(Object.entries(resources).filter(([id]) => draft.connectorIds.includes(id))),
      hiddenColumns: list(hiddenColumnsText),
      ...(rows > 0 ? { maxRows: Math.min(rows, 50) } : {}),
    },
  }
}
