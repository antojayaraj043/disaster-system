const EmergencyReport = require('../models/EmergencyReport');
const AIResult = require('../models/AIResult');
const Assignment = require('../models/Assignment');
const BlockchainRecord = require('../models/BlockchainRecord');
const Notification = require('../models/Notification');
const User = require('../models/User');
const { analyzeDisasterImage } = require('../utils/geminiAI');
const { addBlock } = require('../utils/blockchain');
const { generateReportPDF } = require('../utils/pdfGenerator');
const { geocodeAddress, isValidGeo } = require('../utils/geocode');
const { sendSmsSimulation } = require('../utils/smsSimulator');

const createNotification = async (userId, title, message, type = 'info', extra = {}) => {
  return Notification.create({ userId, title, message, type, ...extra });
};

const createReport = async (req, res) => {
  try {
    const { title, description, location, latitude, longitude, address } = req.body;

    if (!title || !description) {
      return res.status(400).json({ success: false, message: 'Title and description are required' });
    }

    let parsedLocation;
    if (latitude && longitude) {
      parsedLocation = {
        type: 'Point',
        coordinates: { lat: parseFloat(latitude), lng: parseFloat(longitude) },
        address: address || '',
      };
    } else if (location) {
      if (typeof location === 'string') {
        try {
          parsedLocation = JSON.parse(location);
        } catch (e) {
          parsedLocation = { address: location };
        }
      } else {
        parsedLocation = location;
      }
    } else if (address) {
      parsedLocation = { address };
    }

    // OFFLINE auto-geocode: if we have an address but no/invalid coordinates,
    // deterministically derive lat/lng so the map pin + mediator dashboard always work.
    const coords = parsedLocation?.coordinates;
    if ((!coords || !isValidGeo(coords.lat, coords.lng)) && parsedLocation?.address) {
      const geo = geocodeAddress(parsedLocation.address);
      if (geo) {
        parsedLocation = {
          type: 'Point',
          coordinates: { lat: geo.lat, lng: geo.lng },
          address: parsedLocation.address,
        };
      }
    }

    const images = req.files ? req.files.map((file) => `/uploads/${file.filename}`) : [];

    const report = await EmergencyReport.create({
      userId: req.user._id,
      title,
      description,
      images,
      location: parsedLocation,
      status: 'ai_analyzing',
    });

    let aiAnalysis;
    const aiHint = `${title} ${description}`;
    if (images.length > 0) {
      const imagePath = `uploads/${req.files[0].filename}`;
      aiAnalysis = await analyzeDisasterImage(imagePath, aiHint);
    } else {
      aiAnalysis = await analyzeDisasterImage('', aiHint);
    }

    const aiResult = await AIResult.create({
      reportId: report._id,
      ...aiAnalysis,
    });

    report.status = aiAnalysis.isDisaster ? 'verified' : 'pending';
    report.priority = aiAnalysis.severity || 'medium';
    report.updatedAt = new Date();
    await report.save();

    const blockData = JSON.stringify({
      reportId: report._id,
      title: report.title,
      status: report.status,
      aiResult: aiAnalysis,
      timestamp: new Date().toISOString(),
    });
    const blockchainRecord = await addBlock(report._id, blockData);

    const admins = await User.find({ role: { $in: ['admin', 'mediator', 'government'] } });
    for (const admin of admins) {
      const notification = await createNotification(
        admin._id,
        'New Emergency Report',
        `New ${aiAnalysis.disasterType || 'emergency'} report: ${title}`,
        'warning',
        { relatedReport: report._id, channel: 'inapp' }
      );

      const io = req.app.get('io');
      if (io) {
        io.emit('notification', notification);
      }
    }

    // Confirm to the reporter immediately (in-app + simulated SMS to their mobile).
    try {
      const reporter = await User.findById(req.user._id);
      const confirmMsg = `DisasterNet: Hi ${reporter?.name || 'citizen'}, your report "${title}" was received. AI detected: ${aiAnalysis.disasterType} (${aiAnalysis.severity}, ${aiAnalysis.confidence}%). Track it under My Reports.`;
      const sms = sendSmsSimulation({ to: reporter?.phone, message: confirmMsg });
      await createNotification(
        req.user._id,
        'Report Received — AI Analysis Complete',
        `${confirmMsg} Blockchain hash ${(blockchainRecord?.hash || '').slice(0, 12)}…`,
        aiAnalysis.isDisaster ? 'success' : 'info',
        { relatedReport: report._id, channel: 'both', phone: reporter?.phone || '', smsSid: sms.sid }
      );
    } catch (e) {
      console.warn('Reporter confirmation SMS sim failed:', e.message);
    }

    const io = req.app.get('io');
    if (io) {
      io.emit('new-report', { report, aiResult, blockchainRecord });
    }

    res.status(201).json({
      success: true,
      message: 'Report created and analyzed successfully',
      report,
      aiResult,
      blockchainRecord,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getReports = async (req, res) => {
  try {
    const { status, priority } = req.query;
    const filter = {};

    if (status) filter.status = status;
    if (priority) filter.priority = priority;

    if (req.user.role === 'citizen') {
      filter.userId = req.user._id;
    }

    const reports = await EmergencyReport.find(filter)
      .populate('userId', 'name email phone')
      .sort({ createdAt: -1 });

    res.json({ success: true, count: reports.length, reports });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getMyReports = async (req, res) => {
  try {
    const reports = await EmergencyReport.find({ userId: req.user._id })
      .sort({ createdAt: -1 });

    res.json({ success: true, count: reports.length, reports });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getReportById = async (req, res) => {
  try {
    const report = await EmergencyReport.findById(req.params.id)
      .populate('userId', 'name email phone');

    if (!report) {
      return res.status(404).json({ success: false, message: 'Report not found' });
    }

    if (req.user.role === 'citizen' && report.userId._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to view this report' });
    }

    const aiResult = await AIResult.findOne({ reportId: report._id });
    const assignment = await Assignment.findOne({ reportId: report._id })
      .populate('teamId');
    const blockchainRecord = await BlockchainRecord.findOne({ reportId: report._id });

    res.json({
      success: true,
      report,
      aiResult,
      assignment,
      blockchainRecord,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const updateReportStatus = async (req, res) => {
  try {
    const { status } = req.body;

    const report = await EmergencyReport.findById(req.params.id);
    if (!report) {
      return res.status(404).json({ success: false, message: 'Report not found' });
    }

    report.status = status;
    report.updatedAt = new Date();
    await report.save();

    const notification = await createNotification(
      report.userId,
      'Report Status Updated',
      `Your report "${report.title}" status changed to ${status}`,
      'info'
    );

    const io = req.app.get('io');
    if (io) {
      io.emit('report-updated', report);
      io.emit('notification', notification);
    }

    res.json({ success: true, message: 'Report status updated', report });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const deleteReport = async (req, res) => {
  try {
    const report = await EmergencyReport.findById(req.params.id);
    if (!report) {
      return res.status(404).json({ success: false, message: 'Report not found' });
    }

    if (req.user.role !== 'admin' && report.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this report' });
    }

    await AIResult.deleteMany({ reportId: report._id });
    await Assignment.deleteMany({ reportId: report._id });
    await BlockchainRecord.deleteMany({ reportId: report._id });
    await report.deleteOne();

    res.json({ success: true, message: 'Report deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getReportPDF = async (req, res) => {
  try {
    const report = await EmergencyReport.findById(req.params.id)
      .populate('userId', 'name email phone');

    if (!report) {
      return res.status(404).json({ success: false, message: 'Report not found' });
    }

    const aiResult = await AIResult.findOne({ reportId: report._id });
    const assignment = await Assignment.findOne({ reportId: report._id })
      .populate('teamId');
    const blockchainRecord = await BlockchainRecord.findOne({ reportId: report._id });

    const pdfBuffer = await generateReportPDF({
      ...report.toObject(),
      aiResult,
      assignment,
      blockchainRecord,
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=report-${report._id}.pdf`);
    res.send(pdfBuffer);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  createReport,
  getReports,
  getMyReports,
  getReportById,
  updateReportStatus,
  deleteReport,
  getReportPDF,
};
