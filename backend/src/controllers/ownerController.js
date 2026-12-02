const ownerService = require('../services/ownerService');

async function getDashboard(req, res, next) {
  try {
    const data = await ownerService.getOwnerDashboard(req.user.id, req.query);
    res.status(200).json({
      success: true,
      data,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getDashboard,
};
