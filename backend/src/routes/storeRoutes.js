const express = require('express');
const storeController = require('../controllers/storeController');
const { authenticate, authorize } = require('../middleware/authMiddleware');
const { validateBody } = require('../middleware/validateMiddleware');
const { ratingSchema } = require('../validators/schemas');

const router = express.Router();

router.use(authenticate, authorize('NORMAL_USER'));

router.get('/', storeController.listStores);
router.post(
  '/:storeId/ratings',
  validateBody(ratingSchema),
  storeController.submitRating
);
router.put(
  '/:storeId/ratings',
  validateBody(ratingSchema),
  storeController.updateRating
);

module.exports = router;
