import { Router } from 'express'
import { requireAccess } from '../auth/session.js'

const router = Router()
router.use(requireAccess('isAdmin'))
router.get('/me', (req, res) => res.json(req.user))

export default router
