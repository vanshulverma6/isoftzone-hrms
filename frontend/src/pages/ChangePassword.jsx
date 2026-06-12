import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Lock, Check } from 'lucide-react';
import AuthLayout from '../components/layout/AuthLayout';
import FloatingInput from '../components/ui/FloatingInput';
import Button from '../components/ui/Button';
import { useToast } from '../context/ToastContext';
import { setUser } from '../redux/slices/authSlice';
import API_URL from '../config/api';

function ChangePassword() {
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const toast = useToast();
  const { user } = useSelector(state => state.auth);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      toast.warning('Password must be at least 6 characters');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }

    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      await axios.post(
        `${API_URL}/api/auth/change-password`,
        { newPassword },
        { headers: { Authorization: token } }
      );

      toast.success('Password changed successfully!');

      // Update forcePasswordChange in Redux state
      if (user) {
        dispatch(setUser({ ...user, forcePasswordChange: false }));
      }

      setTimeout(() => navigate('/dashboard'), 800);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error changing password. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout title="Change Password" subtitle="You are required to set a new password on your first login">
      <form onSubmit={handleSubmit}>
        <FloatingInput
          label="New Password"
          type="password"
          value={newPassword}
          onChange={e => setNewPassword(e.target.value)}
          icon={Lock}
          required
        />
        <FloatingInput
          label="Confirm New Password"
          type="password"
          value={confirmPassword}
          onChange={e => setConfirmPassword(e.target.value)}
          icon={Lock}
          required
        />
        <Button
          type="submit"
          variant="primary"
          fullWidth
          size="lg"
          icon={Check}
          disabled={loading}
        >
          {loading ? 'Updating Password...' : 'Update Password'}
        </Button>
      </form>
    </AuthLayout>
  );
}

export default ChangePassword;
