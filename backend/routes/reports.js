const express = require('express');
const multer = require('multer');
const path = require('path');
const router = express.Router();
const {
  createReport,
  getReports,
  getMyReports,
  getReportById,
  updateReportStatus,
  deleteReport,
  getReportPDF,
} = require('../controllers/reportController');
const { protect, authorize } = require('../middleware/auth');
const { validateReport, validateStatus } = require('../middleware/validation');

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '../uploads'));
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    if (extname && mimetype) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  },
});

router.post('/', protect, upload.array('images', 5), validateReport, createReport);
router.get('/', protect, getReports);
router.get('/my-reports', protect, getMyReports);
router.get('/:id/pdf', protect, getReportPDF);
router.get('/:id', protect, getReportById);
router.put('/:id/status', protect, authorize('admin', 'mediator'), validateStatus, updateReportStatus);
router.delete('/:id', protect, deleteReport);

module.exports = router;
