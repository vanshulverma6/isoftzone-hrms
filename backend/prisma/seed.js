const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // 1. Create Departments
  const departments = [
    { id: 1, departmentName: 'Engineering' },
    { id: 2, departmentName: 'Human Resources' },
    { id: 3, departmentName: 'Design' },
    { id: 4, departmentName: 'Sales' },
    { id: 5, departmentName: 'Finance' },
    { id: 6, departmentName: 'Marketing' }
  ];

  for (const dept of departments) {
    await prisma.department.upsert({
      where: { id: dept.id },
      update: {},
      create: { id: dept.id, departmentName: dept.departmentName }
    });
  }
  console.log('Departments seeded.');

  // 2. Create Leave Types
  const leaveTypes = [
    { id: 1, name: 'Sick Leave', maxDays: 12 },
    { id: 2, name: 'Casual Leave', maxDays: 12 },
    { id: 3, name: 'Paid Leave', maxDays: 18 }
  ];

  for (const lt of leaveTypes) {
    await prisma.leaveType.upsert({
      where: { id: lt.id },
      update: {},
      create: { id: lt.id, name: lt.name, maxDays: lt.maxDays }
    });
  }
  console.log('Leave Types seeded.');

  // 3. Hash a default password
  const tempHashedPassword = await bcrypt.hash('Admin@1234', 10);
  const empHashedPassword = await bcrypt.hash('Password@123', 10);

  // 4. Seed default host
  const hostEmail = 'vanshulverma6@gmail.com';
  const hostUser = await prisma.user.upsert({
    where: { email: hostEmail },
    update: {},
    create: {
      name: 'Vanshul Verma',
      email: hostEmail,
      password: tempHashedPassword,
      role: 'host',
      isVerified: true,
      forcePasswordChange: true,
    }
  });

  await prisma.employeeProfile.upsert({
    where: { userId: hostUser.id },
    update: {},
    create: {
      userId: hostUser.id,
      departmentId: 1,
      designation: 'CEO & Founder',
      phone: '9999999999',
      address: 'Host Head Office, Delhi',
      skills: ['Leadership', 'Project Management', 'Strategy'],
      salary: 150000,
      joiningDate: new Date('2025-01-01')
    }
  });
  console.log('Default host seeded.');

  // 5. Seed 8 employees
  const employeesData = [
    { name: 'Amit Sharma', email: 'amit.sharma@isoftzone.com', role: 'manager', departmentId: 1, designation: 'Engineering Manager', salary: 120000, phone: '9876543210', city: 'Noida', skills: ['React', 'Node.js', 'System Design'] },
    { name: 'Neha Gupta', email: 'neha.gupta@isoftzone.com', role: 'hr', departmentId: 2, designation: 'HR Lead', salary: 75000, phone: '9876543211', city: 'Delhi', skills: ['Recruiting', 'Employee Relations', 'Communication'] },
    { name: 'Rohan Mehta', email: 'rohan.mehta@isoftzone.com', role: 'employee', departmentId: 3, designation: 'Senior UI/UX Designer', salary: 85000, phone: '9876543212', city: 'Mumbai', skills: ['Figma', 'Photoshop', 'UI Design'] },
    { name: 'Vikram Singh', email: 'vikram.singh@isoftzone.com', role: 'employee', departmentId: 4, designation: 'Sales Representative', salary: 60000, phone: '9876543213', city: 'Gurugram', skills: ['Sales', 'Negotiation', 'Agile'] },
    { name: 'Sanjay Dutt', email: 'sanjay.dutt@isoftzone.com', role: 'employee', departmentId: 5, designation: 'Financial Analyst', salary: 90000, phone: '9876543214', city: 'Pune', skills: ['Excel', 'Project Management', 'Finance'] },
    { name: 'Priya Iyer', email: 'priya.iyer@isoftzone.com', role: 'employee', departmentId: 6, designation: 'Marketing Specialist', salary: 65000, phone: '9876543215', city: 'Bengaluru', skills: ['Communication', 'SEO', 'Agile'] },
    { name: 'Aakash Verma', email: 'aakash.verma@isoftzone.com', role: 'employee', departmentId: 1, designation: 'Backend Developer', salary: 70000, phone: '9876543216', city: 'Hyderabad', skills: ['Node.js', 'PostgreSQL', 'Docker'] },
    { name: 'Meera Nair', email: 'meera.nair@isoftzone.com', role: 'employee', departmentId: 2, designation: 'HR Assistant', salary: 45000, phone: '9876543217', city: 'Chennai', skills: ['Communication', 'Agile', 'Excel'] }
  ];

  for (const emp of employeesData) {
    const user = await prisma.user.upsert({
      where: { email: emp.email },
      update: {},
      create: {
        name: emp.name,
        email: emp.email,
        password: empHashedPassword,
        role: emp.role,
        isVerified: true
      }
    });

    await prisma.employeeProfile.upsert({
      where: { userId: user.id },
      update: {},
      create: {
        userId: user.id,
        departmentId: emp.departmentId,
        designation: emp.designation,
        phone: emp.phone,
        address: `${emp.city}, India`,
        skills: emp.skills,
        salary: emp.salary,
        joiningDate: new Date('2025-06-01')
      }
    });
  }
  console.log('8 Employees seeded.');

  // 6. Seed 10 students
  const studentsData = [
    { name: 'Rahul Sen', email: 'rahul.sen@gmail.com', phone: '9123456780', semester: 3, city: 'Kolkata', domain: 'Full Stack', mode: 'online', fees: 45000 },
    { name: 'Sneha Rao', email: 'sneha.rao@gmail.com', phone: '9123456781', semester: 5, city: 'Bengaluru', domain: 'Data Science', mode: 'offline', fees: 60000 },
    { name: 'Dev Patel', email: 'dev.patel@gmail.com', phone: '9123456782', semester: 7, city: 'Ahmedabad', domain: 'UI/UX Design', mode: 'hybrid', fees: 50000 },
    { name: 'Kunal Kapoor', email: 'kunal.kapoor@gmail.com', phone: '9123456783', semester: 2, city: 'Mumbai', domain: 'Cybersecurity', mode: 'online', fees: 55000 },
    { name: 'Ananya Das', email: 'ananya.das@gmail.com', phone: '9123456784', semester: 4, city: 'Bhubaneswar', domain: 'Cloud Computing', mode: 'offline', fees: 48000 },
    { name: 'Tushar Sharma', email: 'tushar.sharma@gmail.com', phone: '9123456785', semester: 6, city: 'Delhi', domain: 'Full Stack', mode: 'hybrid', fees: 52000 },
    { name: 'Pooja Joshi', email: 'pooja.joshi@gmail.com', phone: '9123456786', semester: 8, city: 'Dehradun', domain: 'Data Science', mode: 'online', fees: 58000 },
    { name: 'Aditya Birla', email: 'aditya.birla@gmail.com', phone: '9123456787', semester: 1, city: 'Mumbai', domain: 'UI/UX Design', mode: 'offline', fees: 40000 },
    { name: 'Ishita Roy', email: 'ishita.roy@gmail.com', phone: '9123456788', semester: 3, city: 'Ranchi', domain: 'Cybersecurity', mode: 'hybrid', fees: 51000 },
    { name: 'Varun Dhawan', email: 'varun.dhawan@gmail.com', phone: '9123456789', semester: 5, city: 'Indore', domain: 'Cloud Computing', mode: 'online', fees: 47000 }
  ];

  for (const stud of studentsData) {
    await prisma.student.upsert({
      where: { email: stud.email },
      update: {},
      create: stud
    });
  }
  console.log('10 Students seeded.');

  // 7. Seed 6 assets
  const assetsData = [
    { assetCode: 'AST-LAP-001', assetName: 'MacBook Pro 14"', assetType: 'Laptop', purchaseCost: 150000, purchaseDate: new Date('2025-10-15'), status: 'available' },
    { assetCode: 'AST-LAP-002', assetName: 'ThinkPad T14', assetType: 'Laptop', purchaseCost: 95000, purchaseDate: new Date('2025-11-02'), status: 'available' },
    { assetCode: 'AST-MON-001', assetName: 'Dell 27" 4K Monitor', assetType: 'Monitor', purchaseCost: 35000, purchaseDate: new Date('2025-08-20'), status: 'available' },
    { assetCode: 'AST-KEY-001', assetName: 'Logitech MX Keys', assetType: 'Keyboard', purchaseCost: 12000, purchaseDate: new Date('2025-09-05'), status: 'available' },
    { assetCode: 'AST-MOU-001', assetName: 'Logitech MX Master 3S', assetType: 'Mouse', purchaseCost: 9000, purchaseDate: new Date('2025-09-06'), status: 'available' },
    { assetCode: 'AST-HDS-001', assetName: 'Sony WH-1000XM5', assetType: 'Headset', purchaseCost: 30000, purchaseDate: new Date('2025-12-01'), status: 'available' }
  ];

  for (const asset of assetsData) {
    await prisma.asset.upsert({
      where: { assetCode: asset.assetCode },
      update: {},
      create: asset
    });
  }
  console.log('6 Assets seeded.');

  console.log('Database seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
