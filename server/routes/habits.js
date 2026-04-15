// server/routes/habits.js
const express = require('express');
const Habit   = require('../models/Habit');
const { protect } = require('../middleware/auth');

const router = express.Router();

// All routes require authentication
router.use(protect);

/* ───── GET /api/habits — Fetch all habits for current user ───── */
router.get('/', async (req, res) => {
  try {
    const habits = await Habit.find({ owner: req.user._id }).sort({ createdAt: 1 });
    res.json(habits);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to fetch habits' });
  }
});

/* ───── POST /api/habits — Create a new habit ───── */
router.post('/', async (req, res) => {
  try {
    const { name, category, difficulty, timeBlock, duration, description, isPriority } = req.body;
    if (!name) return res.status(400).json({ message: 'Habit name is required' });

    const habit = await Habit.create({
      owner:       req.user._id,
      name,
      category:    category    || 'Health',
      difficulty:  difficulty  || 'easy',
      timeBlock:   timeBlock   || 'Anytime',
      duration:    duration    || 0,
      description: description || '',
      isPriority:  isPriority  || false,
      completions: []
    });

    res.status(201).json(habit);
  } catch (err) {
    if (err.name === 'ValidationError') {
      const msg = Object.values(err.errors).map(e => e.message).join(', ');
      return res.status(400).json({ message: msg });
    }
    console.error(err);
    res.status(500).json({ message: 'Failed to create habit' });
  }
});

/* ───── PUT /api/habits/:id — Update a habit ───── */
router.put('/:id', async (req, res) => {
  try {
    const habit = await Habit.findOne({ _id: req.params.id, owner: req.user._id });
    if (!habit) return res.status(404).json({ message: 'Habit not found' });

    const { name, category, difficulty, timeBlock, duration, description, isPriority } = req.body;
    if (name)        habit.name        = name;
    if (category)    habit.category    = category;
    if (difficulty)  habit.difficulty  = difficulty;
    if (timeBlock)   habit.timeBlock   = timeBlock;
    if (duration !== undefined)    habit.duration    = duration;
    if (description !== undefined) habit.description = description;
    if (isPriority  !== undefined) habit.isPriority  = isPriority;

    await habit.save();
    res.json(habit);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to update habit' });
  }
});

/* ───── PUT /api/habits/:id/toggle — Toggle today's completion ───── */
router.put('/:id/toggle', async (req, res) => {
  try {
    const habit = await Habit.findOne({ _id: req.params.id, owner: req.user._id });
    if (!habit) return res.status(404).json({ message: 'Habit not found' });

    const today = new Date().toISOString().slice(0, 10);

    if (habit.completions.includes(today)) {
      habit.completions = habit.completions.filter(d => d !== today);
    } else {
      habit.completions.push(today);
    }

    await habit.save();
    res.json(habit);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to toggle habit' });
  }
});

/* ───── DELETE /api/habits/:id — Delete a habit ───── */
router.delete('/:id', async (req, res) => {
  try {
    const habit = await Habit.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
    if (!habit) return res.status(404).json({ message: 'Habit not found' });
    res.json({ message: 'Habit deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to delete habit' });
  }
});

module.exports = router;
