import { Router } from 'express'
import { requireAccess } from '../auth/session.js'

const router = Router()
router.use(requireAccess('isVenueManager'))
router.get('/me', (req, res) => res.json(req.user))

export default router
