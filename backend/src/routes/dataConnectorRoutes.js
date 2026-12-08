// Connecteurs de données (SQL, Airtable, Notion, Sheets) + secret d'identité RBAC.
// Montées sous /api/tenant/data-connectors (authenticate + tenant déjà appliqués).
// Même garde que les actions agent : donner accès à des données au chatbot est
// une décision du propriétaire (ressource `agentic`).
const express = require('express');
const { authenticate } = require('../middleware/authMiddleware');
const { requirePermission } = require('../middleware/permissionMiddleware');
const { validate } = require('../middleware/validationMiddleware');
const { createDataConnectorSchema, testDataConnectorSchema, updateDataConnectorSchema } = require('../validators/dataConnectorValidators');
const controller = require('../controllers/dataConnectorController');

const router = express.Router();
const canRead = [authenticate, requirePermission('agentic', 'read')];
const canWrite = [authenticate, requirePermission('agentic', 'write')];

router.get('/', canRead, controller.list);
router.get('/identity', canRead, controller.identityStatus);
router.post('/identity/rotate', canWrite, controller.rotateIdentitySecret);
router.post('/test-connection', canWrite, validate(testDataConnectorSchema), controller.testConnection);
router.post('/', canWrite, validate(createDataConnectorSchema), controller.create);
router.put('/:id', canWrite, validate(updateDataConnectorSchema), controller.update);
router.post('/:id/refresh', canWrite, controller.refresh);
router.post('/:id/test', canWrite, controller.test);
router.delete('/:id', canWrite, controller.remove);

module.exports = router;
