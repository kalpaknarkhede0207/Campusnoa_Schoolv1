import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding Campusnoa School ERP (Nursery to 10th Standard)...');

  const adminHash = await bcrypt.hash('admin123', 10);
  const teacherHash = await bcrypt.hash('teacher123', 10);
  const studentHash = await bcrypt.hash('student123', 10);
  const parentHash = await bcrypt.hash('parent123', 10);

  const school1 = await prisma.school.upsert({
    where: { code: 'CNPS-BPL' },
    update: { name: 'Campusnoa Public School', tagline: null },
    create: {
      name: 'Campusnoa Public School',
      code: 'CNPS-BPL',
      address: 'D-326 New Minal Residency, J.K. Road',
      city: 'Bhopal',
      state: 'Madhya Pradesh',
      pincode: '462023',
      contactNumber: '+91 74007 07015',
      whatsappNumber: '+91 74007 07015',
      email: 'office.bhopal@campusnoa.edu.in',
      website: 'https://campusnoa.edu.in',
      primaryColor: '#1E40AF',
      session: '2026-2027',
      board: 'CBSE',
      affiliationNo: '1030842',
      geoFenceLat: 23.2599,
      geoFenceLng: 77.4126,
      geoFenceRadiusMeters: 150,
      subscriptionTier: 'STANDARD',
    },
  });

  const school2 = await prisma.school.upsert({
    where: { code: 'CNIA-IND' },
    update: { name: 'Campusnoa International Academy', tagline: null },
    create: {
      name: 'Campusnoa International Academy',
      code: 'CNIA-IND',
      address: 'Plot 44, Vijay Nagar Scheme 54',
      city: 'Indore',
      state: 'Madhya Pradesh',
      pincode: '452010',
      contactNumber: '+91 98930 70156',
      whatsappNumber: '+91 98930 70156',
      email: 'office.indore@campusnoa.edu.in',
      website: 'https://indore.campusnoa.edu.in',
      primaryColor: '#1E40AF',
      session: '2026-2027',
      board: 'CBSE',
      affiliationNo: '1030991',
      geoFenceLat: 22.7533,
      geoFenceLng: 75.8937,
      geoFenceRadiusMeters: 120,
      subscriptionTier: 'STANDARD',
    },
  });

  await prisma.user.upsert({
    where: { email: 'superadmin@campusnoa.edu.in' },
    update: {},
    create: {
      email: 'superadmin@campusnoa.edu.in',
      phone: '+91 99999 00001',
      fullName: 'Aarav Sharma',
      role: 'SUPER_ADMIN',
      passwordHash: adminHash,
      schoolId: school1.id,
    },
  });

  await prisma.user.upsert({
    where: { email: 'admin.bhopal@campusnoa.edu.in' },
    update: {},
    create: {
      email: 'admin.bhopal@campusnoa.edu.in',
      phone: '+91 74007 07015',
      fullName: 'Meenakshi Verma',
      role: 'SCHOOL_ADMIN',
      passwordHash: adminHash,
      schoolId: school1.id,
    },
  });

  await prisma.user.upsert({
    where: { email: 'admin.indore@campusnoa.edu.in' },
    update: {},
    create: {
      email: 'admin.indore@campusnoa.edu.in',
      phone: '+91 98930 70156',
      fullName: 'Rajeshwari Kulkarni',
      role: 'SCHOOL_ADMIN',
      passwordHash: adminHash,
      schoolId: school2.id,
    },
  });

  const existingBusCount = await prisma.busRoute.count({ where: { schoolId: school1.id } });
  if (existingBusCount > 0) {
    console.log('Seed data already exists.');
    return;
  }

  // Bus Routes
  const route1 = await prisma.busRoute.create({
    data: {
      schoolId: school1.id,
      busNumber: 'MP-04-PA-4102',
      routeNumber: 'R-01',
      routeName: 'Minal Residency - MP Nagar',
      driverName: 'Ramesh Yadav',
      driverPhone: '+91 98260 11223',
      currentLat: 23.2681,
      currentLng: 77.4589,
      speedKmH: 32,
      stops: [
        { stopName: 'New Minal Gate 1', pickupTime: '07:45 AM', dropTime: '02:20 PM', lat: 23.271, lng: 77.462 },
        { stopName: 'Ayodhya Bypass', pickupTime: '07:58 AM', dropTime: '02:35 PM', lat: 23.265, lng: 77.455 },
        { stopName: 'MP Nagar Zone II', pickupTime: '08:12 AM', dropTime: '02:50 PM', lat: 23.233, lng: 77.434 },
      ],
    },
  });

  const route2 = await prisma.busRoute.create({
    data: {
      schoolId: school1.id,
      busNumber: 'MP-04-PA-8821',
      routeNumber: 'R-02',
      routeName: 'Kolar Road - Arera Colony',
      driverName: 'Suresh Patel',
      driverPhone: '+91 98260 44556',
      currentLat: 23.2044,
      currentLng: 77.4295,
      speedKmH: 28,
      stops: [
        { stopName: 'Kolar Banjari', pickupTime: '07:40 AM', dropTime: '02:15 PM', lat: 23.185, lng: 77.418 },
        { stopName: '10 No. Market', pickupTime: '08:02 AM', dropTime: '02:40 PM', lat: 23.213, lng: 77.435 },
      ],
    },
  });

  await prisma.busRoute.create({
    data: {
      schoolId: school2.id,
      busNumber: 'MP-09-FA-2210',
      routeNumber: 'IND-01',
      routeName: 'Vijay Nagar - Palasia',
      driverName: 'Mohan Solanki',
      driverPhone: '+91 98270 99881',
      currentLat: 22.7533,
      currentLng: 75.8937,
      speedKmH: 30,
      stops: [
        { stopName: 'Bombay Hospital Square', pickupTime: '07:50 AM', dropTime: '02:25 PM' },
        { stopName: 'Palasia Square', pickupTime: '08:10 AM', dropTime: '02:45 PM' },
      ],
    },
  });

  // Staff (Pre-Primary, Primary & Secondary up to 10th)
  const staff1 = await prisma.staff.create({
    data: {
      schoolId: school1.id,
      employeeCode: 'EMP-101',
      name: 'Diksha Tiwari',
      fatherName: 'R.K. Tiwari',
      qualification: 'M.Sc. Mathematics, B.Ed',
      designation: 'TGT Mathematics & Computer Applications',
      department: 'ACADEMIC',
      category: 'TEACHER',
      phone: '+91 98930 70156',
      email: 'diksha.teacher@campusnoa.edu.in',
      dateOfBirth: '1991-05-14',
      dateOfJoining: '2021-07-01',
      address: 'D-326 New Minal JK Road, Bhopal',
      bankAccountNo: '345600129876',
      bankName: 'State Bank of India',
      ifscCode: 'SBIN0004123',
      assignedClasses: [
        { className: '4th', section: 'A', subject: 'Mathematics' },
        { className: '9th', section: 'A', subject: 'Mathematics' },
        { className: '10th', section: 'A', subject: 'Computer Applications' },
      ],
    },
  });

  const staff2 = await prisma.staff.create({
    data: {
      schoolId: school1.id,
      employeeCode: 'EMP-102',
      name: 'Sapna Singh',
      fatherName: 'M.P. Singh',
      qualification: 'M.A. English, NTT',
      designation: 'Pre-Primary & Primary Teacher (Nursery - A)',
      department: 'ACADEMIC',
      category: 'TEACHER',
      phone: '+91 97550 22311',
      email: 'sapna@campusnoa.edu.in',
      dateOfBirth: '1989-11-22',
      dateOfJoining: '2019-06-15',
      address: 'Indrapuri Sector C, Bhopal',
      assignedClasses: [
        { className: 'Nursery', section: 'A', subject: 'Rhymes & Phonics' },
        { className: '1st', section: 'A', subject: 'English' },
      ],
    },
  });

  const staff3 = await prisma.staff.create({
    data: {
      schoolId: school1.id,
      employeeCode: 'EMP-103',
      name: 'Neelam Vishwakarma',
      qualification: 'M.Sc. Physics, B.Ed',
      designation: 'TGT Science',
      department: 'ACADEMIC',
      category: 'TEACHER',
      phone: '+91 98261 55432',
      email: 'neelam@campusnoa.edu.in',
      dateOfBirth: '1993-02-08',
      dateOfJoining: '2022-04-01',
      address: 'Saket Nagar, Bhopal',
      assignedClasses: [
        { className: '6th', section: 'A', subject: 'Science' },
        { className: '10th', section: 'A', subject: 'Science' },
      ],
    },
  });

  await prisma.staff.create({
    data: {
      schoolId: school2.id,
      employeeCode: 'IND-201',
      name: 'Vikramaditya Joshi',
      qualification: 'M.A., B.Ed',
      designation: 'Academic Coordinator (Nursery - 10th)',
      department: 'ACADEMIC',
      category: 'TEACHER',
      phone: '+91 98272 11009',
      email: 'vikram@indore.campusnoa.edu.in',
      dateOfBirth: '1986-08-19',
      dateOfJoining: '2020-06-01',
      address: 'Scheme 78, Indore',
    },
  });

  // Link Teacher User Account
  await prisma.user.upsert({
    where: { email: 'diksha.teacher@campusnoa.edu.in' },
    update: {},
    create: {
      email: 'diksha.teacher@campusnoa.edu.in',
      phone: '+91 98930 70156',
      fullName: 'Diksha Tiwari',
      role: 'TEACHER',
      passwordHash: teacherHash,
      schoolId: school1.id,
      staffId: staff1.id,
    },
  });

  // Students across Nursery to 10th Standard
  const s1 = await prisma.student.create({
    data: {
      schoolId: school1.id,
      scholarNo: '232',
      admissionNo: 'CNPS-2026-232',
      rollNo: '1',
      firstName: 'Ram',
      lastName: 'Chaturvedi',
      dateOfBirth: '2022-04-12',
      gender: 'MALE',
      bloodGroup: 'B+',
      house: 'Blue House',
      className: 'Nursery',
      section: 'A',
      fatherName: 'Devendra Chaturvedi',
      fatherMobile: '+91 62606 10520',
      motherName: 'Kavita Chaturvedi',
      motherMobile: '+91 62606 10521',
      address: 'Minal Residency Gate 2, Bhopal',
      rfidCardNo: 'RFID-00232',
      siblingGroupCode: 'SIB-CHATURVEDI',
      medicalAlert: 'Mild Peanut Allergy — Avoid peanut snacks',
      authorizedPickups: [
        { name: 'Devendra Chaturvedi', relation: 'Father', phone: '+91 62606 10520' },
        { name: 'Kavita Chaturvedi', relation: 'Mother', phone: '+91 62606 10521' },
      ],
      transportOpted: true,
      busRouteId: route1.id,
      busStopName: 'New Minal Gate 1',
    },
  });

  const s2 = await prisma.student.create({
    data: {
      schoolId: school1.id,
      scholarNo: '240',
      admissionNo: 'CNPS-2026-240',
      rollNo: '4',
      firstName: 'Deepa',
      lastName: 'Chaturvedi',
      dateOfBirth: '2012-09-25',
      gender: 'FEMALE',
      bloodGroup: 'B+',
      house: 'Green House',
      className: '9th',
      section: 'A',
      fatherName: 'Devendra Chaturvedi',
      fatherMobile: '+91 62606 10520',
      motherName: 'Kavita Chaturvedi',
      address: 'Minal Residency Gate 2, Bhopal',
      rfidCardNo: 'RFID-00240',
      apaarId: '984120334512',
      penNo: '23104891204',
      quotaType: 'SIBLING',
      category: 'GENERAL',
      religion: 'Hindu',
      dpdpConsentStatus: 'GRANTED',
      dpdpConsentDate: new Date().toISOString().slice(0, 10),
      siblingGroupCode: 'SIB-CHATURVEDI',
      transportOpted: true,
      busRouteId: route1.id,
      busStopName: 'New Minal Gate 1',
    },
  });

  const s3 = await prisma.student.create({
    data: {
      schoolId: school1.id,
      scholarNo: '230',
      admissionNo: 'CNPS-2026-230',
      rollNo: '1',
      firstName: 'Aastha',
      lastName: 'Jain',
      dateOfBirth: '2020-11-05',
      gender: 'FEMALE',
      house: 'Red House',
      className: '1st',
      section: 'A',
      fatherName: 'Rakesh Jain',
      fatherMobile: '+91 98931 22334',
      motherName: 'Priya Jain',
      address: 'MP Nagar Zone I, Bhopal',
      rfidCardNo: 'RFID-00230',
      apaarId: '882190441209',
      penNo: '23104891288',
      quotaType: 'RTE',
      category: 'GENERAL',
      religion: 'Jain',
      dpdpConsentStatus: 'GRANTED',
      dpdpConsentDate: new Date().toISOString().slice(0, 10),
      transportOpted: true,
      busRouteId: route2.id,
      busStopName: '10 No. Market',
    },
  });

  const s4 = await prisma.student.create({
    data: {
      schoolId: school1.id,
      scholarNo: '400',
      admissionNo: 'CNPS-2026-400',
      rollNo: '2',
      firstName: 'Vaibhav',
      lastName: 'Gupta',
      dateOfBirth: '2017-06-18',
      gender: 'MALE',
      house: 'Yellow House',
      className: '4th',
      section: 'A',
      fatherName: 'Manoj Gupta',
      fatherMobile: '+91 94250 77889',
      motherName: 'Sunita Gupta',
      address: 'Arera Colony E-4, Bhopal',
      rfidCardNo: 'RFID-00400',
    },
  });

  const s5 = await prisma.student.create({
    data: {
      schoolId: school1.id,
      scholarNo: '512',
      admissionNo: 'CNPS-2026-512',
      rollNo: '12',
      firstName: 'Ananya',
      lastName: 'Deshmukh',
      dateOfBirth: '2011-01-20',
      gender: 'FEMALE',
      house: 'Blue House',
      className: '10th',
      section: 'A',
      fatherName: 'Prakash Deshmukh',
      fatherMobile: '+91 99812 34567',
      motherName: 'Shalini Deshmukh',
      address: 'Shahpura Sector B, Bhopal',
      rfidCardNo: 'RFID-00512',
    },
  });

  const s6 = await prisma.student.create({
    data: {
      schoolId: school1.id,
      scholarNo: '525',
      admissionNo: 'CNPS-2026-525',
      rollNo: '6',
      firstName: 'Reyansh',
      lastName: 'Patel',
      dateOfBirth: '2015-07-14',
      gender: 'MALE',
      house: 'Green House',
      className: '6th',
      section: 'A',
      fatherName: 'Harish Patel',
      fatherMobile: '+91 98260 55110',
      motherName: 'Nandini Patel',
      address: 'Kolar Road, Bhopal',
      rfidCardNo: 'RFID-00525',
    },
  });

  const indS1 = await prisma.student.create({
    data: {
      schoolId: school2.id,
      scholarNo: '1001',
      admissionNo: 'CNIA-2026-1001',
      rollNo: '1',
      firstName: 'Kabir',
      lastName: 'Malhotra',
      dateOfBirth: '2014-03-10',
      gender: 'MALE',
      house: 'Emerald',
      className: '7th',
      section: 'A',
      fatherName: 'Sandeep Malhotra',
      fatherMobile: '+91 98270 12345',
      motherName: 'Neha Malhotra',
      address: 'Vijay Nagar, Indore',
    },
  });

  // Link Student & Parent Accounts (s2 Deepa = Student; Devendra Chaturvedi = Parent of Ram & Deepa)
  await prisma.user.upsert({
    where: { email: 'deepa.student@campusnoa.edu.in' },
    update: {},
    create: {
      email: 'deepa.student@campusnoa.edu.in',
      phone: '+91 62606 10520',
      fullName: 'Deepa Chaturvedi',
      role: 'STUDENT',
      passwordHash: studentHash,
      schoolId: school1.id,
      studentId: s2.id,
    },
  });

  await prisma.user.upsert({
    where: { email: 'devendra.parent@campusnoa.edu.in' },
    update: {},
    create: {
      email: 'devendra.parent@campusnoa.edu.in',
      phone: '+91 62606 10520',
      fullName: 'Devendra Chaturvedi',
      role: 'PARENT',
      passwordHash: parentHash,
      schoolId: school1.id,
      studentId: s1.id,
    },
  });

  const today = new Date().toISOString().slice(0, 10);

  await prisma.studentAttendance.createMany({
    data: [
      { schoolId: school1.id, studentId: s1.id, date: today, status: 'PRESENT', markedVia: 'RFID', markedByName: 'RFID Gate 1', smsSent: true },
      { schoolId: school1.id, studentId: s2.id, date: today, status: 'PRESENT', markedVia: 'MANUAL', markedByName: 'Diksha Tiwari', smsSent: true },
      { schoolId: school1.id, studentId: s3.id, date: today, status: 'PRESENT', markedVia: 'QR', markedByName: 'Sapna Singh', smsSent: true },
      { schoolId: school1.id, studentId: s4.id, date: today, status: 'ABSENT', markedVia: 'MANUAL', markedByName: 'Diksha Tiwari', smsSent: true, remark: 'Medical leave' },
      { schoolId: school1.id, studentId: s5.id, date: today, status: 'PRESENT', markedVia: 'RFID', markedByName: 'RFID Gate 1', smsSent: false },
      { schoolId: school1.id, studentId: s6.id, date: today, status: 'PRESENT', markedVia: 'MANUAL', markedByName: 'Neelam Vishwakarma', smsSent: true },
      { schoolId: school2.id, studentId: indS1.id, date: today, status: 'PRESENT', markedVia: 'MANUAL', markedByName: 'Vikramaditya Joshi', smsSent: true },
      ...[1, 2, 3, 4, 5].flatMap((offset) => {
        const d = new Date(Date.now() - offset * 86400000).toISOString().slice(0, 10);
        return [
          { schoolId: school1.id, studentId: s1.id, date: d, status: offset === 3 ? 'LEAVE' as const : 'PRESENT' as const, markedVia: 'MANUAL' as const, markedByName: 'Sapna Singh', smsSent: true },
          { schoolId: school1.id, studentId: s2.id, date: d, status: offset === 4 ? 'ABSENT' as const : 'PRESENT' as const, markedVia: 'RFID' as const, markedByName: 'RFID Gate 1', smsSent: true },
        ];
      }),
    ],
  });

  await prisma.rfidAttendanceLog.createMany({
    data: [
      { schoolId: school1.id, studentId: s1.id, rfidCardNo: 'RFID-00232', date: today, inTime: '08:14:22', status: 'LOGGED' },
      { schoolId: school1.id, studentId: s2.id, rfidCardNo: 'RFID-00240', date: today, inTime: '08:05:11', outTime: '02:15:04', status: 'LOGGED' },
      { schoolId: school1.id, studentId: s5.id, rfidCardNo: 'RFID-00512', date: today, inTime: '08:09:45', status: 'LOGGED' },
    ],
  });

  await prisma.dailyActivityLog.createMany({
    data: [
      {
        schoolId: school1.id,
        studentId: s1.id,
        date: today,
        activityType: 'Nails & Uniform Check',
        activityPoint: 'Clean & Neat',
        remark: 'Proper winter uniform and trimmed nails.',
        recordedBy: 'Sapna Singh',
      },
      {
        schoolId: school1.id,
        studentId: s1.id,
        date: today,
        activityType: 'Tiffin & Meal Check',
        activityPoint: 'Finished Lunch',
        remark: 'Finished fruit & chapati tiffin.',
        recordedBy: 'Sapna Singh',
      },
      {
        schoolId: school1.id,
        studentId: s2.id,
        date: today,
        activityType: 'Lab & Practical Participation',
        activityPoint: 'Completed Experiment',
        remark: 'Submitted Linear Equations graph sheet and Science practical notebook.',
        recordedBy: 'Diksha Tiwari',
      },
      {
        schoolId: school1.id,
        studentId: s2.id,
        date: today,
        activityType: 'Uniform & ID Card Check',
        activityPoint: 'Clean & Neat',
        remark: 'Wearing house badge and smart RFID ID card.',
        recordedBy: 'Diksha Tiwari',
      },
    ],
  });

  await prisma.staffAttendance.createMany({
    data: [
      {
        schoolId: school1.id,
        staffId: staff1.id,
        date: today,
        inTime: '07:55:10',
        checkInLat: 23.2599,
        checkInLng: 77.4126,
        checkInDistanceMeters: 18,
        isWithinGeofence: true,
        verificationStatus: 'VERIFIED',
      },
      {
        schoolId: school1.id,
        staffId: staff2.id,
        date: today,
        inTime: '08:05:40',
        checkInLat: 23.2602,
        checkInLng: 77.4129,
        checkInDistanceMeters: 42,
        isWithinGeofence: true,
        verificationStatus: 'VERIFIED',
        lateMinutes: 5,
      },
    ],
  });

  await prisma.staffAudit.createMany({
    data: [
      {
        schoolId: school1.id,
        staffId: staff1.id,
        department: 'ACADEMIC',
        className: '9th',
        subjectOrTaskName: 'Linear Equations & Coordinate Geometry',
        inspectionDate: today,
        auditorName: 'Meenakshi Verma',
        ratingPercentage: 94,
        observationFeedback: 'Structured board explanation and clear student doubt resolution.',
      },
      {
        schoolId: school1.id,
        staffId: staff2.id,
        department: 'ACADEMIC',
        className: 'Nursery',
        subjectOrTaskName: 'Phonics & Classroom Hygiene Check',
        inspectionDate: today,
        auditorName: 'Meenakshi Verma',
        ratingPercentage: 90,
        observationFeedback: 'Attentive supervision and organized flashcard routine.',
      },
    ],
  });

  // Fee Structures across Pre-Primary, Primary & Middle/Secondary
  await prisma.feeStructure.createMany({
    data: [
      {
        schoolId: school1.id,
        className: 'Nursery',
        session: '2026-2027',
        installmentName: 'Pre-Primary Annual Package',
        dueDate: '2026-09-30',
        totalFee: 14000,
        heads: [
          { name: 'Tuition Fee', amount: 8500 },
          { name: 'Activity & Play Kit', amount: 3000 },
          { name: 'Registration & Admission', amount: 2500 },
        ],
      },
      {
        schoolId: school1.id,
        className: '4th',
        session: '2026-2027',
        installmentName: 'Primary Annual Package',
        dueDate: '2026-09-30',
        totalFee: 18000,
        heads: [
          { name: 'Tuition Fee', amount: 12000 },
          { name: 'Computer & Reading Lab', amount: 3000 },
          { name: 'Sports & Annual Event', amount: 3000 },
        ],
      },
      {
        schoolId: school1.id,
        className: '9th',
        session: '2026-2027',
        installmentName: 'Secondary Annual Package',
        dueDate: '2026-09-30',
        totalFee: 24000,
        heads: [
          { name: 'Tuition Fee', amount: 16500 },
          { name: 'Science & IT Practicals', amount: 4500 },
          { name: 'Exam & Library Fee', amount: 3000 },
        ],
      },
      {
        schoolId: school1.id,
        className: '10th',
        session: '2026-2027',
        installmentName: 'Board Session Package',
        dueDate: '2026-09-30',
        totalFee: 26000,
        heads: [
          { name: 'Tuition Fee', amount: 18000 },
          { name: 'Science & IT Practicals', amount: 4500 },
          { name: 'CBSE Board Registration & Pre-Board', amount: 3500 },
        ],
      },
    ],
  });

  await prisma.schoolCounter.createMany({
    data: [
      { schoolId: school1.id, counterKey: 'FEE_RECEIPT', lastValue: 4 },
      { schoolId: school1.id, counterKey: 'CERTIFICATE', lastValue: 1 },
      { schoolId: school1.id, counterKey: 'VISITOR_PASS', lastValue: 1 },
    ],
  });

  await prisma.feePayment.createMany({
    data: [
      {
        schoolId: school1.id,
        studentId: s1.id,
        receiptNo: 'RCPT-2026-0001',
        installment: 'Q1 Tuition',
        amount: 4000,
        lateFee: 0,
        netPaidAmount: 4000,
        paymentMode: 'UPI',
        transactionId: 'UPI893412098',
        paymentDate: '2026-07-15',
      },
      {
        schoolId: school1.id,
        studentId: s2.id,
        receiptNo: 'RCPT-2026-0002',
        installment: 'Term 1 Package',
        amount: 14000,
        lateFee: 0,
        netPaidAmount: 14000,
        paymentMode: 'ONLINE',
        transactionId: 'RZP_Q998812',
        paymentDate: '2026-08-10',
      },
      {
        schoolId: school1.id,
        studentId: s3.id,
        receiptNo: 'RCPT-2026-0003',
        installment: 'Term 1 Tuition',
        amount: 9500,
        lateFee: 150,
        netPaidAmount: 9650,
        paymentMode: 'CASH',
        paymentDate: '2026-09-05',
      },
      {
        schoolId: school1.id,
        studentId: s5.id,
        receiptNo: 'RCPT-2026-0004',
        installment: 'Full Board Package',
        amount: 26000,
        lateFee: 0,
        netPaidAmount: 26000,
        paymentMode: 'ONLINE',
        transactionId: 'RZP_K112233',
        paymentDate: '2026-10-12',
      },
    ],
  });

  await prisma.homework.createMany({
    data: [
      {
        schoolId: school1.id,
        className: 'Nursery',
        section: 'A',
        subject: 'Rhymes & Phonics',
        title: 'Alphabet A-Z Recognition & Colouring',
        description: 'Trace letters A to F and colour the apple drawing in your English workbook.',
        assignDate: today,
        dueDate: '2026-12-09',
        pushNotification: true,
        smsNotification: true,
        createdById: staff2.id,
      },
      {
        schoolId: school1.id,
        className: '9th',
        section: 'A',
        subject: 'Mathematics',
        title: 'Linear Equations in Two Variables — Ex 4.2',
        description: 'Solve Q1 to Q8 with graph plotting in your Mathematics register.',
        assignDate: today,
        dueDate: '2026-12-10',
        pushNotification: true,
        smsNotification: false,
        createdById: staff1.id,
      },
      {
        schoolId: school1.id,
        className: '10th',
        section: 'A',
        subject: 'Computer Applications',
        title: 'HTML Forms & CSS Grid Practice',
        description: 'Complete Lab Assignment 5 and submit screenshot or notebook printout.',
        assignDate: today,
        dueDate: '2026-12-10',
        pushNotification: true,
        smsNotification: false,
        createdById: staff1.id,
      },
    ],
  });

  await prisma.classWorkLog.createMany({
    data: [
      {
        schoolId: school1.id,
        className: '9th',
        section: 'A',
        subject: 'Mathematics',
        date: today,
        topicTaught: 'Graphical Solutions of Linear Equations',
        activity: 'Solved 4 NCERT examples on board with student practice.',
        teacherName: 'Diksha Tiwari',
      },
      {
        schoolId: school1.id,
        className: '4th',
        section: 'A',
        subject: 'Mathematics',
        date: today,
        topicTaught: 'Fractions & Equivalent Fractions',
        activity: 'Paper-strip folding fraction demonstration.',
        teacherName: 'Diksha Tiwari',
      },
    ],
  });

  await prisma.previousYearPaper.createMany({
    data: [
      {
        schoolId: school1.id,
        className: '10th',
        subject: 'Mathematics',
        year: '2025-2026',
        examType: 'CBSE Sample Board Paper',
        fileUrl: '/samples/class10-maths-sample-2025.pdf',
      },
      {
        schoolId: school1.id,
        className: '9th',
        subject: 'Mathematics',
        year: '2025-2026',
        examType: 'Annual Exam',
        fileUrl: '/samples/class9-maths-annual-2025.pdf',
      },
    ],
  });

  await prisma.lessonPlan.create({
    data: {
      schoolId: school1.id,
      staffId: staff1.id,
      className: '9th',
      section: 'A',
      subject: 'Mathematics',
      startDate: today,
      endDate: '2026-12-12',
      noOfPeriods: 5,
      topic: 'Linear Equations & Coordinate Plane',
      description: 'Plotting solutions, slope intuition, and NCERT exemplar word problems.',
      status: 'IN_PROGRESS',
    },
  });

  await prisma.teacherDiary.create({
    data: {
      schoolId: school1.id,
      staffId: staff1.id,
      date: today,
      className: '9th',
      section: 'A',
      subject: 'Mathematics',
      periodsDone: 2,
      topicsCovered: 'Exercise 4.1 & 4.2 graph plotting.',
      status: 'PENDING',
    },
  });

  await prisma.timetableSlot.createMany({
    data: [
      { schoolId: school1.id, className: '9th', section: 'A', day: 'MONDAY', periodNumber: 1, startTime: '08:30 AM', endTime: '09:10 AM', subject: 'Mathematics', teacherName: 'Diksha Tiwari', room: '204' },
      { schoolId: school1.id, className: '9th', section: 'A', day: 'MONDAY', periodNumber: 2, startTime: '09:10 AM', endTime: '09:50 AM', subject: 'Science', teacherName: 'Neelam Vishwakarma', room: '204' },
      { schoolId: school1.id, className: '9th', section: 'A', day: 'MONDAY', periodNumber: 3, startTime: '10:05 AM', endTime: '10:45 AM', subject: 'Computer Applications', teacherName: 'Diksha Tiwari', room: 'Lab 1' },
      { schoolId: school1.id, className: '9th', section: 'A', day: 'MONDAY', periodNumber: 4, startTime: '10:45 AM', endTime: '11:25 AM', subject: 'English', teacherName: 'Sapna Singh', room: '204' },
      { schoolId: school1.id, className: '4th', section: 'A', day: 'MONDAY', periodNumber: 2, startTime: '09:10 AM', endTime: '09:50 AM', subject: 'Mathematics', teacherName: 'Diksha Tiwari', room: '105' },
      { schoolId: school1.id, className: 'Nursery', section: 'A', day: 'MONDAY', periodNumber: 1, startTime: '09:00 AM', endTime: '09:40 AM', subject: 'Rhymes & Phonics', teacherName: 'Sapna Singh', room: 'G-01' },
    ],
  });

  await prisma.onlineExam.create({
    data: {
      schoolId: school1.id,
      title: 'Class 9th Mathematics Unit Test — Linear Equations',
      className: '9th',
      subject: 'Mathematics',
      chapter: 'Chapter 4',
      date: '2026-12-12',
      startTime: '11:00 AM',
      endTime: '11:30 AM',
      durationMinutes: 30,
      totalMarks: 20,
      questions: [
        {
          id: 'q1',
          question: 'How many solutions does the linear equation 2x + y = 7 have?',
          options: ['Unique solution', 'Two solutions', 'Infinitely many solutions', 'No solution'],
          correctOptionIndex: 2,
          marks: 10,
        },
        {
          id: 'q2',
          question: 'Which point lies on the line x + y = 5?',
          options: ['(1, 2)', '(2, 3)', '(3, 4)', '(0, 4)'],
          correctOptionIndex: 1,
          marks: 10,
        },
      ],
    },
  });

  await prisma.progressCard.create({
    data: {
      schoolId: school1.id,
      studentId: s2.id,
      examName: 'Half Yearly Exam',
      session: '2026-2027',
      subjects: [
        { subject: 'English', maxMarks: 100, theoryMarks: 74, internalMarks: 18, marksObtained: 92, grade: 'A+' },
        { subject: 'Hindi', maxMarks: 100, theoryMarks: 70, internalMarks: 18, marksObtained: 88, grade: 'A' },
        { subject: 'Mathematics', maxMarks: 100, theoryMarks: 76, internalMarks: 19, marksObtained: 95, grade: 'A+' },
        { subject: 'Science', maxMarks: 100, theoryMarks: 73, internalMarks: 18, marksObtained: 91, grade: 'A+' },
        { subject: 'Social Science', maxMarks: 100, theoryMarks: 71, internalMarks: 18, marksObtained: 89, grade: 'A' },
      ],
      coScholastic: [
        { trait: 'Neatness & Uniform', grade: 'A+' },
        { trait: 'Punctuality', grade: 'A' },
        { trait: 'Reading & Expression', grade: 'A+' },
        { trait: 'Classroom Conduct', grade: 'A+' },
      ],
      totalMarks: 500,
      obtainedMarks: 455,
      percentage: 91.0,
      overallGrade: 'A+',
      attendanceDays: 108,
      totalWorkingDays: 112,
      teacherRemarks: 'Strong analytical accuracy and consistent class preparation.',
      publishedDate: today,
    },
  });

  await prisma.circular.createMany({
    data: [
      {
        schoolId: school1.id,
        title: 'Parent-Teacher Meeting (PTM) — Nursery to 10th Std',
        date: today,
        targetClass: 'All',
        content: 'Parents are requested to attend the Term-1 PTM this Saturday from 09:30 AM to 01:00 PM to review progress cards and attendance.',
        smsNotification: true,
        requiresAck: true,
      },
      {
        schoolId: school1.id,
        title: 'Class 9th & 10th Winter Science Exhibition Consent',
        date: today,
        targetClass: '9th',
        content: 'Please confirm participation consent for the Inter-School Science Model Exhibition scheduled on 19th December.',
        smsNotification: false,
        requiresAck: true,
      },
    ],
  });

  await prisma.liveClass.create({
    data: {
      schoolId: school1.id,
      className: '9th',
      section: 'A',
      subject: 'Mathematics',
      instructorId: staff1.id,
      title: 'Coordinate Geometry Doubt Session',
      startDate: today,
      startTime: '04:00 PM',
      endDate: today,
      endTime: '04:45 PM',
      meetingLink: 'https://meet.google.com/campusnoa-math9',
      platform: 'GOOGLE_MEET',
      status: 'LIVE',
    },
  });

  await prisma.foodMenuItem.createMany({
    data: [
      { schoolId: school1.id, day: 'Monday', breakfast: 'Vegetable Poha & Milk', lunch: 'Dal, Rice, Roti & Aloo Gobhi', snack: 'Banana' },
      { schoolId: school1.id, day: 'Tuesday', breakfast: 'Idli & Mild Sambar', lunch: 'Rajma Chawal & Cucumber', snack: 'Apple Slices' },
      { schoolId: school1.id, day: 'Wednesday', breakfast: 'Suji Upma & Milk', lunch: 'Paneer Matar, Paratha & Salad', snack: 'Roasted Makhana' },
    ],
  });

  await prisma.leaveRequest.create({
    data: {
      schoolId: school1.id,
      studentId: s4.id,
      applicantName: 'Vaibhav Gupta',
      applicantRole: 'STUDENT',
      startDate: today,
      endDate: '2026-12-08',
      reason: 'Doctor advised 2 days rest due to seasonal fever.',
      status: 'PENDING',
    },
  });

  await prisma.gatePass.create({
    data: {
      schoolId: school1.id,
      studentId: s1.id,
      relationWithStudent: 'Father',
      accompaniedBy: 'Devendra Chaturvedi',
      reason: 'Dental checkup appointment',
      pickupDate: today,
      pickupTime: '12:15 PM',
      pickupPin: '4821',
      status: 'PENDING',
    },
  });

  await prisma.certificateRequest.create({
    data: {
      schoolId: school1.id,
      studentId: s2.id,
      certificateType: 'Bonafide',
      occasion: 'Scholarship Application',
      remark: 'Required for state merit scholarship verification',
      status: 'APPLIED',
      appliedDate: today,
    },
  });

  await prisma.ptmSlot.createMany({
    data: [
      { schoolId: school1.id, teacherId: staff1.id, teacherName: 'Diksha Tiwari', date: '2026-12-12', startTime: '09:30 AM', endTime: '09:40 AM' },
      { schoolId: school1.id, teacherId: staff1.id, teacherName: 'Diksha Tiwari', date: '2026-12-12', startTime: '09:40 AM', endTime: '09:50 AM' },
      { schoolId: school1.id, teacherId: staff2.id, teacherName: 'Sapna Singh', date: '2026-12-12', startTime: '10:00 AM', endTime: '10:10 AM' },
    ],
  });

  await prisma.busBoardingLog.create({
    data: {
      schoolId: school1.id,
      busRouteId: route1.id,
      studentId: s1.id,
      date: today,
      tripType: 'PICKUP',
      action: 'BOARDED',
      stopName: 'New Minal Gate 1',
    },
  });

  await prisma.lostAndFoundItem.create({
    data: {
      schoolId: school1.id,
      itemName: 'Blue Steel Water Bottle',
      foundWhere: 'Near Nursery Corridor',
      foundDate: today,
      description: '500ml stainless bottle with yellow cap.',
      status: 'UNCLAIMED',
    },
  });

  await prisma.admissionInquiry.create({
    data: {
      schoolId: school1.id,
      childName: 'Aarav Kulkarni',
      targetClass: '1st',
      parentName: 'Nitin Kulkarni',
      parentPhone: '+91 98260 33445',
      source: 'Website',
      followUpDate: '2026-12-09',
      status: 'VISITED',
      notes: 'Visited campus for Class 1st admission.',
    },
  });

  await prisma.staffLeaveRequest.create({
    data: {
      schoolId: school1.id,
      staffId: staff2.id,
      staffName: 'Sapna Singh',
      leaveType: 'CASUAL',
      startDate: '2026-12-14',
      endDate: '2026-12-14',
      reason: 'Family function',
      status: 'PENDING',
    },
  });

  await prisma.visitorLog.create({
    data: {
      schoolId: school1.id,
      visitorName: 'Nitin Kulkarni',
      phone: '+91 98260 33445',
      purpose: 'Admission Inquiry',
      meetingWith: 'Meenakshi Verma',
      date: today,
      inTime: '10:15',
      passNo: 'VIS-2026-0001',
    },
  });

  await prisma.inventoryItem.createMany({
    data: [
      { schoolId: school1.id, name: 'A4 Exam Answer Sheets (Bundle)', category: 'Stationery', quantity: 45, unit: 'bundles', minStock: 15 },
      { schoolId: school1.id, name: 'Whiteboard Markers (Box)', category: 'Classroom', quantity: 8, unit: 'boxes', minStock: 10 },
    ],
  });

  await prisma.academicCalendarEvent.createMany({
    data: [
      { schoolId: school1.id, title: 'Annual Sports & Science Day', startDate: '2026-12-18', endDate: '2026-12-19', type: 'EVENT', description: 'Events for Nursery to 10th Standard' },
      { schoolId: school1.id, title: 'Winter Vacation', startDate: '2026-12-25', endDate: '2027-01-03', type: 'VACATION', description: 'School closed for winter break' },
    ],
  });

  await prisma.feedback.create({
    data: {
      schoolId: school1.id,
      submittedBy: 'Devendra Chaturvedi (Father of Ram, Nursery-A)',
      feedbackType: 'Suggestion',
      departmentType: 'Transport',
      message: 'Please send SMS alert 5 minutes prior to Bus R-01 arrival at New Minal Gate 1.',
      status: 'PENDING',
    },
  });

  await prisma.genericMaster.createMany({
    data: [
      { schoolId: school1.id, masterType: 'RELIGION', name: 'Hindu', code: 'HIN' },
      { schoolId: school1.id, masterType: 'RELIGION', name: 'Muslim', code: 'MUS' },
      { schoolId: school1.id, masterType: 'RELIGION', name: 'Christian', code: 'CHR' },
      { schoolId: school1.id, masterType: 'RELIGION', name: 'Sikh', code: 'SIK' },
      { schoolId: school1.id, masterType: 'RELIGION', name: 'Jain', code: 'JAI' },
      { schoolId: school1.id, masterType: 'CATEGORY', name: 'GENERAL', code: 'GEN' },
      { schoolId: school1.id, masterType: 'CATEGORY', name: 'OBC', code: 'OBC' },
      { schoolId: school1.id, masterType: 'CATEGORY', name: 'SC', code: 'SC' },
      { schoolId: school1.id, masterType: 'CATEGORY', name: 'ST', code: 'ST' },
      { schoolId: school1.id, masterType: 'HOUSE', name: 'Blue House', code: 'BLU' },
      { schoolId: school1.id, masterType: 'HOUSE', name: 'Red House', code: 'RED' },
      { schoolId: school1.id, masterType: 'HOUSE', name: 'Green House', code: 'GRN' },
      { schoolId: school1.id, masterType: 'HOUSE', name: 'Yellow House', code: 'YLW' },
      { schoolId: school1.id, masterType: 'BLOOD_GROUP', name: 'O+', code: 'O+' },
      { schoolId: school1.id, masterType: 'BLOOD_GROUP', name: 'A+', code: 'A+' },
      { schoolId: school1.id, masterType: 'BLOOD_GROUP', name: 'B+', code: 'B+' },
      { schoolId: school1.id, masterType: 'BLOOD_GROUP', name: 'AB+', code: 'AB+' },
    ],
  });

  await prisma.holiday.createMany({
    data: [
      { schoolId: school1.id, date: '2026-12-25', title: 'Christmas Day', type: 'PUBLIC' },
      { schoolId: school1.id, date: '2027-01-26', title: 'Republic Day', type: 'NATIONAL' },
    ],
  });

  await prisma.feeConcession.create({
    data: {
      schoolId: school1.id,
      studentId: s2.id,
      headName: 'Tuition Fee',
      discountType: 'FIXED',
      amount: 1500,
      reason: 'Sibling Concession (Chaturvedi Family)',
      approvedBy: 'Meenakshi Verma',
    },
  });

  await prisma.expenseVoucher.create({
    data: {
      schoolId: school1.id,
      voucherNo: 'EXP-2026-0001',
      date: today,
      category: 'Bus Fuel & Maintenance',
      paidTo: 'IndianOil Minal Pump',
      amount: 4200,
      paymentMode: 'UPI',
      description: 'Diesel refill for Bus R-01',
    },
  });

  await prisma.dpdpDataRequest.create({
    data: {
      schoolId: school1.id,
      studentId: s2.id,
      requestedBy: 'Devendra Chaturvedi',
      requestType: 'EXPORT',
      details: 'Requested annual attendance and assessment dossier copy under DPDP consent.',
      status: 'RESOLVED',
      resolvedAt: new Date(),
    },
  });

  await prisma.vehicleLog.create({
    data: {
      schoolId: school1.id,
      busRouteId: route1.id,
      logType: 'DIESEL',
      date: today,
      amount: 4200,
      liters: 45,
      odometerKm: 48210,
      notes: 'Full tank diesel refill',
    },
  });

  await prisma.libraryBook.createMany({
    data: [
      { schoolId: school1.id, accessionNo: 'LIB-1001', title: 'NCERT Mathematics Class 9', author: 'NCERT', category: 'Textbooks', totalCopies: 12, availableCopies: 11 },
      { schoolId: school1.id, accessionNo: 'LIB-1002', title: 'Panchatantra Illustrated Stories', author: 'Vishnu Sharma', category: 'Storybooks', totalCopies: 8, availableCopies: 8 },
    ],
  });

  await prisma.frontOfficeLog.create({
    data: {
      schoolId: school1.id,
      logType: 'CALL',
      date: today,
      personName: 'Mrs. Sunita Patel',
      phone: '+91 98260 44112',
      subject: 'Admission enquiry for Class 3rd transport availability',
      status: 'OPEN',
    },
  });

  console.log('Nursery to 10th ERP seed completed.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
