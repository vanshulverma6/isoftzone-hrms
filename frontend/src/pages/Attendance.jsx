import React, { useEffect, useState, useMemo } from 'react';
import axios from 'axios';
import { Calendar, CheckCircle2, XCircle, Clock, Award, ShieldAlert, FileMinus, Info } from 'lucide-react';
import AppLayout from '../components/layout/AppLayout';
import PageHeader from '../components/ui/PageHeader';
import GlassCard from '../components/ui/GlassCard';
import useAuth from '../hooks/useAuth';
import { useToast } from '../context/ToastContext';
import { useTheme } from '../theme/ThemeContext';
import API_URL from '../config/api';

const STATUS_CYCLE = ['Present', 'Absent', 'Late', 'TDC', 'ASIC', 'PF'];

const STATUS_DETAILS = {
  Present: { label: 'P', color: '#22c55e', bg: 'rgba(34, 197, 94, 0.15)', border: '#22c55e' },
  Absent: { label: 'A', color: '#ef4444', bg: 'rgba(239, 68, 68, 0.15)', border: '#ef4444' },
  Late: { label: 'L', color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.15)', border: '#f59e0b' },
  TDC: { label: 'T', color: '#3b82f6', bg: 'rgba(59, 130, 246, 0.15)', border: '#3b82f6' },
  ASIC: { label: 'AS', color: '#6c63ff', bg: 'rgba(108, 99, 255, 0.15)', border: '#6c63ff' },
  PF: { label: 'PF', color: '#ec4899', bg: 'rgba(236, 72, 153, 0.15)', border: '#ec4899' },
};

const MONTHS = [
  { value: 1, label: 'January' }, { value: 2, label: 'February' }, { value: 3, label: 'March' },
  { value: 4, label: 'April' }, { value: 5, label: 'May' }, { value: 6, label: 'June' },
  { value: 7, label: 'July' }, { value: 8, label: 'August' }, { value: 9, label: 'September' },
  { value: 10, label: 'October' }, { value: 11, label: 'November' }, { value: 12, label: 'December' }
];

function Attendance() {
  const { theme } = useTheme();
  const toast = useToast();
  const { user, isAdmin, isHR, isManager } = useAuth();
  
  // Can current user edit attendance?
  const canEdit = isAdmin || isHR || isManager;
  const token = localStorage.getItem('token');
  const headers = { Authorization: token };

  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth() + 1);
  const [employees, setEmployees] = useState([]);
  const [attendanceData, setAttendanceData] = useState([]);
  const [loading, setLoading] = useState(true);

  // Fetch employees and attendance records
  const fetchData = async () => {
    setLoading(true);
    try {
      const [empRes, attRes] = await Promise.all([
        axios.get(`${API_URL}/api/employees`, { headers }),
        axios.get(`${API_URL}/api/attendance?year=${year}&month=${month}`, { headers })
      ]);
      setEmployees(empRes.data || []);
      setAttendanceData(attRes.data || []);
    } catch (err) {
      toast.error('Failed to load attendance records');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [year, month]); // eslint-disable-line react-hooks/exhaustive-deps

  // Generate number of days in the selected month
  const daysInMonth = useMemo(() => {
    return new Date(year, month, 0).getDate();
  }, [year, month]);

  const daysArray = useMemo(() => {
    return Array.from({ length: daysInMonth }, (_, i) => i + 1);
  }, [daysInMonth]);

  // Create an easily queryable lookup map for attendance: "userId-day" -> record
  const attendanceMap = useMemo(() => {
    const map = {};
    attendanceData.forEach(rec => {
      const day = new Date(rec.date).getUTCDate();
      map[`${rec.userId}-${day}`] = rec;
    });
    return map;
  }, [attendanceData]);

  // Calculate live summary counts for each employee row
  const rowSummaries = useMemo(() => {
    const summaries = {};
    employees.forEach(emp => {
      let present = 0, absent = 0, late = 0, tdc = 0;
      for (let day = 1; day <= daysInMonth; day++) {
        const record = attendanceMap[`${emp.userId}-${day}`];
        if (record) {
          if (record.status === 'Present') present++;
          else if (record.status === 'Absent') absent++;
          else if (record.status === 'Late') late++;
          else if (record.status === 'TDC') tdc++;
        }
      }
      summaries[emp.userId] = { present, absent, late, tdc };
    });
    return summaries;
  }, [employees, attendanceMap, daysInMonth]);

  // Handle cell click (cycle status)
  const handleCellClick = async (employeeId, day) => {
    if (!canEdit) {
      toast.warning('Access Denied. Only managers, HR, and Admins can update attendance.');
      return;
    }

    const key = `${employeeId}-${day}`;
    const currentRecord = attendanceMap[key];
    const currentStatus = currentRecord ? currentRecord.status : null;
    
    // Cycle: Present -> Absent -> Late -> TDC -> ASIC -> PF -> Present (or starting with Present if null)
    let nextStatus = 'Present';
    if (currentStatus) {
      const idx = STATUS_CYCLE.indexOf(currentStatus);
      nextStatus = STATUS_CYCLE[(idx + 1) % STATUS_CYCLE.length];
    }

    // Format target date for midnight UTC
    const targetDate = new Date(Date.UTC(year, month - 1, day));
    
    // OPTIMISTIC UPDATE: Update the local state immediately
    const tempRecord = {
      userId: employeeId,
      date: targetDate.toISOString(),
      status: nextStatus
    };

    setAttendanceData(prev => {
      const filtered = prev.filter(rec => {
        const recDay = new Date(rec.date).getUTCDate();
        return !(rec.userId === employeeId && recDay === day);
      });
      return [...filtered, tempRecord];
    });

    // Send API request in the background
    try {
      await axios.post(`${API_URL}/api/attendance`, {
        userId: employeeId,
        date: targetDate.toISOString(),
        status: nextStatus
      }, { headers });
    } catch (err) {
      toast.error('Failed to sync attendance with server');
      // Rollback on failure (refetch all)
      fetchData();
    }
  };

  return (
    <AppLayout>
      <PageHeader
        title="Attendance Tracker"
        subtitle="Manage and view interactive 30-day attendance grid across all employees"
      />

      {/* Month Year Selector */}
      <GlassCard style={{ padding: '16px 24px', marginBottom: 24, display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Calendar size={18} color={theme.colors.accent} />
          <span style={{ fontSize: 14, fontWeight: 700, color: theme.colors.text }}>Select Period:</span>
        </div>
        
        <select
          value={month}
          onChange={e => setMonth(parseInt(e.target.value))}
          style={selectStyle(theme)}
        >
          {MONTHS.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
        </select>

        <select
          value={year}
          onChange={e => setYear(parseInt(e.target.value))}
          style={selectStyle(theme)}
        >
          {Array.from({ length: 5 }, (_, i) => today.getFullYear() - 2 + i).map(y => (
            <option key={y} value={y}>{y}</option>
          ))}
        </select>

        {!canEdit && (
          <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: theme.colors.warning, fontWeight: 600 }}>
            <Info size={14} /> Read-only mode
          </div>
        )}
      </GlassCard>

      {/* Visual Legend Card */}
      <GlassCard style={{ padding: '16px 20px', marginBottom: 24 }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: theme.colors.textMuted, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 12 }}>
          Grid Legend & Color Code (Click cells to cycle)
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14 }}>
          {Object.entries(STATUS_DETAILS).map(([status, details]) => (
            <div key={status} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: theme.colors.textSecondary }}>
              <div style={{
                width: 24,
                height: 24,
                borderRadius: 6,
                background: details.bg,
                border: `1.5px solid ${details.border}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: details.color,
                fontWeight: 700,
                fontSize: 10
              }}>
                {details.label}
              </div>
              <span style={{ fontWeight: 500 }}>{status}</span>
            </div>
          ))}
        </div>
      </GlassCard>

      {/* Interactive Grid Table */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: 60, color: theme.colors.textSecondary }}>Loading attendance grid...</div>
      ) : employees.length === 0 ? (
        <GlassCard style={{ padding: 40, textAlign: 'center', color: theme.colors.textSecondary }}>
          No employees available to show attendance.
        </GlassCard>
      ) : (
        <GlassCard style={{ padding: 0, overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', borderSpacing: 0 }}>
            <thead>
              <tr style={{ borderBottom: '1px solid ' + theme.colors.border, background: 'rgba(255,255,255,0.02)' }}>
                <th style={{ ...thStyle(theme), position: 'sticky', left: 0, zIndex: 2, background: theme.colors.sidebarBg, borderRight: '1px solid ' + theme.colors.border, minWidth: 160 }}>Employee</th>
                
                {daysArray.map(day => (
                  <th key={day} style={{ ...thStyle(theme), textAlign: 'center', padding: '10px 4px', fontSize: 11, minWidth: 32 }}>
                    {day}
                  </th>
                ))}
                
                {/* Summary headers */}
                {['P', 'A', 'L', 'T'].map(header => (
                  <th key={header} style={{ ...thStyle(theme), textAlign: 'center', color: theme.colors.accent, fontWeight: 800, padding: '10px 6px', minWidth: 30 }}>
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {employees.map(emp => {
                const summary = rowSummaries[emp.userId] || { present: 0, absent: 0, late: 0, tdc: 0 };
                return (
                  <tr key={emp.id} style={{ borderBottom: '1px solid ' + theme.colors.border }}>
                    {/* Sticky Employee Name Column */}
                    <td style={{
                      padding: '12px 16px',
                      position: 'sticky',
                      left: 0,
                      zIndex: 1,
                      background: theme.colors.sidebarBg,
                      borderRight: '1px solid ' + theme.colors.border,
                      boxShadow: '4px 0 8px -4px rgba(0,0,0,0.1)'
                    }}>
                      <div style={{ fontWeight: 600, color: theme.colors.text, fontSize: 13, whiteSpace: 'nowrap' }}>{emp.name}</div>
                      <div style={{ fontSize: 10, color: theme.colors.textMuted, whiteSpace: 'nowrap' }}>{emp.designation}</div>
                    </td>

                    {/* 30 Day Grid Cells */}
                    {daysArray.map(day => {
                      const record = attendanceMap[`${emp.userId}-${day}`];
                      const status = record ? record.status : null;
                      const details = STATUS_DETAILS[status];

                      return (
                        <td key={day} style={{ padding: '6px 4px', textAlign: 'center' }}>
                          <button
                            onClick={() => handleCellClick(emp.userId, day)}
                            disabled={!canEdit}
                            style={{
                              width: 28,
                              height: 28,
                              borderRadius: 8,
                              border: details ? `1.5px solid ${details.border}` : `1.5px dashed ${theme.colors.border}`,
                              background: details ? details.bg : 'transparent',
                              color: details ? details.color : theme.colors.textMuted,
                              cursor: canEdit ? 'pointer' : 'default',
                              fontWeight: 700,
                              fontSize: 10,
                              outline: 'none',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              margin: '0 auto',
                              transition: 'all 0.15s ease',
                            }}
                            onMouseEnter={e => { if (canEdit && !details) e.currentTarget.style.borderColor = theme.colors.accent; }}
                            onMouseLeave={e => { if (canEdit && !details) e.currentTarget.style.borderColor = theme.colors.border; }}
                          >
                            {details ? details.label : '-'}
                          </button>
                        </td>
                      );
                    })}

                    {/* Summary Counters */}
                    <td style={{ ...tdStyleCenter, color: '#22c55e', fontWeight: 700 }}>{summary.present}</td>
                    <td style={{ ...tdStyleCenter, color: '#ef4444', fontWeight: 700 }}>{summary.absent}</td>
                    <td style={{ ...tdStyleCenter, color: '#f59e0b', fontWeight: 700 }}>{summary.late}</td>
                    <td style={{ ...tdStyleCenter, color: '#3b82f6', fontWeight: 700 }}>{summary.tdc}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </GlassCard>
      )}
    </AppLayout>
  );
}

// Styles
const thStyle = (theme) => ({
  padding: '12px 14px',
  textAlign: 'left',
  fontSize: 11,
  fontWeight: 700,
  textTransform: 'uppercase',
  letterSpacing: '0.04em',
  color: theme.colors.textMuted,
  borderBottom: `1px solid ${theme.colors.border}`,
});

const tdStyleCenter = {
  padding: '10px 4px',
  textAlign: 'center',
  fontSize: 12,
  verticalAlign: 'middle',
  background: 'rgba(255,255,255,0.01)'
};

const selectStyle = (theme) => ({
  padding: '8px 16px',
  background: theme.colors.glass,
  border: '1px solid ' + theme.colors.border,
  borderRadius: 8,
  color: theme.colors.text,
  fontSize: 13,
  fontWeight: 600,
  cursor: 'pointer',
  outline: 'none',
});

export default Attendance;
