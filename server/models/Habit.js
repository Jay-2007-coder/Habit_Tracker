// server/models/Habit.js
const mongoose = require('mongoose');

const HabitSchema = new mongoose.Schema({
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  name: {
    type: String,
    required: [true, 'Habit name is required'],
    trim: true,
    maxlength: [120, 'Name too long']
  },
  category: {
    type: String,
    enum: ['Health', 'Study', 'Skills', 'Personal Growth'],
    default: 'Health'
  },
  difficulty: {
    type: String,
    enum: ['easy', 'medium', 'hard'],
    default: 'easy'
  },
  timeBlock: {
    type: String,
    enum: ['Morning', 'Afternoon', 'Evening', 'Anytime'],
    default: 'Anytime'
  },
  duration: { type: Number, default: 0, min: 0 },
  description: { type: String, default: '', maxlength: 400 },
  isPriority: { type: Boolean, default: false },

  // Store as YYYY-MM-DD strings for easy date arithmetic
  completions: [{ type: String, match: /^\d{4}-\d{2}-\d{2}$/ }],

  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Habit', HabitSchema);
