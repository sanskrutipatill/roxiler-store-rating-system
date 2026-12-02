const adminService = require('../services/adminService');
const AppError = require('../utils/AppError');

function parsePositiveId(value, label) {
  const id = Number.parseInt(value, 10);
  if (!Number.isInteger(id) || id <= 0 || String(id) !== String(value)) {
    throw new AppError(`Invalid ${label} ID`, 400, 'INVALID_ID');
  }
  return id;
}

async function getStats(_req, res, next) {
  try {
    const stats = await adminService.getDashboardStats();
    res.status(200).json({
      success: true,
      data: stats,
    });
  } catch (err) {
    next(err);
  }
}

async function listUsers(req, res, next) {
  try {
    const data = await adminService.listUsers(req.query);
    res.status(200).json({
      success: true,
      data,
    });
  } catch (err) {
    next(err);
  }
}

async function getUserDetails(req, res, next) {
  try {
    const userId = parsePositiveId(req.params.id, 'user');
    const user = await adminService.getUserDetails(userId);
    res.status(200).json({
      success: true,
      data: { user },
    });
  } catch (err) {
    next(err);
  }
}

async function createUser(req, res, next) {
  try {
    const user = await adminService.createUser(req.body);
    res.status(201).json({
      success: true,
      message: 'User created successfully',
      data: { user },
    });
  } catch (err) {
    next(err);
  }
}

async function deleteUser(req, res, next) {
  try {
    const userId = parsePositiveId(req.params.id, 'user');
    await adminService.deleteUser(userId, req.user.id);
    res.status(200).json({
      success: true,
      message: 'User deleted successfully',
    });
  } catch (err) {
    next(err);
  }
}

async function listStores(req, res, next) {
  try {
    const data = await adminService.listStores(req.query);
    res.status(200).json({
      success: true,
      data,
    });
  } catch (err) {
    next(err);
  }
}

async function getStoreDetails(req, res, next) {
  try {
    const storeId = parsePositiveId(req.params.id, 'store');
    const store = await adminService.getStoreDetails(storeId);
    res.status(200).json({
      success: true,
      data: { store },
    });
  } catch (err) {
    next(err);
  }
}

async function listStoreOwners(_req, res, next) {
  try {
    const owners = await adminService.listStoreOwners();
    res.status(200).json({
      success: true,
      data: { owners },
    });
  } catch (err) {
    next(err);
  }
}

async function createStore(req, res, next) {
  try {
    const store = await adminService.createStore(req.body);
    res.status(201).json({
      success: true,
      message: 'Store created successfully',
      data: { store },
    });
  } catch (err) {
    next(err);
  }
}

async function deleteStore(req, res, next) {
  try {
    const storeId = parsePositiveId(req.params.id, 'store');
    await adminService.deleteStore(storeId);
    res.status(200).json({
      success: true,
      message: 'Store deleted successfully',
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getStats,
  listUsers,
  getUserDetails,
  createUser,
  deleteUser,
  listStores,
  getStoreDetails,
  listStoreOwners,
  createStore,
  deleteStore,
};
