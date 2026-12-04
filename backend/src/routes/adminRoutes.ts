import { Router } from 'express';
import {
  listAdminHackathons,
  createHackathon,
  updateHackathon,
  deleteHackathon,
  listAdminTeams,
  deleteAdminTeam,
  listAdminUsers,
  deleteAdminUser,
  promoteUser,
  demoteUser,
  listAuditLogs,
  syncHackathonsNow,
  getAdminSyncStatus,
} from '../controllers/adminController';
import { authenticateToken, requireAdmin } from '../middleware/auth';
import { validate } from '../middleware/validate';
import {
  adminHackathonSchema,
  adminHackathonUpdateSchema,
  idParam,
  paginationQuery,
} from '../validation/schemas';

const router = Router();

router.use(authenticateToken, requireAdmin);

router.get('/hackathons', validate({ query: paginationQuery }), listAdminHackathons);
router.post('/hackathons', validate({ body: adminHackathonSchema }), createHackathon);
router.post('/hackathons/sync', syncHackathonsNow);
router.get('/hackathons/sync-status', getAdminSyncStatus);
router.put('/hackathons/:id', validate({ params: idParam, body: adminHackathonUpdateSchema }), updateHackathon);
router.delete('/hackathons/:id', validate({ params: idParam }), deleteHackathon);

router.get('/teams', validate({ query: paginationQuery }), listAdminTeams);
router.delete('/teams/:id', validate({ params: idParam }), deleteAdminTeam);

router.get('/users', validate({ query: paginationQuery }), listAdminUsers);
router.delete('/users/:id', validate({ params: idParam }), deleteAdminUser);
router.post('/users/:id/promote', validate({ params: idParam }), promoteUser);
router.post('/users/:id/demote', validate({ params: idParam }), demoteUser);

router.get('/audit', listAuditLogs);

export default router;
