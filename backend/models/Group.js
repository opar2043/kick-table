const mongoose = require('mongoose');

const groupSchema = new mongoose.Schema({
  pool: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Pool',
    required: true,
    index: true
  },
  name: {
    type: String,
    required: true,
    trim: true
  }
}, { timestamps: true });

module.exports = mongoose.model('Group', groupSchema);
