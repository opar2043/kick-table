const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    default: ''
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  role: {
    type: String,
    enum: ['admin', 'organizer', 'user'],
    default: 'organizer'
  },
  passwordHash: {
    type: String,
    default: ''
  },
  salt: {
    type: String,
    default: ''
  },
  tokenHash: {
    type: String,
    default: null
  }
}, { timestamps: true });

userSchema.methods.toJSON = function() {
  const obj = this.toObject();
  delete obj.passwordHash;
  delete obj.salt;
  delete obj.tokenHash;
  return obj;
};

module.exports = mongoose.model('User', userSchema);
