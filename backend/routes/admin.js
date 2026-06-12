const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const auth = require('../middleware/auth');
const authorize = require('../middleware/authorize');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// GET all users
router.get('/users', auth, authorize('admin'), async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      select: { id: true, name: true, email: true, role: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
    });
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// PUT update user role
router.put('/users/:id/role', auth, authorize('admin'), async (req, res) => {
  const { role } = req.body;
  try {
    const user = await prisma.user.update({
      where: { id: parseInt(req.params.id) },
      data: { role },
    });
    res.json({ message: 'Role updated!', user });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// DELETE user
router.delete('/users/:id', auth, authorize('admin'), async (req, res) => {
  try {
    await prisma.user.delete({ where: { id: parseInt(req.params.id) } });
    res.json({ message: 'User deleted!' });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// GET dashboard stats
router.get('/stats', auth, async (req, res) => {
  try {
    const [totalEmployees, totalDepartments, pendingLeaves, approvedLeaves] = await Promise.all([
      prisma.employeeProfile.count(),
      prisma.department.count(),
      prisma.leaveRequest.count({ where: { status: 'pending' } }),
      prisma.leaveRequest.count({ where: { status: 'approved' } }),
    ]);
    res.json({ totalEmployees, totalDepartments, pendingLeaves, approvedLeaves });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// POST create ownership transfer request
router.post('/ownership-transfer/request', auth, authorize('admin'), async (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ message: 'Email is required' });

  try {
    // Check if there's already a pending request for this email, delete or update it
    await prisma.ownershipTransfer.deleteMany({ where: { email } });

    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    const transfer = await prisma.ownershipTransfer.create({
      data: { email, token, expiresAt }
    });

    const inviteLink = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/accept-ownership/${token}`;
    
    console.log(`\n======================================================`);
    console.log(`OWNERSHIP TRANSFER REQUEST INVITATION LINK:`);
    console.log(inviteLink);
    console.log(`======================================================\n`);

    res.json({
      success: true,
      message: 'Ownership transfer invitation created successfully!',
      inviteLink
    });
  } catch (err) {
    console.error('OWNERSHIP TRANSFER REQUEST ERROR:', err.message);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// GET verify ownership transfer token
router.get('/ownership-transfer/verify/:token', async (req, res) => {
  const { token } = req.params;
  try {
    const transfer = await prisma.ownershipTransfer.findUnique({ where: { token } });
    if (!transfer) {
      return res.status(404).json({ message: 'Invalid or expired invitation token' });
    }
    if (new Date() > new Date(transfer.expiresAt)) {
      await prisma.ownershipTransfer.delete({ where: { id: transfer.id } });
      return res.status(400).json({ message: 'Invitation has expired' });
    }
    if (transfer.status !== 'pending') {
      return res.status(400).json({ message: 'Invitation has already been used' });
    }
    res.json({ success: true, email: transfer.email });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// POST accept ownership transfer
router.post('/ownership-transfer/accept', async (req, res) => {
  const { token, name, password } = req.body;
  if (!token) return res.status(400).json({ message: 'Token is required' });

  try {
    const transfer = await prisma.ownershipTransfer.findUnique({ where: { token } });
    if (!transfer) return res.status(404).json({ message: 'Invalid token' });
    if (new Date() > new Date(transfer.expiresAt)) {
      await prisma.ownershipTransfer.delete({ where: { id: transfer.id } });
      return res.status(400).json({ message: 'Invitation has expired' });
    }
    if (transfer.status !== 'pending') {
      return res.status(400).json({ message: 'Invitation has already been used' });
    }

    const email = transfer.email;
    let user = await prisma.user.findUnique({ where: { email } });

    await prisma.$transaction(async (tx) => {
      // 1. Upgrade new owner
      if (user) {
        user = await tx.user.update({
          where: { email },
          data: { role: 'host' }
        });
      } else {
        if (!name || !password) {
          throw new Error('Registration details (name, password) are required for new accounts');
        }
        const hashedPassword = await bcrypt.hash(password, 10);
        user = await tx.user.create({
          data: {
            name,
            email,
            password: hashedPassword,
            role: 'host',
            isVerified: true
          }
        });
      }

      // 2. Downgrade previous host(s) to admin
      await tx.user.updateMany({
        where: {
          role: 'host',
          id: { not: user.id }
        },
        data: { role: 'admin' }
      });

      // 3. Mark invitation as accepted
      await tx.ownershipTransfer.update({
        where: { token },
        data: { status: 'accepted' }
      });
    });

    // 4. Generate login tokens for the new host
    const accessToken = jwt.sign(
      { id: user.id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '15m' }
    );
    const refreshToken = jwt.sign(
      { id: user.id },
      process.env.REFRESH_SECRET,
      { expiresIn: '30d' }
    );

    await prisma.refreshToken.create({
      data: { token: refreshToken, userId: user.id, expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) }
    });

    res.json({
      success: true,
      message: 'Ownership transferred successfully! Welcome, Owner.',
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });

  } catch (err) {
    console.error('OWNERSHIP TRANSFER ACCEPT ERROR:', err.message);
    res.status(500).json({ message: err.message || 'Server error', error: err.message });
  }
});

module.exports = router;
