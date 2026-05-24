const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, required: true },
  pdfFile: { type: String, default: '' },        // stored filename
  pdfOriginalName: { type: String, default: '' }, // original upload name
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  studentName: { type: String, required: true },
  status: { type: String, enum: ['pending', 'accepted', 'rejected'], default: 'pending' },
  adminReason: { type: String, default: '' },
  additionalImplementation: { type: String, default: '' },
  reviewedAt: { type: Date }
}, { timestamps: true });

module.exports = mongoose.model('Project', projectSchema);