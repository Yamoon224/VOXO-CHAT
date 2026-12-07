// Agents multiples (consignes, modèle, sources et actions propres à chacun).
// Montées sous /api/tenant/agents. Même garde que le reste du mode agentic.
const express = require('express');
const { authenticate } = require('../middleware/authMiddleware');
const { requirePermission } = require('../middleware/permissionMiddleware');
const { validate } = require('../middleware/validationMiddleware');
const { createAgentSchema, updateAgentSchema } = require('../validators/agentValidators');
const controller = require('../controllers/agentController');

const router = express.Router();
const canRead = [authenticate, requirePermission('agentic', 'read')];
const canWrite = [authenticate, requirePermission('agentic', 'write')];

router.get('/', canRead, controller.list);
router.post('/', canWrite, validate(createAgentSchema), controller.create);
router.put('/:id', canWrite, validate(updateAgentSchema), controller.update);
router.post('/:id/default', canWrite, controller.makeDefault);
router.delete('/:id', canWrite, controller.remove);

module.exports = router;
