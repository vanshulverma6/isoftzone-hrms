const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const auth = require('../middleware/auth');

// GET all students (with advanced filters)
router.get('/', auth, async (req, res) => {
  const { semester, city, domain, mode } = req.query;
  try {
    const where = {};
    if (semester) where.semester = parseInt(semester);
    if (city) where.city = { contains: city, mode: 'insensitive' };
    if (domain) where.domain = { contains: domain, mode: 'insensitive' };
    if (mode) where.mode = { equals: mode, mode: 'insensitive' };

    const students = await prisma.student.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });
    
    res.json(students);
  } catch (err) {
    console.error('FETCH STUDENTS ERROR:', err.message);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// GET single student
router.get('/:id', auth, async (req, res) => {
  try {
    const student = await prisma.student.findUnique({
      where: { id: parseInt(req.params.id) },
    });
    if (!student) return res.status(404).json({ message: 'Student not found' });
    res.json(student);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// POST create student
router.post('/', auth, async (req, res) => {
  const { name, email, phone, semester, city, domain, mode, fees } = req.body;
  if (!name || !email || !phone || !semester || !city || !domain || !mode || fees === undefined) {
    return res.status(400).json({ message: 'All fields are required' });
  }
  try {
    const existing = await prisma.student.findUnique({ where: { email } });
    if (existing) return res.status(400).json({ message: 'Email already registered' });

    const student = await prisma.student.create({
      data: {
        name,
        email,
        phone,
        semester: parseInt(semester),
        city,
        domain,
        mode,
        fees: parseFloat(fees),
      },
    });
    res.status(201).json({ message: 'Student enrolled successfully!', student });
  } catch (err) {
    console.error('CREATE STUDENT ERROR:', err.message);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// PUT update student
router.put('/:id', auth, async (req, res) => {
  const { name, email, phone, semester, city, domain, mode, fees } = req.body;
  try {
    const updated = await prisma.student.update({
      where: { id: parseInt(req.params.id) },
      data: {
        name,
        email,
        phone,
        semester: semester ? parseInt(semester) : undefined,
        city,
        domain,
        mode,
        fees: fees !== undefined ? parseFloat(fees) : undefined,
      },
    });
    res.json({ message: 'Student updated successfully!', student: updated });
  } catch (err) {
    console.error('UPDATE STUDENT ERROR:', err.message);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// DELETE student
router.delete('/:id', auth, async (req, res) => {
  try {
    await prisma.student.delete({
      where: { id: parseInt(req.params.id) },
    });
    res.json({ message: 'Student deleted successfully!' });
  } catch (err) {
    console.error('DELETE STUDENT ERROR:', err.message);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

module.exports = router;
