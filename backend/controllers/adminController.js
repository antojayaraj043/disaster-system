const User = require('../models/User');
const EmergencyReport = require('../models/EmergencyReport');
const RescueTeam = require('../models/RescueTeam');
const AIResult = require('../models/AIResult');

const getDashboardStats = async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const totalReports = await EmergencyReport.countDocuments();
    const totalTeams = await RescueTeam.countDocuments();
    const activeEmergencies = await EmergencyReport.countDocuments({
      status: { $in: ['pending', 'ai_analyzing', 'verified', 'assigned', 'in_progress'] },
    });
    const resolved = await EmergencyReport.countDocuments({ status: 'resolved' });
    const pending = await EmergencyReport.countDocuments({ status: 'pending' });

    res.json({
      success: true,
      totalUsers,
      totalReports,
      totalTeams,
      activeEmergencies,
      resolvedEmergencies: resolved,
      pendingReports: pending,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getUsers = async (req, res) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    res.json({ success: true, count: users.length, users });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const updateUserRole = async (req, res) => {
  try {
    const { role } = req.body;
    const validRoles = ['citizen', 'rescue', 'admin', 'government', 'mediator'];

    if (!role || !validRoles.includes(role)) {
      return res.status(400).json({ success: false, message: 'Invalid role' });
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    user.role = role;
    await user.save();

    res.json({
      success: true,
      message: 'User role updated',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const deleteUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (user._id.toString() === req.user._id.toString()) {
      return res.status(400).json({ success: false, message: 'Cannot delete your own account' });
    }

    await user.deleteOne();
    res.json({ success: true, message: 'User deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getAnalytics = async (req, res) => {
  try {
    const byDisasterType = await AIResult.aggregate([
      { $group: { _id: '$disasterType', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);

    const bySeverity = await AIResult.aggregate([
      { $group: { _id: '$severity', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);

    const byStatus = await EmergencyReport.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);

    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const monthlyTrends = await EmergencyReport.aggregate([
      { $match: { createdAt: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]);

    const disasterTypes = {};
    byDisasterType.forEach((item) => { disasterTypes[item._id || 'unknown'] = item.count; });

    const severityDistribution = {};
    bySeverity.forEach((item) => { severityDistribution[item._id || 'unknown'] = item.count; });

    const statusDistribution = {};
    byStatus.forEach((item) => { statusDistribution[item._id || 'unknown'] = item.count; });

    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const formattedTrends = monthlyTrends.map((item) => ({
      month: `${monthNames[(item._id.month || 1) - 1]} ${item._id.year}`,
      count: item.count,
    }));

    res.json({
      success: true,
      disasterTypes,
      severityDistribution,
      statusDistribution,
      monthlyTrends: formattedTrends,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getDashboardStats,
  getUsers,
  updateUserRole,
  deleteUser,
  getAnalytics,
};
