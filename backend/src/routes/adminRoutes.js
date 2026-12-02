const express = require('express');
const adminController = require('../controllers/adminController');
const { authenticate, authorize } = require('../middleware/authMiddleware');
const { validateBody } = require('../middleware/validateMiddleware');
const { createUserSchema, createStoreSchema } = require('../validators/schemas');

const router = express.Router();

router.use(authenticate, authorize('SYSTEM_ADMIN'));

router.get('/stats', adminController.getStats);

router.get('/users', adminController.listUsers);
router.get('/users/:id', adminController.getUserDetails);
router.post('/users', validateBody(createUserSchema), adminController.createUser);
router.delete('/users/:id', adminController.deleteUser);

router.get('/store-owners', adminController.listStoreOwners);
router.get('/stores', adminController.listStores);
router.get('/stores/:id', adminController.getStoreDetails);
router.post(
  '/stores',
  validateBody(createStoreSchema),
  adminController.createStore
);
router.delete('/stores/:id', adminController.deleteStore);

module.exports = router;
