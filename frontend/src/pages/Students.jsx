import React, { useEffect, useState, useMemo } from 'react';
import axios from 'axios';
import { Plus, Edit2, Trash2, Search, Filter, RefreshCw, X, GraduationCap, Laptop, Wifi, Users } from 'lucide-react';
import AppLayout from '../components/layout/AppLayout';
import PageHeader from '../components/ui/PageHeader';
import GlassCard from '../components/ui/GlassCard';
import StatCard from '../components/ui/StatCard';
import Badge from '../components/ui/Badge';
import { TableSkeleton } from '../components/ui/Skeleton';
import { useToast } from '../context/ToastContext';
import { useTheme } from '../theme/ThemeContext';
import API_URL from '../config/api';

const DOMAINS = ['Full Stack', 'Data Science', 'UI/UX Design', 'Cybersecurity', 'Cloud Computing'];
const MODES = ['online', 'offline', 'hybrid'];
const SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8];

function Students() {
  const { theme } = useTheme();
  const toast = useToast();
  const token = localStorage.getItem('token');
  const headers = { Authorization: token };

  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Filters
  const [search, setSearch] = useState('');
  const [selSemester, setSelSemester] = useState('all');
  const [selDomain, setSelDomain] = useState('all');
  const [selMode, setSelMode] = useState('all');
  const [selCity, setSelCity] = useState('');

  // CRUD Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    semester: '1',
    city: '',
    domain: 'Full Stack',
    mode: 'online',
    fees: '',
  });
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState('');

  const fetchStudents = async () => {
    try {
      const res = await axios.get(`${API_URL}/api/students`, { headers });
      setStudents(res.data || []);
    } catch (err) {
      toast.error('Failed to load students');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudents();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Filter computation
  const filteredStudents = useMemo(() => {
    return students.filter(s => {
      const matchSearch = !search || 
        s.name.toLowerCase().includes(search.toLowerCase()) || 
        s.email.toLowerCase().includes(search.toLowerCase()) || 
        s.phone.includes(search);
      const matchSem = selSemester === 'all' || s.semester === parseInt(selSemester);
      const matchDom = selDomain === 'all' || s.domain === selDomain;
      const matchMode = selMode === 'all' || s.mode.toLowerCase() === selMode.toLowerCase();
      const matchCity = !selCity || s.city.toLowerCase().includes(selCity.toLowerCase());
      
      return matchSearch && matchSem && matchDom && matchMode && matchCity;
    });
  }, [students, search, selSemester, selDomain, selMode, selCity]);

  // Statistics computation
  const stats = useMemo(() => {
    const total = filteredStudents.length;
    const online = filteredStudents.filter(s => s.mode.toLowerCase() === 'online').length;
    const offline = filteredStudents.filter(s => s.mode.toLowerCase() === 'offline').length;
    const hybrid = filteredStudents.filter(s => s.mode.toLowerCase() === 'hybrid').length;
    return { total, online, offline, hybrid };
  }, [filteredStudents]);

  // Open Add Student Modal
  const handleAddOpen = () => {
    setEditId(null);
    setForm({
      name: '',
      email: '',
      phone: '',
      semester: '1',
      city: '',
      domain: 'Full Stack',
      mode: 'online',
      fees: '',
    });
    setFormError('');
    setModalOpen(true);
  };

  // Open Edit Student Modal
  const handleEditOpen = (student) => {
    setEditId(student.id);
    setForm({
      name: student.name,
      email: student.email,
      phone: student.phone,
      semester: String(student.semester),
      city: student.city,
      domain: student.domain,
      mode: student.mode,
      fees: String(student.fees),
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleInputChange = (e) => {
    setForm(f => ({ ...f, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!form.name || !form.email || !form.phone || !form.city || !form.fees) {
      setFormError('Please fill in all fields');
      return;
    }
    setFormLoading(true);
    try {
      const payload = {
        ...form,
        semester: parseInt(form.semester),
        fees: parseFloat(form.fees),
      };
      
      if (editId) {
        await axios.put(`${API_URL}/api/students/${editId}`, payload, { headers });
        toast.success('Student details updated successfully!');
      } else {
        await axios.post(`${API_URL}/api/students`, payload, { headers });
        toast.success('Student enrolled successfully!');
      }
      setModalOpen(false);
      fetchStudents();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Server operation failed');
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to remove this student?')) return;
    try {
      await axios.delete(`${API_URL}/api/students/${id}`, { headers });
      toast.success('Student removed successfully');
      fetchStudents();
    } catch (err) {
      toast.error('Failed to remove student');
    }
  };

  const clearFilters = () => {
    setSearch('');
    setSelSemester('all');
    setSelDomain('all');
    setSelMode('all');
    setSelCity('');
  };

  return (
    <AppLayout>
      <PageHeader
        title="Student Management"
        subtitle="Manage student enrollments, domains, and fee collections"
        actions={
          <button
            onClick={handleAddOpen}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '10px 20px',
              background: theme.colors.blue,
              color: '#fff',
              border: 'none',
              borderRadius: 10,
              cursor: 'pointer',
              fontWeight: 600,
              fontSize: 14,
              boxShadow: `0 4px 12px ${theme.colors.blue}30`,
            }}
          >
            <Plus size={16} /> Enroll Student
          </button>
        }
      />

      {/* Analytics Counter Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 20, marginBottom: 28 }}>
        <StatCard title="Total Enrolled" value={stats.total} icon={Users} color={theme.colors.blue} />
        <StatCard title="Online Mode" value={stats.online} icon={Laptop} color={theme.colors.success} />
        <StatCard title="Offline Mode" value={stats.offline} icon={GraduationCap} color={theme.colors.accent} />
        <StatCard title="Hybrid Mode" value={stats.hybrid} icon={Wifi} color={theme.colors.warning} />
      </div>

      {/* Filter Toolbar */}
      <GlassCard style={{ padding: '20px 24px', marginBottom: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
          <Filter size={16} color={theme.colors.textMuted} />
          <span style={{ fontSize: 13, fontWeight: 700, color: theme.colors.textMuted, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Filter Student Records
          </span>
          <button
            onClick={clearFilters}
            style={{
              marginLeft: 'auto',
              background: 'none',
              border: 'none',
              color: theme.colors.accent,
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 4
            }}
          >
            <RefreshCw size={12} /> Clear Filters
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16 }}>
          {/* Search box */}
          <div style={{ position: 'relative' }}>
            <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: theme.colors.textMuted }} />
            <input
              type="text"
              placeholder="Search by name/email..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={filterInputStyle(theme, true)}
            />
          </div>

          {/* City filter */}
          <div>
            <input
              type="text"
              placeholder="Filter by city..."
              value={selCity}
              onChange={e => setSelCity(e.target.value)}
              style={filterInputStyle(theme, false)}
            />
          </div>

          {/* Semester dropdown */}
          <select value={selSemester} onChange={e => setSelSemester(e.target.value)} style={filterSelectStyle(theme)}>
            <option value="all">All Semesters</option>
            {SEMESTERS.map(s => <option key={s} value={s}>Semester {s}</option>)}
          </select>

          {/* Domain dropdown */}
          <select value={selDomain} onChange={e => setSelDomain(e.target.value)} style={filterSelectStyle(theme)}>
            <option value="all">All Domains</option>
            {DOMAINS.map(d => <option key={d} value={d}>{d}</option>)}
          </select>

          {/* Mode dropdown */}
          <select value={selMode} onChange={e => setSelMode(e.target.value)} style={filterSelectStyle(theme)}>
            <option value="all">All Modes</option>
            {MODES.map(m => <option key={m} value={m}>{m.toUpperCase()}</option>)}
          </select>
        </div>
      </GlassCard>

      {/* Student List Grid */}
      {loading ? (
        <TableSkeleton rows={5} cols={5} />
      ) : filteredStudents.length === 0 ? (
        <GlassCard style={{ padding: 60, textAlign: 'center' }}>
          <GraduationCap size={48} color={theme.colors.textMuted} style={{ marginBottom: 12 }} />
          <div style={{ color: theme.colors.textSecondary, fontSize: 15 }}>No students match the selected filter criteria.</div>
        </GlassCard>
      ) : (
        <GlassCard style={{ overflowX: 'auto', padding: 0 }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid ' + theme.colors.border, background: `${theme.colors.blue}05` }}>
                {['Student Info', 'Phone / City', 'Semester', 'Domain', 'Mode', 'Fees', 'Actions'].map(h => (
                  <th key={h} style={thStyle(theme, h === 'Actions')}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredStudents.map(student => (
                <tr key={student.id} style={{ borderBottom: '1px solid ' + theme.colors.border }}>
                  <td style={tdStyle(theme)}>
                    <div>
                      <div style={{ fontWeight: 600, color: theme.colors.text }}>{student.name}</div>
                      <div style={{ fontSize: 12, color: theme.colors.textMuted }}>{student.email}</div>
                    </div>
                  </td>
                  <td style={tdStyle(theme)}>
                    <div>
                      <div>{student.phone}</div>
                      <div style={{ fontSize: 12, color: theme.colors.textMuted }}>{student.city}</div>
                    </div>
                  </td>
                  <td style={tdStyle(theme)}><Badge variant="default">Sem {student.semester}</Badge></td>
                  <td style={{ ...tdStyle(theme), fontWeight: 500, color: theme.colors.text }}>{student.domain}</td>
                  <td style={tdStyle(theme)}>
                    <Badge variant={student.mode === 'online' ? 'success' : student.mode === 'offline' ? 'accent' : 'warning'}>
                      {student.mode.toUpperCase()}
                    </Badge>
                  </td>
                  <td style={{ ...tdStyle(theme), fontWeight: 600, color: theme.colors.text }}>
                    ₹{Number(student.fees).toLocaleString()}
                  </td>
                  <td style={{ ...tdStyle(theme), textAlign: 'right' }}>
                    <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                      <button
                        title="Edit Student"
                        onClick={() => handleEditOpen(student)}
                        style={actionBtnStyle(theme.colors.blue)}
                      >
                        <Edit2 size={14} />
                      </button>
                      <button
                        title="Delete Student"
                        onClick={() => handleDelete(student.id)}
                        style={actionBtnStyle(theme.colors.danger)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </GlassCard>
      )}

      {/* Add / Edit Student Modal */}
      {modalOpen && (
        <div style={modalOverlayStyle}>
          <GlassCard style={{ padding: 32, width: 500, maxWidth: '90vw', position: 'relative' }}>
            <button
              onClick={() => setModalOpen(false)}
              style={closeBtnStyle(theme)}
            >
              <X size={18} />
            </button>
            <h3 style={{ margin: '0 0 4px', color: theme.colors.text, fontSize: 20, fontWeight: 800 }}>
              {editId ? 'Edit Student Enrollment' : 'Enroll New Student'}
            </h3>
            <p style={{ color: theme.colors.textSecondary, fontSize: 13, marginBottom: 20 }}>
              {editId ? 'Modify existing student information' : 'Fill in the details below to enroll a new student'}
            </p>

            {formError && (
              <div style={{ padding: '10px 14px', marginBottom: 16, borderRadius: 8, background: '#ef444422', color: '#ef4444', fontSize: 13 }}>
                ⚠️ {formError}
              </div>
            )}

            <form onSubmit={handleSubmit} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <div style={{ gridColumn: 'span 2' }}>
                <label style={labelStyle(theme)}>Full Name *</label>
                <input type="text" name="name" value={form.name} onChange={handleInputChange} style={inputStyle(theme)} placeholder="Enter full name" required />
              </div>
              <div>
                <label style={labelStyle(theme)}>Email Address *</label>
                <input type="email" name="email" value={form.email} onChange={handleInputChange} style={inputStyle(theme)} placeholder="name@email.com" required />
              </div>
              <div>
                <label style={labelStyle(theme)}>Phone Number *</label>
                <input type="text" name="phone" value={form.phone} onChange={handleInputChange} style={inputStyle(theme)} placeholder="10-digit mobile" required />
              </div>
              <div>
                <label style={labelStyle(theme)}>Semester *</label>
                <select name="semester" value={form.semester} onChange={handleInputChange} style={inputStyle(theme)}>
                  {SEMESTERS.map(s => <option key={s} value={s}>Semester {s}</option>)}
                </select>
              </div>
              <div>
                <label style={labelStyle(theme)}>City *</label>
                <input type="text" name="city" value={form.city} onChange={handleInputChange} style={inputStyle(theme)} placeholder="e.g. Noida" required />
              </div>
              <div>
                <label style={labelStyle(theme)}>Domain *</label>
                <select name="domain" value={form.domain} onChange={handleInputChange} style={inputStyle(theme)}>
                  {DOMAINS.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
              <div>
                <label style={labelStyle(theme)}>Mode *</label>
                <select name="mode" value={form.mode} onChange={handleInputChange} style={inputStyle(theme)}>
                  {MODES.map(m => <option key={m} value={m}>{m.toUpperCase()}</option>)}
                </select>
              </div>
              <div style={{ gridColumn: 'span 2' }}>
                <label style={labelStyle(theme)}>Fees Paid (₹) *</label>
                <input type="number" name="fees" value={form.fees} onChange={handleInputChange} style={inputStyle(theme)} placeholder="e.g. 50000" required />
              </div>

              <div style={{ gridColumn: 'span 2', display: 'flex', gap: 12, marginTop: 12 }}>
                <button
                  type="submit"
                  disabled={formLoading}
                  style={{
                    flex: 1,
                    padding: '12px 0',
                    background: theme.colors.blue,
                    color: '#fff',
                    border: 'none',
                    borderRadius: 10,
                    cursor: 'pointer',
                    fontWeight: 700,
                    fontSize: 14,
                  }}
                >
                  {formLoading ? 'Saving...' : editId ? 'Save Changes' : 'Enroll Student'}
                </button>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  style={{
                    flex: 1,
                    padding: '12px 0',
                    background: theme.colors.glass,
                    color: theme.colors.text,
                    border: '1px solid ' + theme.colors.border,
                    borderRadius: 10,
                    cursor: 'pointer',
                    fontWeight: 600,
                    fontSize: 14,
                  }}
                >
                  Cancel
                </button>
              </div>
            </form>
          </GlassCard>
        </div>
      )}
    </AppLayout>
  );
}

// Inline Styles Helper
const thStyle = (theme, alignRight = false) => ({
  padding: '14px 20px',
  textAlign: alignRight ? 'right' : 'left',
  fontSize: 12,
  fontWeight: 700,
  textTransform: 'uppercase',
  letterSpacing: '0.06em',
  color: theme.colors.textMuted,
  borderBottom: `1px solid ${theme.colors.border}`,
});

const tdStyle = (theme) => ({
  padding: '14px 20px',
  fontSize: 13,
  color: theme.colors.textSecondary,
  verticalAlign: 'middle',
});

const actionBtnStyle = (color) => ({
  background: color + '15',
  border: 'none',
  borderRadius: 6,
  padding: '6px 8px',
  cursor: 'pointer',
  color: color,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
});

const filterInputStyle = (theme, hasIcon) => ({
  width: '100%',
  padding: hasIcon ? '10px 12px 10px 36px' : '10px 12px',
  background: theme.colors.glass,
  border: `1px solid ${theme.colors.border}`,
  borderRadius: 8,
  color: theme.colors.text,
  fontSize: 14,
  fontFamily: 'inherit',
  outline: 'none',
  boxSizing: 'border-box'
});

const filterSelectStyle = (theme) => ({
  width: '100%',
  padding: '10px 12px',
  background: theme.colors.glass,
  border: `1px solid ${theme.colors.border}`,
  borderRadius: 8,
  color: theme.colors.text,
  fontSize: 14,
  fontFamily: 'inherit',
  outline: 'none',
  cursor: 'pointer',
});

const modalOverlayStyle = {
  position: 'fixed',
  inset: 0,
  background: 'rgba(0,0,0,0.6)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  zIndex: 1000,
  backdropFilter: 'blur(4px)',
};

const closeBtnStyle = (theme) => ({
  position: 'absolute',
  top: 16,
  right: 16,
  background: 'none',
  border: 'none',
  color: theme.colors.textMuted,
  cursor: 'pointer',
  padding: 4,
});

const labelStyle = (theme) => ({
  display: 'block',
  fontSize: 12,
  fontWeight: 600,
  color: theme.colors.textSecondary,
  marginBottom: 6,
  textTransform: 'uppercase',
  letterSpacing: '0.04em',
});

const inputStyle = (theme) => ({
  width: '100%',
  padding: '10px 12px',
  background: theme.colors.glass,
  border: '1px solid ' + theme.colors.border,
  borderRadius: 8,
  color: theme.colors.text,
  fontSize: 14,
  boxSizing: 'border-box',
  outline: 'none',
});

export default Students;
