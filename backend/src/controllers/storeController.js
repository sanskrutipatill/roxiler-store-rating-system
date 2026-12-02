const storeService = require('../services/storeService');
const AppError = require('../utils/AppError');

function parseStoreId(value) {
  const id = Number.parseInt(value, 10);
  if (!Number.isInteger(id) || id <= 0 || String(id) !== String(value)) {
    throw new AppError('Invalid store ID', 400, 'INVALID_ID');
  }
  return id;
}

async function listStores(req, res, next) {
  try {
    const data = await storeService.listStoresForUser(req.user.id, req.query);
    res.status(200).json({
      success: true,
      data,
    });
  } catch (err) {
    next(err);
  }
}

async function submitRating(req, res, next) {
  try {
    const storeId = parseStoreId(req.params.storeId);
    const store = await storeService.submitRating(
      req.user.id,
      storeId,
      req.body.rating
    );
    res.status(201).json({
      success: true,
      message: 'Rating submitted successfully',
      data: { store },
    });
  } catch (err) {
    next(err);
  }
}

async function updateRating(req, res, next) {
  try {
    const storeId = parseStoreId(req.params.storeId);
    const store = await storeService.updateRating(
      req.user.id,
      storeId,
      req.body.rating
    );
    res.status(200).json({
      success: true,
      message: 'Rating updated successfully',
      data: { store },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listStores,
  submitRating,
  updateRating,
};
