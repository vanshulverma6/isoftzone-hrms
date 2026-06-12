import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { Mail, Lock, LogIn, ArrowRight, Eye, EyeOff } from 'lucide-react';
import AuthLayout from '../components/layout/AuthLayout';
import { FloatingInput } from '../components/ui/FloatingInput';
import Button from '../components/ui/Button';
import { useToast } from '../context/ToastContext';
import { useTheme } from '../theme/ThemeContext';
import { setUser } from '../redux/slices/authSlice';
import API_URL from '../config/api';

function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const toast = useToast();
  const { theme } = useTheme();

  const handleLogin = async (e) => {
    e?.preventDefault();
    if (!email || !password) {
      toast.warning('Please enter email and password');
      return;
    }
    setLoading(true);
    try {
      const res = await axios.post(`${API_URL}/api/auth/login`, { email, password });
      
      // Save credentials in localStorage
      localStorage.setItem('token', res.data.accessToken);
      localStorage.setItem('refreshToken', res.data.refreshToken);
      
      // Update Redux state immediately
      dispatch(setUser(res.data.user));

      toast.success(res.data.message || 'Welcome back!');
      
      // Redirect based on force password change flag
      if (res.data.user?.forcePasswordChange) {
        setTimeout(() => navigate('/change-password'), 800);
      } else {
        setTimeout(() => navigate('/dashboard'), 800);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout title="Welcome back" subtitle="Sign in to your i-SOFTZONE HRMS account">
      {/* Demo Credentials Box */}
      <div style={{
        background: 'rgba(108, 99, 255, 0.08)',
        border: '1.5px dashed rgba(108, 99, 255, 0.3)',
        borderRadius: 12,
        padding: '14px 18px',
        marginBottom: 24,
        fontSize: 13,
        color: theme.colors.textSecondary,
        lineHeight: 1.5,
      }}>
        <span style={{ fontWeight: 700, color: theme.colors.accent, display: 'block', marginBottom: 4 }}>
          💡 Demo Credentials
        </span>
        <strong>Owner (Force-Change):</strong> vanshulverma6@gmail.com / Admin@1234<br />
        <strong>Manager:</strong> amit.sharma@isoftzone.com / Password@123
      </div>

      <form onSubmit={handleLogin}>
        <FloatingInput
          label="Email Address"
          type="email"
          value={email}
          onChange={e => setEmail(e.target.value)}
          icon={Mail}
          required
        />
        
        <div style={{ position: 'relative' }}>
          <FloatingInput
            label="Password"
            type={showPassword ? 'text' : 'password'}
            value={password}
            onChange={e => setPassword(e.target.value)}
            icon={Lock}
            required
            style={{ paddingRight: 48 }}
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            style={{
              position: 'absolute',
              right: 16,
              top: '50%',
              transform: 'translateY(-50%)',
              background: 'none',
              border: 'none',
              color: theme.colors.textMuted,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 4,
              zIndex: 10,
              marginTop: -10
            }}
          >
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>

        <div style={{ textAlign: 'right', marginBottom: 24, marginTop: -8 }}>
          <button
            type="button"
            onClick={() => navigate('/forgot-password')}
            style={{
              background: 'none',
              border: 'none',
              color: theme.colors.accent,
              fontSize: 13,
              fontWeight: 600,
              cursor: 'pointer',
              fontFamily: 'inherit',
            }}
          >
            Forgot password?
          </button>
        </div>

        <Button
          type="submit"
          variant="primary"
          fullWidth
          size="lg"
          icon={LogIn}
          disabled={loading}
        >
          {loading ? 'Signing in...' : 'Sign In'}
        </Button>
      </form>

      <p style={{
        textAlign: 'center',
        marginTop: 28,
        fontSize: 14,
        color: theme.colors.textSecondary,
      }}>
        Don't have an account?{' '}
        <button
          onClick={() => navigate('/signup')}
          style={{
            background: 'none',
            border: 'none',
            color: theme.colors.accent,
            fontWeight: 700,
            cursor: 'pointer',
            fontFamily: 'inherit',
            fontSize: 14,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
          }}
        >
          Create account <ArrowRight size={14} />
        </button>
      </p>
    </AuthLayout>
  );
}

export default Login;
