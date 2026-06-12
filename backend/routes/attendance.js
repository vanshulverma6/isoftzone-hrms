const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const auth = require('../middleware/auth');
const authorize = require('../middleware/authorize');

// GET attendance records for a given month and year
router.get('/', auth, async (req, res) => {
  const { year, month } = req.query;
  if (!year || !month) {
    return res.status(400).json({ message: 'Year and month are required' });
  }

  try {
    const y = parseInt(year);
    const m = parseInt(month);
    const startDate = new Date(Date.UTC(y, m - 1, 1));
    const endDate = new Date(Date.UTC(y, m, 1));

    const records = await prisma.attendance.findMany({
      where: {
        date: {
          gte: startDate,
          lt: endDate,
        },
      },
      orderBy: { date: 'asc' },
    });

    res.json(records);
  } catch (err) {
    console.error('FETCH ATTENDANCE ERROR:', err.message);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// POST upsert attendance record
router.post('/', auth, authorize('admin', 'hr', 'manager'), async (req, res) => {
  const { userId, date, status } = req.body;
  if (!userId || !date || !status) {
    return res.status(400).json({ message: 'userId, date, and status are required' });
  }

  const allowedStatuses = ['Present', 'Absent', 'Late', 'TDC', 'ASIC', 'PF'];
  if (!allowedStatuses.includes(status)) {
    return res.status(400).json({ message: `Status must be one of: ${allowedStatuses.join(', ')}` });
  }

  try {
    const dateObj = new Date(date);
    dateObj.setUTCHours(0, 0, 0, 0);

    const record = await prisma.attendance.upsert({
      where: {
        userId_date: {
          userId: parseInt(userId),
          date: dateObj,
        },
      },
      update: { status },
      create: {
        userId: parseInt(userId),
        date: dateObj,
        status,
      },
    });

    res.json({ message: 'Attendance marked successfully!', record });
  } catch (err) {
    console.error('MARK ATTENDANCE ERROR:', err.message);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

module.exports = router;
