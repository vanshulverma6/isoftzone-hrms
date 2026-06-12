import React, { useEffect, useState, useMemo } from 'react';
import axios from 'axios';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { DollarSign, Download, Printer, Eye, Calendar, FileText, CheckCircle, X } from 'lucide-react';
import AppLayout from '../components/layout/AppLayout';
import PageHeader from '../components/ui/PageHeader';
import GlassCard from '../components/ui/GlassCard';
import useAuth from '../hooks/useAuth';
import { useToast } from '../context/ToastContext';
import { useTheme } from '../theme/ThemeContext';
import API_URL from '../config/api';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

function SalarySheet() {
  const { theme } = useTheme();
  const toast = useToast();
  const token = localStorage.getItem('token');
  const headers = { Authorization: token };

  const today = new Date();
  const [selectedMonth, setSelectedMonth] = useState(MONTHS[today.getMonth()]);
  const [selectedYear, setSelectedYear] = useState(today.getFullYear());
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeSlip, setActiveSlip] = useState(null); // Modal for single slip preview

  useEffect(() => {
    const fetchEmployees = async () => {
      try {
        const res = await axios.get(`${API_URL}/api/employees`, { headers });
        setEmployees(res.data || []);
      } catch (err) {
        toast.error('Failed to load employee salary details');
      } finally {
        setLoading(false);
      }
    };
    fetchEmployees();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Map employees and perform precise salary calculations
  const calculatedSalaries = useMemo(() => {
    return employees.map(emp => {
      const gross = emp.salary || 0;
      const basic = gross * 0.50;
      const hra = gross * 0.20;
      const ta = gross * 0.10;
      const specialAllowance = gross * 0.20;
      
      const pf = basic * 0.12;
      const esic = gross <= 21000 ? gross * 0.0175 : 0;
      const tds = gross > 50000 ? (gross - 50000) * 0.10 : 0;
      const totalDeductions = pf + esic + tds;
      const netPay = gross - totalDeductions;

      return {
        id: emp.id,
        name: emp.name,
        email: emp.email,
        designation: emp.designation || 'Employee',
        department: emp.department_name || 'N/A',
        gross,
        basic,
        hra,
        ta,
        specialAllowance,
        pf,
        esic,
        tds,
        totalDeductions,
        netPay
      };
    });
  }, [employees]);

  // Calculate totals footer
  const totals = useMemo(() => {
    return calculatedSalaries.reduce((acc, curr) => {
      acc.gross += curr.gross;
      acc.basic += curr.basic;
      acc.hra += curr.hra;
      acc.ta += curr.ta;
      acc.specialAllowance += curr.specialAllowance;
      acc.pf += curr.pf;
      acc.esic += curr.esic;
      acc.tds += curr.tds;
      acc.totalDeductions += curr.totalDeductions;
      acc.netPay += curr.netPay;
      return acc;
    }, { gross: 0, basic: 0, hra: 0, ta: 0, specialAllowance: 0, pf: 0, esic: 0, tds: 0, totalDeductions: 0, netPay: 0 });
  }, [calculatedSalaries]);

  // CSV Export
  const exportCSV = () => {
    if (calculatedSalaries.length === 0) return toast.warning('No data to export');
    
    const csvHeaders = [
      'Name', 'Department', 'Designation', 'Gross Salary', 'Basic (50%)', 'HRA (20%)',
      'TA (10%)', 'Special Allowance (20%)', 'PF Deduct (12%)', 'ESIC Deduct (1.75%)',
      'TDS Deduct (10%)', 'Total Deductions', 'Net Salary'
    ];

    const rows = calculatedSalaries.map(s => [
      s.name, s.department, s.designation, s.gross.toFixed(2), s.basic.toFixed(2), s.hra.toFixed(2),
      s.ta.toFixed(2), s.specialAllowance.toFixed(2), s.pf.toFixed(2), s.esic.toFixed(2),
      s.tds.toFixed(2), s.totalDeductions.toFixed(2), s.netPay.toFixed(2)
    ]);

    // Append totals row
    rows.push([
      'TOTALS', '', '', totals.gross.toFixed(2), totals.basic.toFixed(2), totals.hra.toFixed(2),
      totals.ta.toFixed(2), totals.specialAllowance.toFixed(2), totals.pf.toFixed(2), totals.esic.toFixed(2),
      totals.tds.toFixed(2), totals.totalDeductions.toFixed(2), totals.netPay.toFixed(2)
    ]);

    const csvContent = [csvHeaders.join(','), ...rows.map(e => e.map(val => `"${val}"`).join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Salary_Sheet_${selectedMonth}_${selectedYear}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('CSV exported successfully!');
  };

  // PDF Export
  const exportPDF = () => {
    if (calculatedSalaries.length === 0) return toast.warning('No data to export');

    const doc = new jsPDF('landscape');
    doc.setFontSize(16);
    doc.text(`i-SOFTZONE HRMS — Salary Sheet (${selectedMonth} ${selectedYear})`, 14, 15);
    doc.setFontSize(9);
    doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 21);

    const tableHeaders = [
      ['Name', 'Dept', 'Gross', 'Basic', 'HRA', 'TA', 'Sp. Allow', 'PF', 'ESIC', 'TDS', 'Total Ded.', 'Net Pay']
    ];

    const tableRows = calculatedSalaries.map(s => [
      s.name, s.department, `Rs ${s.gross.toLocaleString()}`, `Rs ${s.basic.toLocaleString()}`,
      `Rs ${s.hra.toLocaleString()}`, `Rs ${s.ta.toLocaleString()}`, `Rs ${s.specialAllowance.toLocaleString()}`,
      `Rs ${s.pf.toLocaleString()}`, `Rs ${s.esic.toLocaleString()}`, `Rs ${s.tds.toLocaleString()}`,
      `Rs ${s.totalDeductions.toLocaleString()}`, `Rs ${s.netPay.toLocaleString()}`
    ]);

    // Append totals row
    tableRows.push([
      'TOTALS', '', `Rs ${totals.gross.toLocaleString()}`, `Rs ${totals.basic.toLocaleString()}`,
      `Rs ${totals.hra.toLocaleString()}`, `Rs ${totals.ta.toLocaleString()}`, `Rs ${totals.specialAllowance.toLocaleString()}`,
      `Rs ${totals.pf.toLocaleString()}`, `Rs ${totals.esic.toLocaleString()}`, `Rs ${totals.tds.toLocaleString()}`,
      `Rs ${totals.totalDeductions.toLocaleString()}`, `Rs ${totals.netPay.toLocaleString()}`
    ]);

    autoTable(doc, {
      startY: 26,
      head: tableHeaders,
      body: tableRows,
      styles: { fontSize: 8, cellPadding: 2 },
      headStyles: { fillColor: [108, 99, 255] },
      columnStyles: {
        0: { fontStyle: 'bold' }
      },
      didParseCell: (data) => {
        if (data.row.index === tableRows.length - 1) {
          data.cell.styles.fontStyle = 'bold';
          data.cell.styles.fillColor = [245, 245, 245];
        }
      }
    });

    doc.save(`Salary_Sheet_${selectedMonth}_${selectedYear}.pdf`);
    toast.success('PDF exported successfully!');
  };

  const handlePrintSlip = () => {
    const printContent = document.getElementById('payslip-print-area').innerHTML;
    const originalContent = document.body.innerHTML;
    
    // Create popup window for clean printing
    const printWindow = window.open('', '_blank', 'width=800,height=600');
    printWindow.document.write(`
      <html>
        <head>
          <title>Payslip — ${activeSlip.name}</title>
          <style>
            body { font-family: 'Inter', system-ui, sans-serif; padding: 40px; color: #333; line-height: 1.5; }
            .header { text-align: center; border-bottom: 2px solid #6c63ff; padding-bottom: 20px; margin-bottom: 20px; }
            .company { font-size: 24px; font-weight: 800; color: #6c63ff; }
            .title { font-size: 14px; color: #666; text-transform: uppercase; letter-spacing: 0.1em; }
            .details-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 30px; }
            .col { font-size: 14px; }
            table { width: 100%; border-collapse: collapse; margin-bottom: 30px; }
            th, td { padding: 10px 12px; border: 1px solid #ddd; text-align: left; font-size: 14px; }
            th { background: #f9f9f9; font-weight: 700; }
            .total-row { font-weight: 700; background: #f5f5f5; }
            .net-pay { font-size: 18px; font-weight: 800; color: #6c63ff; text-align: right; padding: 20px; border: 1.5px solid #6c63ff; border-radius: 8px; margin-top: 10px; }
            .footer { margin-top: 50px; text-align: center; font-size: 12px; color: #999; border-top: 1px solid #eee; padding-top: 20px; }
          </style>
        </head>
        <body>
          ${printContent}
          <script>
            window.onload = function() { window.print(); window.close(); }
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  return (
    <AppLayout>
      <PageHeader
        title="Salary Sheets"
        subtitle="Auto-calculated salary components and payslips for the workforce"
        actions={
          <div style={{ display: 'flex', gap: 10 }}>
            <button onClick={exportCSV} style={actionBtnStyle(theme, theme.colors.accent)}>
              <Download size={16} /> Export CSV
            </button>
            <button onClick={exportPDF} style={actionBtnStyle(theme, theme.colors.blue)}>
              <FileText size={16} /> Export PDF
            </button>
          </div>
        }
      />

      {/* Select Month and Year Period */}
      <GlassCard style={{ padding: '16px 24px', marginBottom: 24, display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Calendar size={18} color={theme.colors.accent} />
          <span style={{ fontSize: 14, fontWeight: 700, color: theme.colors.text }}>Salary Period:</span>
        </div>
        
        <select
          value={selectedMonth}
          onChange={e => setSelectedMonth(e.target.value)}
          style={selectStyle(theme)}
        >
          {MONTHS.map(m => <option key={m} value={m}>{m}</option>)}
        </select>

        <select
          value={selectedYear}
          onChange={e => setSelectedYear(parseInt(e.target.value))}
          style={selectStyle(theme)}
        >
          {Array.from({ length: 5 }, (_, i) => today.getFullYear() - 2 + i).map(y => (
            <option key={y} value={y}>{y}</option>
          ))}
        </select>
      </GlassCard>

      {/* Salary List Table */}
      {loading ? (
        <div style={{ color: theme.colors.textSecondary, padding: 40, textAlign: 'center' }}>Calculating salaries...</div>
      ) : calculatedSalaries.length === 0 ? (
        <GlassCard style={{ padding: 40, textAlign: 'center', color: theme.colors.textSecondary }}>
          No employees found to generate salary sheet.
        </GlassCard>
      ) : (
        <GlassCard style={{ padding: 0, overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid ' + theme.colors.border, background: 'rgba(255,255,255,0.02)' }}>
                {['Employee', 'Gross Pay', 'Basic (50%)', 'HRA (20%)', 'TA (10%)', 'Sp. Allow (20%)', 'PF (12%)', 'ESIC (1.75%)', 'TDS (10%)', 'Net Pay', 'Actions'].map(h => (
                  <th key={h} style={thStyle(theme, h === 'Actions')}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {calculatedSalaries.map(sal => (
                <tr key={sal.id} style={{ borderBottom: '1px solid ' + theme.colors.border }}>
                  <td style={tdStyle(theme)}>
                    <div style={{ fontWeight: 600, color: theme.colors.text }}>{sal.name}</div>
                    <div style={{ fontSize: 11, color: theme.colors.textMuted }}>{sal.designation}</div>
                  </td>
                  <td style={tdStyle(theme)}>₹{sal.gross.toLocaleString()}</td>
                  <td style={tdStyle(theme)}>₹{sal.basic.toLocaleString()}</td>
                  <td style={tdStyle(theme)}>₹{sal.hra.toLocaleString()}</td>
                  <td style={tdStyle(theme)}>₹{sal.ta.toLocaleString()}</td>
                  <td style={tdStyle(theme)}>₹{sal.specialAllowance.toLocaleString()}</td>
                  <td style={tdStyle(theme)}>-₹{sal.pf.toLocaleString()}</td>
                  <td style={tdStyle(theme)}>{sal.esic > 0 ? `-₹${sal.esic.toLocaleString()}` : '₹0'}</td>
                  <td style={tdStyle(theme)}>{sal.tds > 0 ? `-₹${sal.tds.toLocaleString()}` : '₹0'}</td>
                  <td style={{ ...tdStyle(theme), fontWeight: 700, color: theme.colors.success }}>
                    ₹{Math.round(sal.netPay).toLocaleString()}
                  </td>
                  <td style={{ ...tdStyle(theme), textAlign: 'right' }}>
                    <button
                      onClick={() => setActiveSlip(sal)}
                      title="View Payslip"
                      style={{
                        background: theme.colors.blue + '15',
                        border: 'none',
                        borderRadius: 6,
                        padding: '6px 12px',
                        cursor: 'pointer',
                        color: theme.colors.blue,
                        fontSize: 12,
                        fontWeight: 600,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6
                      }}
                    >
                      <Eye size={13} /> View Slip
                    </button>
                  </td>
                </tr>
              ))}
              {/* Footer Totals Row */}
              <tr style={{ background: theme.colors.glass, fontWeight: 700, borderTop: '2px solid ' + theme.colors.border }}>
                <td style={{ ...tdStyle(theme), color: theme.colors.text }}>TOTAL WORKFORCE</td>
                <td style={tdStyle(theme)}>₹{totals.gross.toLocaleString()}</td>
                <td style={tdStyle(theme)}>₹{totals.basic.toLocaleString()}</td>
                <td style={tdStyle(theme)}>₹{totals.hra.toLocaleString()}</td>
                <td style={tdStyle(theme)}>₹{totals.ta.toLocaleString()}</td>
                <td style={tdStyle(theme)}>₹{totals.specialAllowance.toLocaleString()}</td>
                <td style={tdStyle(theme)}>-₹{totals.pf.toLocaleString()}</td>
                <td style={tdStyle(theme)}>-₹{totals.esic.toLocaleString()}</td>
                <td style={tdStyle(theme)}>-₹{totals.tds.toLocaleString()}</td>
                <td style={{ ...tdStyle(theme), color: theme.colors.success, fontSize: 14 }}>
                  ₹{Math.round(totals.netPay).toLocaleString()}
                </td>
                <td style={tdStyle(theme)}></td>
              </tr>
            </tbody>
          </table>
        </GlassCard>
      )}

      {/* Detailed Employee Payslip Modal */}
      {activeSlip && (
        <div style={modalOverlayStyle}>
          <GlassCard style={{ padding: 32, width: 640, maxWidth: '95vw', position: 'relative' }}>
            <button onClick={() => setActiveSlip(null)} style={closeBtnStyle(theme)}>
              <X size={18} />
            </button>

            {/* Payslip Print Template */}
            <div id="payslip-print-area" style={{ color: '#333' }}>
              <div style={{ borderBottom: '2px solid #6c63ff', paddingBottom: 16, marginBottom: 20 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <h2 style={{ margin: 0, fontSize: 22, fontWeight: 800, color: '#6c63ff' }}>i-SOFTZONE</h2>
                    <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.1em', color: '#666' }}>HRMS PAYSLIP SYSTEM</span>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: 15, fontWeight: 700 }}>Salary Slip</div>
                    <div style={{ fontSize: 12, color: '#666' }}>{selectedMonth} {selectedYear}</div>
                  </div>
                </div>
              </div>

              {/* Employee Details Grid */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 24, fontSize: 13 }}>
                <div>
                  <div style={{ color: '#777' }}>Employee Name:</div>
                  <div style={{ fontWeight: 700 }}>{activeSlip.name}</div>
                  <div style={{ marginTop: 8, color: '#777' }}>Email Address:</div>
                  <div>{activeSlip.email}</div>
                </div>
                <div>
                  <div style={{ color: '#777' }}>Department:</div>
                  <div style={{ fontWeight: 700 }}>{activeSlip.department}</div>
                  <div style={{ marginTop: 8, color: '#777' }}>Designation:</div>
                  <div>{activeSlip.designation}</div>
                </div>
              </div>

              {/* Earnings & Deductions Table */}
              <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 24 }}>
                <thead>
                  <tr style={{ background: '#f5f5f5' }}>
                    <th style={printThStyle}>Earnings</th>
                    <th style={printThStyle}>Amount</th>
                    <th style={printThStyle}>Deductions</th>
                    <th style={printThStyle}>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td style={printTdStyle}>Basic Salary (50%)</td>
                    <td style={printTdStyle}>₹{Math.round(activeSlip.basic).toLocaleString()}</td>
                    <td style={printTdStyle}>Provident Fund (12%)</td>
                    <td style={printTdStyle}>₹{Math.round(activeSlip.pf).toLocaleString()}</td>
                  </tr>
                  <tr>
                    <td style={printTdStyle}>House Rent Allow. (20%)</td>
                    <td style={printTdStyle}>₹{Math.round(activeSlip.hra).toLocaleString()}</td>
                    <td style={printTdStyle}>ESIC (1.75%)</td>
                    <td style={printTdStyle}>₹{Math.round(activeSlip.esic).toLocaleString()}</td>
                  </tr>
                  <tr>
                    <td style={printTdStyle}>Travel Allowance (10%)</td>
                    <td style={printTdStyle}>₹{Math.round(activeSlip.ta).toLocaleString()}</td>
                    <td style={printTdStyle}>Tax Deducted (TDS)</td>
                    <td style={printTdStyle}>₹{Math.round(activeSlip.tds).toLocaleString()}</td>
                  </tr>
                  <tr>
                    <td style={printTdStyle}>Special Allowance (20%)</td>
                    <td style={printTdStyle}>₹{Math.round(activeSlip.specialAllowance).toLocaleString()}</td>
                    <td style={printTdStyle}>-</td>
                    <td style={printTdStyle}>₹0</td>
                  </tr>
                  <tr style={{ background: '#fafafa', fontWeight: 700 }}>
                    <td style={printTdStyle}>Gross Monthly Earnings</td>
                    <td style={printTdStyle}>₹{Math.round(activeSlip.gross).toLocaleString()}</td>
                    <td style={printTdStyle}>Total Deductions</td>
                    <td style={printTdStyle}>₹{Math.round(activeSlip.totalDeductions).toLocaleString()}</td>
                  </tr>
                </tbody>
              </table>

              {/* Net Salary Calculation Card */}
              <div style={{
                background: '#f3f4f6',
                border: '1.5px solid #e5e7eb',
                borderRadius: 8,
                padding: '16px 20px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                boxSizing: 'border-box'
              }}>
                <div>
                  <div style={{ fontSize: 12, color: '#666', fontWeight: 600, textTransform: 'uppercase' }}>Net Take-Home Pay</div>
                  <div style={{ fontSize: 11, color: '#888' }}>Calculated monthly payout: Gross Earnings - Deductions</div>
                </div>
                <div style={{ fontSize: 20, fontWeight: 800, color: '#6c63ff' }}>
                  ₹{Math.round(activeSlip.netPay).toLocaleString()}
                </div>
              </div>

              <div style={{ marginTop: 24, textAlign: 'center', fontSize: 11, color: '#999', borderTop: '1px solid #eee', paddingTop: 14 }}>
                This is a computer-generated salary slip and does not require a physical signature.
              </div>
            </div>

            {/* Modal Actions */}
            <div style={{ display: 'flex', gap: 12, marginTop: 24 }}>
              <button
                onClick={handlePrintSlip}
                style={{
                  flex: 1,
                  padding: '12px 0',
                  background: '#6c63ff',
                  color: '#fff',
                  border: 'none',
                  borderRadius: 10,
                  cursor: 'pointer',
                  fontWeight: 700,
                  fontSize: 14,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8
                }}
              >
                <Printer size={16} /> Print Payslip
              </button>
              <button
                onClick={() => setActiveSlip(null)}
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
                Close
              </button>
            </div>
          </GlassCard>
        </div>
      )}
    </AppLayout>
  );
}

// Helper Styles
const thStyle = (theme, alignRight = false) => ({
  padding: '12px 14px',
  textAlign: alignRight ? 'right' : 'left',
  fontSize: 11,
  fontWeight: 700,
  textTransform: 'uppercase',
  letterSpacing: '0.04em',
  color: theme.colors.textMuted,
  borderBottom: `1px solid ${theme.colors.border}`,
});

const tdStyle = (theme) => ({
  padding: '12px 14px',
  fontSize: 13,
  color: theme.colors.textSecondary,
  verticalAlign: 'middle',
});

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

const actionBtnStyle = (theme, color) => ({
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  padding: '8px 16px',
  background: color + '15',
  color: color,
  border: '1px solid ' + color + '30',
  borderRadius: 8,
  cursor: 'pointer',
  fontWeight: 600,
  fontSize: 13,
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

// Print Payslip layout table styles
const printThStyle = {
  padding: '8px 10px',
  fontSize: '12px',
  fontWeight: 700,
  border: '1px solid #ddd',
  textAlign: 'left',
  color: '#333'
};

const printTdStyle = {
  padding: '8px 10px',
  fontSize: '12px',
  border: '1px solid #ddd',
  color: '#444'
};

export default SalarySheet;
