import React, { useEffect, useState, useMemo } from 'react';
import axios from 'axios';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, PieChart, Pie, Cell, AreaChart, Area
} from 'recharts';
import { FileText, Download, Users, CalendarDays, Package, BarChart2 } from 'lucide-react';
import AppLayout from '../components/layout/AppLayout';
import PageHeader from '../components/ui/PageHeader';
import GlassCard from '../components/ui/GlassCard';
import { useTheme } from '../theme/ThemeContext';
import API_URL from '../config/api';

const COLORS = ['#6c63ff', '#22c55e', '#f59e0b', '#3b82f6', '#ef4444', '#a855f7'];

function Reports() {
  const { theme, isDark } = useTheme();
  const [loadingFormat, setLoadingFormat] = useState('');
  const token = localStorage.getItem('token');
  const headers = { Authorization: token };

  // Data states for charts
  const [rawEmployees, setRawEmployees] = useState([]);
  const [rawStudents, setRawStudents] = useState([]);
  const [rawAssets, setRawAssets] = useState([]);
  const [dataLoading, setDataLoading] = useState(true);

  // Fetch all datasets for charts
  const fetchAllData = async () => {
    try {
      const [empRes, studRes, assetRes] = await Promise.all([
        axios.get(`${API_URL}/api/employees`, { headers }),
        axios.get(`${API_URL}/api/students`, { headers }),
        axios.get(`${API_URL}/api/assets?limit=1000`, { headers })
      ]);
      setRawEmployees(empRes.data || []);
      setRawStudents(studRes.data || []);
      const assetsList = Array.isArray(assetRes.data) ? assetRes.data : (assetRes.data?.assets || []);
      setRawAssets(assetsList);
    } catch (err) {
      console.error('Error fetching dashboard data:', err);
    } finally {
      setDataLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Chart 1: Grouped bar chart — employee count + average salary per department
  const deptData = useMemo(() => {
    const groups = {};
    rawEmployees.forEach(e => {
      const dept = e.department_name || 'Engineering';
      const sal = e.salary || 0;
      if (!groups[dept]) groups[dept] = { count: 0, totalSalary: 0 };
      groups[dept].count += 1;
      groups[dept].totalSalary += sal;
    });

    return Object.entries(groups).map(([dept, data]) => ({
      department: dept,
      employees: data.count,
      avgSalary: Math.round(data.totalSalary / data.count)
    }));
  }, [rawEmployees]);

  // Chart 2: Pie chart — student mode distribution (online / offline / hybrid)
  const studentModeData = useMemo(() => {
    const counts = { online: 0, offline: 0, hybrid: 0 };
    rawStudents.forEach(s => {
      const m = s.mode.toLowerCase();
      if (counts[m] !== undefined) counts[m]++;
    });
    return [
      { name: 'Online', value: counts.online },
      { name: 'Offline', value: counts.offline },
      { name: 'Hybrid', value: counts.hybrid }
    ];
  }, [rawStudents]);

  // Chart 3: Area chart — salary spectrum from lowest to highest CTC
  const salarySpectrumData = useMemo(() => {
    return [...rawEmployees]
      .map(e => ({ name: e.name, CTC: e.salary || 0 }))
      .sort((a, b) => a.CTC - b.CTC);
  }, [rawEmployees]);

  // Chart 4: Horizontal bar chart — asset status breakdown
  const assetStatusData = useMemo(() => {
    const counts = { available: 0, allocated: 0, returned: 0, damaged: 0, lost: 0 };
    rawAssets.forEach(a => {
      const s = a.status.toLowerCase();
      if (counts[s] !== undefined) counts[s]++;
    });
    return Object.entries(counts).map(([status, count]) => ({
      status: status.charAt(0).toUpperCase() + status.slice(1),
      count
    }));
  }, [rawAssets]);

  // Chart 5: Grouped bar chart — student count per domain
  const studentDomainData = useMemo(() => {
    const domains = {};
    rawStudents.forEach(s => {
      domains[s.domain] = (domains[s.domain] || 0) + 1;
    });
    return Object.entries(domains).map(([domain, count]) => ({
      domain,
      count
    }));
  }, [rawStudents]);

  // Export functions (existing card helpers)
  const fetchEmployeesReport = async () => {
    return rawEmployees.map(e => ({
      Name: e.name || '',
      Email: e.email || '',
      Role: e.role || '',
      Department: e.department_name || '',
      Designation: e.designation || '',
      Phone: e.phone || '',
      Salary: e.salary || '',
      Skills: (e.skills || []).join(', '),
    }));
  };

  const fetchLeavesReport = async () => {
    const res = await axios.get(API_URL + '/api/leave/all', { headers });
    return (res.data || []).map(l => ({
      Employee: l.employee_name || '',
      Type: l.leave_name || '',
      From: l.from_date ? new Date(l.from_date).toLocaleDateString() : '',
      To: l.to_date ? new Date(l.to_date).toLocaleDateString() : '',
      Days: l.days || '',
      Status: l.status || '',
      Reason: l.reason || '',
    }));
  };

  const fetchAssetsReport = async () => {
    return rawAssets.map(a => ({
      Code: a.assetCode || '',
      Name: a.assetName || '',
      Type: a.assetType || '',
      Status: a.status || '',
      'Purchase Date': a.purchaseDate ? new Date(a.purchaseDate).toLocaleDateString() : '',
      'Purchase Cost': a.purchaseCost || '',
    }));
  };

  const exportCSV = (data, filename) => {
    if (!data.length) return alert('No data to export');
    const headers = Object.keys(data[0]);
    const rows = data.map(row => headers.map(h => row[h] ?? '').join(','));
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename + '.csv'; a.click();
    URL.revokeObjectURL(url);
  };

  const exportExcel = (data, filename) => {
    if (!data.length) return alert('No data to export');
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, filename);
    XLSX.writeFile(wb, filename + '.xlsx');
  };

  const exportPDF = (data, filename, title) => {
    if (!data.length) return alert('No data to export');
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text(title, 14, 15);
    doc.setFontSize(10);
    doc.text('Generated: ' + new Date().toLocaleString(), 14, 22);
    autoTable(doc, {
      startY: 28,
      head: [Object.keys(data[0])],
      body: data.map(row => Object.values(row).map(v => String(v ?? ''))),
      styles: { fontSize: 8, cellPadding: 2 },
      headStyles: { fillColor: [99, 102, 241] },
    });
    doc.save(filename + '.pdf');
  };

  const handleExport = async (type, format) => {
    const key = type + '-' + format;
    setLoadingFormat(key);
    try {
      let data = [];
      let filename = '';
      let title = '';
      if (type === 'employees') { data = await fetchEmployeesReport(); filename = 'Employee_Report'; title = 'Employee Report'; }
      else if (type === 'leaves') { data = await fetchLeavesReport(); filename = 'Leave_Report'; title = 'Leave Report'; }
      else if (type === 'assets') { data = await fetchAssetsReport(); filename = 'Asset_Report'; title = 'Asset Report'; }

      if (format === 'csv') exportCSV(data, filename);
      else if (format === 'excel') exportExcel(data, filename);
      else if (format === 'pdf') exportPDF(data, filename, title);
    } catch (err) {
      alert('Export failed: ' + (err.response?.data?.message || err.message));
    } finally { setLoadingFormat(''); }
  };

  const reportsList = [
    { type: 'employees', title: 'Employee Report', subtitle: 'Name, email, department, skills, salary', icon: Users, color: '#6366f1' },
    { type: 'leaves', title: 'Leave Report', subtitle: 'All leave requests with status', icon: CalendarDays, color: '#22c55e' },
    { type: 'assets', title: 'Asset Report', subtitle: 'All assets with status and cost', icon: Package, color: '#f59e0b' },
  ];

  return (
    <AppLayout>
      <PageHeader title="Analytics & Reports" subtitle="Interactive charts and exports for HR system records" />

      {/* Export Reports section */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20, marginBottom: 32 }}>
        {reportsList.map(r => (
          <GlassCard key={r.type} style={{ padding: 24 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 20 }}>
              <div style={{ width: 48, height: 48, borderRadius: 12, background: r.color + '22', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <r.icon size={22} color={r.color} />
              </div>
              <div>
                <div style={{ fontSize: 15, fontWeight: 700, color: theme.colors.text }}>{r.title}</div>
                <div style={{ fontSize: 12, color: theme.colors.textSecondary, marginTop: 2 }}>{r.subtitle}</div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              {['csv', 'excel', 'pdf'].map(fmt => (
                <button
                  key={fmt}
                  onClick={() => handleExport(r.type, fmt)}
                  disabled={loadingFormat === r.type + '-' + fmt}
                  style={{ flex: 1, padding: '10px 0', borderRadius: 8, border: '1px solid ' + theme.colors.border, background: loadingFormat === r.type + '-' + fmt ? theme.colors.glass : 'transparent', color: theme.colors.text, cursor: 'pointer', fontSize: 12, fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5, textTransform: 'uppercase' }}
                >
                  <Download size={13} />
                  {loadingFormat === r.type + '-' + fmt ? '...' : fmt}
                </button>
              ))}
            </div>
          </GlassCard>
        ))}
      </div>

      {/* Data Visualizations Grid */}
      {dataLoading ? (
        <div style={{ textAlign: 'center', padding: 40, color: theme.colors.textSecondary }}>Computing analytics data...</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
          
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: 24 }}>
            {/* Chart 1: Department Workforce */}
            <GlassCard style={{ padding: 24 }}>
              <h4 style={chartTitleStyle(theme)}>🏢 Workforce Distribution & Salaries by Department</h4>
              <p style={chartSubStyle(theme)}>Compares total headcounts against average salaries</p>
              <div style={{ height: 300, width: '100%', marginTop: 16 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={deptData} margin={{ top: 20, right: 10, left: 10, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)'} />
                    <XAxis dataKey="department" stroke={theme.colors.textSecondary} fontSize={11} />
                    <YAxis yAxisId="left" stroke="#6c63ff" label={{ value: 'Employees', angle: -90, position: 'insideLeft', style: { fill: theme.colors.textSecondary, fontSize: 11 } }} fontSize={11} />
                    <YAxis yAxisId="right" orientation="right" stroke="#22c55e" label={{ value: 'Avg Salary (Rs)', angle: 90, position: 'insideRight', style: { fill: theme.colors.textSecondary, fontSize: 11 } }} fontSize={11} />
                    <Tooltip contentStyle={tooltipStyle(theme)} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar yAxisId="left" dataKey="employees" fill="#6c63ff" name="Employees Count" radius={[4, 4, 0, 0]} />
                    <Bar yAxisId="right" dataKey="avgSalary" fill="#22c55e" name="Average Salary" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </GlassCard>

            {/* Chart 2: Student Modes */}
            <GlassCard style={{ padding: 24 }}>
              <h4 style={chartTitleStyle(theme)}>🎓 Student Enrollment Modes</h4>
              <p style={chartSubStyle(theme)}>Distribution of online, offline and hybrid models</p>
              <div style={{ height: 300, width: '100%', marginTop: 16, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={studentModeData.filter(d => d.value > 0)}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                      outerRadius={90}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {studentModeData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle(theme)} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </GlassCard>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: 24 }}>
            {/* Chart 3: Salary Spectrum */}
            <GlassCard style={{ padding: 24 }}>
              <h4 style={chartTitleStyle(theme)}>📈 Employee Salary Spectrum</h4>
              <p style={chartSubStyle(theme)}>CTC distribution curve from lowest to highest pay</p>
              <div style={{ height: 300, width: '100%', marginTop: 16 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={salarySpectrumData} margin={{ top: 10, right: 30, left: 10, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorSalary" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#6c63ff" stopOpacity={0.4}/>
                        <stop offset="95%" stopColor="#6c63ff" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke={isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)'} />
                    <XAxis dataKey="name" stroke={theme.colors.textSecondary} fontSize={10} tick={{ fontSize: 9 }} />
                    <YAxis stroke={theme.colors.textSecondary} fontSize={11} label={{ value: 'CTC (Rs)', angle: -90, position: 'insideLeft', style: { fill: theme.colors.textSecondary, fontSize: 11 } }} />
                    <Tooltip contentStyle={tooltipStyle(theme)} />
                    <Area type="monotone" dataKey="CTC" stroke="#6c63ff" strokeWidth={2.5} fillOpacity={1} fill="url(#colorSalary)" name="Salary (CTC)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </GlassCard>

            {/* Chart 4: Asset Status breakdown */}
            <GlassCard style={{ padding: 24 }}>
              <h4 style={chartTitleStyle(theme)}>📦 Inventory Status Breakdown</h4>
              <p style={chartSubStyle(theme)}>Current status of company-owned physical assets</p>
              <div style={{ height: 300, width: '100%', marginTop: 16 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={assetStatusData} layout="vertical" margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)'} />
                    <XAxis type="number" stroke={theme.colors.textSecondary} fontSize={11} />
                    <YAxis dataKey="status" type="category" stroke={theme.colors.textSecondary} fontSize={11} />
                    <Tooltip contentStyle={tooltipStyle(theme)} />
                    <Bar dataKey="count" fill="#f59e0b" name="Assets Count" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </GlassCard>
          </div>

          {/* Chart 5: Student Counts per Domain */}
          <GlassCard style={{ padding: 24 }}>
            <h4 style={chartTitleStyle(theme)}>🔬 Student Enrollment per Tech Domain</h4>
            <p style={chartSubStyle(theme)}>Popularity index of training tracks</p>
            <div style={{ height: 300, width: '100%', marginTop: 16 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={studentDomainData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)'} />
                  <XAxis dataKey="domain" stroke={theme.colors.textSecondary} fontSize={11} />
                  <YAxis stroke={theme.colors.textSecondary} fontSize={11} label={{ value: 'Students Count', angle: -90, position: 'insideLeft', style: { fill: theme.colors.textSecondary, fontSize: 11 } }} />
                  <Tooltip contentStyle={tooltipStyle(theme)} />
                  <Bar dataKey="count" fill="#3b82f6" name="Students" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </GlassCard>

        </div>
      )}
    </AppLayout>
  );
}

// Chart Styles
const chartTitleStyle = (theme) => ({
  margin: '0 0 4px',
  color: theme.colors.text,
  fontSize: 16,
  fontWeight: 700
});

const chartSubStyle = (theme) => ({
  margin: 0,
  fontSize: 13,
  color: theme.colors.textSecondary
});

const tooltipStyle = (theme) => ({
  background: theme.colors.glass,
  border: '1.5px solid ' + theme.colors.border,
  borderRadius: 8,
  color: theme.colors.text,
  fontSize: 12,
  fontWeight: 600,
  backdropFilter: 'blur(10px)',
});

export default Reports;
