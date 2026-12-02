const express = require('express');
const authController = require('../controllers/authController');
const { authenticate } = require('../middleware/authMiddleware');
const { validateBody } = require('../middleware/validateMiddleware');
const {
  registerSchema,
  loginSchema,
  changePasswordSchema,
} = require('../validators/schemas');

const router = express.Router();

router.post('/register', validateBody(registerSchema), authController.register);
router.post('/login', validateBody(loginSchema), authController.login);
router.get('/me', authenticate, authController.getMe);
router.patch(
  '/password',
  authenticate,
  validateBody(changePasswordSchema),
  authController.changePassword
);

module.exports = router;
