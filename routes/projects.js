const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const Project = require('../models/Project');

// Multer storage config
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = path.join(__dirname, '../public/uploads');
    if (!fs.existsSync(uploadPath)) fs.mkdirSync(uploadPath, { recursive: true });
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, unique + path.extname(file.originalname));
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB max
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') cb(null, true);
    else cb(new Error('Only PDF files are allowed'));
  }
});

// Middleware
function auth(req, res, next) {
  if (!req.session.userId) return res.status(401).json({ error: 'Not logged in' });
  next();
}
function adminOnly(req, res, next) {
  if (req.session.role !== 'admin') return res.status(403).json({ error: 'Admin only' });
  next();
}

// Submit project with optional PDF
router.post('/', auth, upload.single('pdf'), async (req, res) => {
  try {
    const { title, description } = req.body;
    if (!title || !description)
      return res.status(400).json({ error: 'Title and description required' });

    const project = await Project.create({
      title,
      description,
      pdfFile: req.file ? req.file.filename : '',
      pdfOriginalName: req.file ? req.file.originalname : '',
      student: req.session.userId,
      studentName: req.session.name
    });
    res.json({ success: true, project });
  } catch (err) {
    if (err.message === 'Only PDF files are allowed')
      return res.status(400).json({ error: err.message });
    res.status(500).json({ error: 'Server error' });
  }
});

// Get all projects
router.get('/', auth, async (req, res) => {
  try {
    const projects = await Project.find().sort({ createdAt: -1 });
    res.json(projects);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Get my projects
router.get('/mine', auth, async (req, res) => {
  try {
    const projects = await Project.find({ student: req.session.userId }).sort({ createdAt: -1 });
    res.json(projects);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Search projects (admin)
router.get('/search', auth, adminOnly, async (req, res) => {
  try {
    const { q } = req.query;
    if (!q) return res.json([]);
    const regex = new RegExp(q, 'i');
    const projects = await Project.find({
      $or: [{ title: regex }, { description: regex }]
    }).sort({ createdAt: -1 });
    res.json(projects);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Review project (admin)
router.patch('/:id/review', auth, adminOnly, async (req, res) => {
  try {
    const { status, adminReason, additionalImplementation } = req.body;
    if (!['accepted', 'rejected'].includes(status))
      return res.status(400).json({ error: 'Invalid status' });

    const project = await Project.findByIdAndUpdate(
      req.params.id,
      { status, adminReason, additionalImplementation, reviewedAt: new Date() },
      { new: true }
    );
    if (!project) return res.status(404).json({ error: 'Project not found' });
    res.json({ success: true, project });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;