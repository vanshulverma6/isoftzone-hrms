import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useDispatch } from 'react-redux';
import { ShieldCheck, User, Lock, AlertCircle } from 'lucide-react';
import AuthLayout from '../components/layout/AuthLayout';
import FloatingInput from '../components/ui/FloatingInput';
import Button from '../components/ui/Button';
import { useToast } from '../context/ToastContext';
import { setUser } from '../redux/slices/authSlice';
import API_URL from '../config/api';

function AcceptOwnership() {
  const { token } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const toast = useToast();

  const [verifying, setVerifying] = useState(true);
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [userExists, setUserExists] = useState(false);
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const verifyToken = async () => {
      try {
        const res = await axios.get(`${API_URL}/api/admin/ownership-transfer/verify/${token}`);
        setEmail(res.data.email);
        
        // Check if user account already exists in DB
        try {
          const userRes = await axios.post(`${API_URL}/api/auth/signup`, { email: res.data.email }, { validateStatus: status => status === 400 });
          // If message is "Email already registered", it exists!
          if (userRes.data?.message?.includes('registered')) {
            setUserExists(true);
          }
        } catch (e) {
          // If signup endpoint returns something else, ignore
        }
      } catch (err) {
        setError(err.response?.data?.message || 'Invalid or expired invitation token');
      } finally {
        setVerifying(false);
      }
    };
    verifyToken();
  }, [token]);

  const handleAccept = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = { token };
      if (!userExists) {
        if (!name || !password) {
          toast.warning('Please enter name and password to register your new account.');
          setLoading(false);
          return;
        }
        payload.name = name;
        payload.password = password;
      }

      const res = await axios.post(`${API_URL}/api/admin/ownership-transfer/accept`, payload);
      
      // Save new owner login credentials
      localStorage.setItem('token', res.data.accessToken);
      localStorage.setItem('refreshToken', res.data.refreshToken);
      dispatch(setUser(res.data.user));

      toast.success('Ownership transferred successfully! Welcome to your dashboard.');
      setTimeout(() => navigate('/dashboard'), 1000);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to accept ownership transfer.');
    } finally {
      setLoading(false);
    }
  };

  if (verifying) {
    return (
      <AuthLayout title="Verifying Invitation..." subtitle="Please wait while we check your token">
        <div style={{ display: 'flex', justifyContent: 'center', padding: '40px 0' }}>
          <div style={{
            width: 40,
            height: 40,
            borderRadius: '50%',
            border: '3px solid rgba(108, 99, 255, 0.1)',
            borderTopColor: '#6c63ff',
            animation: 'spin 1s linear infinite'
          }} />
          <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        </div>
      </AuthLayout>
    );
  }

  if (error) {
    return (
      <AuthLayout title="Invitation Error" subtitle="Unable to process invitation">
        <div style={{ textAlign: 'center', padding: '20px 0' }}>
          <AlertCircle size={48} color="#ef4444" style={{ marginBottom: 16 }} />
          <p style={{ color: '#ef4444', fontWeight: 600, fontSize: 15 }}>{error}</p>
          <Button onClick={() => navigate('/')} variant="secondary" style={{ marginTop: 20 }}>
            Back to Login
          </Button>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Accept Ownership" subtitle={`You have been invited to become the sole owner/host of i-SOFTZONE HRMS`}>
      <div style={{
        background: 'rgba(34, 197, 94, 0.08)',
        border: '1.5px solid rgba(34, 197, 94, 0.2)',
        borderRadius: 12,
        padding: '12px 16px',
        marginBottom: 24,
        fontSize: 14,
        color: '#22c55e',
        fontWeight: 500,
        textAlign: 'center'
      }}>
        Invited Email: <strong>{email}</strong>
      </div>

      <form onSubmit={handleAccept}>
        {!userExists ? (
          <>
            <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.6)', marginBottom: 20 }}>
              An account does not exist for this email. Please enter your name and choose a secure password to register your host account:
            </p>
            <FloatingInput
              label="Full Name"
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              icon={User}
              required
            />
            <FloatingInput
              label="Create Password"
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              icon={Lock}
              required
            />
          </>
        ) : (
          <p style={{ fontSize: 14, color: 'rgba(255,255,255,0.7)', marginBottom: 24, textAlign: 'center', lineHeight: 1.6 }}>
            Your account is already registered. Clicking accept will demote the previous owner and elevate your account to the host administrator.
          </p>
        )}

        <Button
          type="submit"
          variant="primary"
          fullWidth
          size="lg"
          icon={ShieldCheck}
          disabled={loading}
        >
          {loading ? 'Processing Transfer...' : 'Accept Ownership & Log In'}
        </Button>
      </form>
    </AuthLayout>
  );
}

export default AcceptOwnership;
