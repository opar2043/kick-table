const mongoose = require('mongoose');

const goalSchema = new mongoose.Schema({
  scorer: {
    type: String,
    required: true,
    trim: true
  },
  assister: {
    type: String,
    default: '',
    trim: true
  },
  minute: {
    type: Number,
    default: null
  },
  team: {
    type: String,
    enum: ['home', 'away'],
    default: 'home'
  }
}, { _id: true });

const fixtureSchema = new mongoose.Schema({
  group: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Group',
    required: true,
    index: true
  },
  homeTeam: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Team',
    required: true
  },
  awayTeam: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Team',
    required: true
  },
  name: {
    type: String,
    trim: true,
    default: ''
  },
  round: {
    type: Number,
    required: true,
    default: 1
  },
  homeScore: {
    type: Number,
    default: null
  },
  awayScore: {
    type: Number,
    default: null
  },
  referee: {
    type: String,
    trim: true,
    default: ''
  },
  goals: [goalSchema]
}, { timestamps: true });

module.exports = mongoose.model('Fixture', fixtureSchema);
