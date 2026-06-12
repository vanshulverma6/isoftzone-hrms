import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Trash2, Shield, Users, ShieldAlert, Send } from 'lucide-react';
import AppLayout from '../components/layout/AppLayout';
import PageHeader from '../components/ui/PageHeader';
import DataTable from '../components/ui/DataTable';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Avatar from '../components/ui/Avatar';
import ConfirmModal from '../components/ui/ConfirmModal';
import StatCard from '../components/ui/StatCard';
import GlassCard from '../components/ui/GlassCard';
import { TableSkeleton } from '../components/ui/Skeleton';
import { useToast } from '../context/ToastContext';
import { useTheme } from '../theme/ThemeContext';
import API_URL from '../config/api';

function AdminDashboard() {
  const navigate = useNavigate();
  const toast = useToast();
  const { theme } = useTheme();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleteId, setDeleteId] = useState(null);

  // Transfer ownership states
  const [transferEmail, setTransferEmail] = useState('');
  const [transferLink, setTransferLink] = useState('');
  const [transferLoading, setTransferLoading] = useState(false);

  const fetchUsers = useCallback(async () => {
    const token = localStorage.getItem('token');
    try {
      const res = await axios.get(`${API_URL}/api/admin/users`, {
        headers: { Authorization: token },
      });
      setUsers(res.data);
    } catch (err) {
      if (err.response?.status === 403) {
        toast.error('Access denied. Admins only.');
        navigate('/dashboard');
      } else {
        toast.error('Failed to load users');
        navigate('/');
      }
    } finally {
      setLoading(false);
    }
  }, [navigate, toast]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleDelete = async () => {
    const token = localStorage.getItem('token');
    try {
      await axios.delete(`${API_URL}/api/admin/users/${deleteId}`, {
        headers: { Authorization: token },
      });
      toast.success('User deleted successfully');
      setDeleteId(null);
      fetchUsers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete user');
    }
  };

  const handleTransferRequest = async (e) => {
    e.preventDefault();
    if (!transferEmail) return toast.warning('Please enter an email address');
    setTransferLoading(true);
    const token = localStorage.getItem('token');
    try {
      const res = await axios.post(
        `${API_URL}/api/admin/ownership-transfer/request`,
        { email: transferEmail },
        { headers: { Authorization: token } }
      );
      toast.success(res.data.message);
      setTransferLink(res.data.inviteLink);
      setTransferEmail('');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create transfer request');
    } finally {
      setTransferLoading(false);
    }
  };

  const adminCount = users.filter(u => u.role === 'admin' || u.role === 'host').length;
  const employeeCount = users.filter(u => u.role !== 'admin' && u.role !== 'host').length;
  const roles = [...new Set(users.map(u => u.role).filter(Boolean))];

  const columns = [
    {
      key: 'name',
      label: 'User',
      render: (row) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Avatar name={row.name} size={36} />
          <div>
            <div style={{ fontWeight: 600 }}>{row.name}</div>
            <div style={{ fontSize: 12, color: theme.colors.textMuted }}>#{row.id}</div>
          </div>
        </div>
      ),
    },
    { key: 'email', label: 'Email' },
    {
      key: 'role',
      label: 'Role',
      render: (row) => (
        <Badge variant={row.role === 'host' ? 'danger' : row.role === 'admin' ? 'admin' : row.role === 'hr' ? 'accent' : 'default'}>
          {row.role}
        </Badge>
      ),
    },
  ];

  if (loading) {
    return (
      <AppLayout>
        <PageHeader title="Admin Panel" subtitle="System administration" />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 20, marginBottom: 28 }}>
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} style={{ height: 120, borderRadius: 16, background: theme.colors.glass }} />
          ))}
        </div>
        <TableSkeleton rows={5} cols={3} />
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <PageHeader
        title="Admin Panel"
        subtitle="Manage system users and access control"
      />

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 20, marginBottom: 28 }}>
        <StatCard title="Total Users" value={users.length} icon={Users} color={theme.colors.blue} />
        <StatCard title="Administrators" value={adminCount} icon={Shield} color={theme.colors.accent} />
        <StatCard title="Other Roles" value={employeeCount} icon={Users} color={theme.colors.chart4} />
      </div>

      {/* Ownership Transfer Form */}
      <GlassCard style={{ padding: 24, marginBottom: 28 }}>
        <h3 style={{ margin: '0 0 6px', color: theme.colors.text, fontSize: 16, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
          <ShieldAlert size={18} color={theme.colors.accent} /> Transfer System Ownership
        </h3>
        <p style={{ margin: '0 0 20px', color: theme.colors.textSecondary, fontSize: 13, lineHeight: 1.5 }}>
          Enter any email address to initiate an ownership transfer request. The recipient will receive a link to accept. Once accepted, they will become the sole Owner/Host, and your account will be downgraded to Admin.
        </p>
        <form onSubmit={handleTransferRequest} style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
          <input
            type="email"
            placeholder="Recipient's Email Address (e.g. vanshulverma6@gmail.com)"
            value={transferEmail}
            onChange={e => setTransferEmail(e.target.value)}
            style={{
              flex: 1,
              minWidth: 260,
              padding: '12px 16px',
              background: theme.colors.glass,
              border: `1px solid ${theme.colors.border}`,
              borderRadius: 10,
              color: theme.colors.text,
              fontSize: 14,
              fontFamily: 'inherit',
              outline: 'none',
            }}
          />
          <Button
            type="submit"
            variant="primary"
            disabled={transferLoading}
            icon={Send}
            style={{ padding: '12px 24px', height: 'auto' }}
          >
            {transferLoading ? 'Generating Link...' : 'Initiate Transfer'}
          </Button>
        </form>

        {transferLink && (
          <div style={{
            marginTop: 16,
            padding: '12px 16px',
            background: 'rgba(108, 99, 255, 0.06)',
            border: `1.5px dashed ${theme.colors.accent}40`,
            borderRadius: 10,
          }}>
            <div style={{ fontSize: 12, color: theme.colors.textSecondary, marginBottom: 6, fontWeight: 600 }}>
              🔗 Copy Invite Link (for demo/testing purpose):
            </div>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <input
                type="text"
                readOnly
                value={transferLink}
                style={{
                  flex: 1,
                  background: 'transparent',
                  border: 'none',
                  color: theme.colors.accent,
                  fontSize: 13,
                  fontFamily: 'monospace',
                  outline: 'none',
                }}
              />
              <button
                onClick={() => {
                  navigator.clipboard.writeText(transferLink);
                  toast.success('Link copied to clipboard!');
                }}
                style={{
                  background: theme.colors.glass,
                  border: `1px solid ${theme.colors.border}`,
                  padding: '6px 12px',
                  borderRadius: 6,
                  color: theme.colors.text,
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Copy
              </button>
            </div>
          </div>
        )}
      </GlassCard>

      <DataTable
        columns={columns}
        data={users}
        searchKeys={['name', 'email', 'role']}
        filterKey="role"
        filterOptions={roles}
        emptyMessage="No users found"
        actions={(row) => (
          row.role !== 'admin' && row.role !== 'host' ? (
            <Button
              variant="danger"
              size="sm"
              icon={Trash2}
              onClick={() => setDeleteId(row.id)}
            >
              Delete
            </Button>
          ) : (
            <span style={{ fontSize: 12, color: theme.colors.textMuted, fontStyle: 'italic' }}>Protected</span>
          )
        )}
      />

      <ConfirmModal
        open={!!deleteId}
        title="Delete User"
        message="This will permanently remove the user account and all associated data. This action cannot be undone."
        confirmLabel="Delete User"
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />
    </AppLayout>
  );
}

export default AdminDashboard;
