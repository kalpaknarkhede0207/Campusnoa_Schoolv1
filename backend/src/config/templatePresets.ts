export interface ModuleCatalogItem {
  key: string;
  label: string;
  description: string;
  category: 'Core' | 'Academics' | 'Finance' | 'Campus' | 'Portals & AI';
  defaultEnabled: boolean;
}

export const MODULE_CATALOG: ModuleCatalogItem[] = [
  { key: 'admissions', label: 'Admissions CRM', description: 'Enquiries, follow-ups, admission form & conversion.', category: 'Core', defaultEnabled: true },
  { key: 'students', label: 'Student Directory', description: 'Student profiles, sibling groups, promotion & TC register.', category: 'Core', defaultEnabled: true },
  { key: 'staff', label: 'Staff, Leaves & Payroll', description: 'Employee directory, leave quotas, salary & audits.', category: 'Core', defaultEnabled: true },
  { key: 'attendance', label: 'Attendance & Hygiene', description: 'Daily roll call, RFID logs, holidays & daily activity.', category: 'Core', defaultEnabled: true },
  { key: 'academics', label: 'Homework, Diary & Proxy', description: 'Classwork, syllabus, lesson plans, notes & substitutions.', category: 'Academics', defaultEnabled: true },
  { key: 'exams', label: 'Timetable, Exams & Cards', description: 'Schedules, admit cards, seating rooms, broadsheets & marks.', category: 'Academics', defaultEnabled: true },
  { key: 'hpc', label: 'NEP 2020 Holistic Progress Card', description: 'Competency-based HPC evaluations for Nursery–8th.', category: 'Academics', defaultEnabled: true },
  { key: 'fees', label: 'Fees & Receipts', description: 'Fee structures, dues ledger, demand bills & receipts.', category: 'Finance', defaultEnabled: true },
  { key: 'accounting', label: 'Double-Entry Accounting & Tally', description: 'Dainikee, cashbook, vouchers, cheques & Tally XML export.', category: 'Finance', defaultEnabled: true },
  { key: 'communication', label: 'Circulars & Inbox', description: 'Announcements, newsletters, feedback & messaging.', category: 'Campus', defaultEnabled: true },
  { key: 'campusLife', label: 'Events, Calendar & Food Menu', description: 'School calendar, public gallery & meal menu.', category: 'Campus', defaultEnabled: true },
  { key: 'liveClasses', label: 'Live Classes', description: 'Online class links and live schedule management.', category: 'Campus', defaultEnabled: true },
  { key: 'transport', label: 'Gate Desk, Certs & Bus', description: 'Bus routes, diesel/service logs, gate passes & certificates.', category: 'Campus', defaultEnabled: true },
  { key: 'frontOffice', label: 'Visitors & Lost-Found', description: 'Reception visitor register and lost/found logs.', category: 'Campus', defaultEnabled: true },
  { key: 'discipline', label: 'Behavior, Merits & House Points', description: 'Merits (+), incidents (−), House Points leaderboard & 3-strike escalation.', category: 'Core', defaultEnabled: true },
  { key: 'inventory', label: 'Store & Indents', description: 'Stock items, purchase indents & consumption logs.', category: 'Campus', defaultEnabled: true },
  { key: 'library', label: 'Library Management', description: 'Book catalog, issue/return desk & overdue tracking.', category: 'Campus', defaultEnabled: true },
  { key: 'compliance', label: 'Compliance & Registers', description: 'APAAR, UDISE+ export, board lists & DPDP logs.', category: 'Core', defaultEnabled: true },
  { key: 'eventPhotos', label: 'Private Child-Only Event Photos', description: 'Teachers tag students so parents see only their own child.', category: 'Portals & AI', defaultEnabled: true },
  { key: 'aiTools', label: 'AI Helpers & Quick Commands', description: 'Smart circular drafting, quick actions & parent assistant.', category: 'Portals & AI', defaultEnabled: true },
];

export const COLOR_PRESETS = [
  {
    id: 'CAMPUSNOA_NAVY',
    name: 'CampusNoa Navy & Teal',
    description: 'Default flagship SaaS palette',
    primaryColor: '#06285B',
    secondaryColor: '#009B72',
    accentColor: '#0066CC',
    sidebarColor: '#06285B',
  },
  {
    id: 'ROYAL_MAROON',
    name: 'Royal Maroon & Gold',
    description: 'Heritage & convent schools',
    primaryColor: '#5B1A18',
    secondaryColor: '#C28E2C',
    accentColor: '#8B2635',
    sidebarColor: '#4A1413',
  },
  {
    id: 'FOREST_GREEN',
    name: 'Forest Green & Emerald',
    description: 'Modern & eco CBSE schools',
    primaryColor: '#0F4C3A',
    secondaryColor: '#10B981',
    accentColor: '#047857',
    sidebarColor: '#0B3A2C',
  },
  {
    id: 'CLASSIC_SLATE',
    name: 'Classic Slate & Indigo',
    description: 'Minimal executive look',
    primaryColor: '#1E293B',
    secondaryColor: '#4F46E5',
    accentColor: '#2563EB',
    sidebarColor: '#0F172A',
  },
  {
    id: 'DEEP_TEAL',
    name: 'Deep Teal & Amber',
    description: 'Warm approachable primary school look',
    primaryColor: '#134E4A',
    secondaryColor: '#D97706',
    accentColor: '#0D9488',
    sidebarColor: '#0D3B38',
  },
];

export type EnabledModulesMap = Record<string, boolean>;

export function buildModulesMap(overrides: Partial<EnabledModulesMap> = {}): EnabledModulesMap {
  const map: EnabledModulesMap = {};
  for (const m of MODULE_CATALOG) {
    map[m.key] = overrides[m.key] !== undefined ? Boolean(overrides[m.key]) : m.defaultEnabled;
  }
  return map;
}

export interface TemplatePresetDef {
  id: 'PRE_PRIMARY' | 'PRIMARY_K8' | 'FULL_K10' | 'FINANCE_FIRST';
  name: string;
  description: string;
  enabledModules: EnabledModulesMap;
  templateConfig: {
    scholarNoLabel: string;
    receiptPrefix: string;
    footerNote: string;
    showPoweredBy: boolean;
    allowPrincipalAttendanceMarking: boolean;
    enabledClasses: string[];
  };
}

export const TEMPLATE_PRESETS: TemplatePresetDef[] = [
  {
    id: 'FULL_K10',
    name: 'Full K–10 Suite',
    description: 'All modules enabled for complete Nursery–10th operations.',
    enabledModules: buildModulesMap(),
    templateConfig: {
      scholarNoLabel: 'Scholar No.',
      receiptPrefix: 'REC/2026-27/',
      footerNote: 'Thank you for trusting our institution.',
      showPoweredBy: true,
      allowPrincipalAttendanceMarking: false,
      enabledClasses: ['Nursery', 'LKG', 'UKG', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th'],
    },
  },
  {
    id: 'PRIMARY_K8',
    name: 'Primary & Middle (K–8)',
    description: 'Academics, NEP HPC, fees, attendance, transport & parent photos.',
    enabledModules: buildModulesMap({
      library: false,
      inventory: false,
      liveClasses: false,
    }),
    templateConfig: {
      scholarNoLabel: 'Admission No.',
      receiptPrefix: 'FEE/2026/',
      footerNote: 'Nursery to 8th Standard · NEP 2020 Ready.',
      showPoweredBy: true,
      allowPrincipalAttendanceMarking: false,
      enabledClasses: ['Nursery', 'LKG', 'UKG', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'],
    },
  },
  {
    id: 'PRE_PRIMARY',
    name: 'Pre-Primary & Preschool',
    description: 'Simple setup for Nursery–UKG with attendance, fees & private child photos.',
    enabledModules: buildModulesMap({
      exams: false,
      hpc: false,
      library: false,
      inventory: false,
      liveClasses: false,
      accounting: false,
      compliance: false,
      frontOffice: false,
    }),
    templateConfig: {
      scholarNoLabel: 'Kid ID',
      receiptPrefix: 'PRE/2026/',
      footerNote: 'Joyful Early Learning Campus.',
      showPoweredBy: true,
      allowPrincipalAttendanceMarking: false,
      enabledClasses: ['Nursery', 'LKG', 'UKG'],
    },
  },
  {
    id: 'FINANCE_FIRST',
    name: 'Finance & Accounting First',
    description: 'Focused on students, fee collection, double-entry accounts & Tally export.',
    enabledModules: buildModulesMap({
      academics: false,
      exams: false,
      hpc: false,
      campusLife: false,
      liveClasses: false,
      library: false,
      inventory: false,
      eventPhotos: false,
      frontOffice: false,
    }),
    templateConfig: {
      scholarNoLabel: 'GR No.',
      receiptPrefix: 'ACC/2026-27/',
      footerNote: 'Subject to school trust audit guidelines.',
      showPoweredBy: true,
      allowPrincipalAttendanceMarking: false,
      enabledClasses: ['Nursery', 'LKG', 'UKG', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th'],
    },
  },
];

export function getPresetById(id?: string): TemplatePresetDef {
  return TEMPLATE_PRESETS.find((p) => p.id === id) || TEMPLATE_PRESETS[0];
}

export interface PortalModuleItem {
  key: string;
  label: string;
  route: string;
}

export const PORTAL_MODULES: Record<'TEACHER' | 'PARENT', PortalModuleItem[]> = {
  TEACHER: [
    { key: 'attendance', label: 'Attendance & Care', route: '/teacher/attendance' },
    { key: 'academics', label: 'Homework & Quiz', route: '/teacher/academics' },
    { key: 'exams', label: 'Marks & NEP', route: '/teacher/marks' },
    { key: 'staff', label: 'Leaves & PTM', route: '/teacher/leaves' },
    { key: 'eventPhotos', label: 'Event Photos', route: '/teacher/photos' },
    { key: 'communication', label: 'Circulars & Chat', route: '/teacher/communication' },
  ],
  PARENT: [
    { key: 'attendance', label: 'Attendance & Care', route: '/parent/attendance' },
    { key: 'academics', label: 'Homework & Marks', route: '/parent/academics' },
    { key: 'fees', label: 'Fees & Receipts', route: '/parent/fees' },
    { key: 'requests', label: 'Leaves & Gate PIN', route: '/parent/requests' },
    { key: 'profile', label: 'Profile & Pickups', route: '/parent/profile' },
    { key: 'transport', label: 'Bus & GPS', route: '/parent/transport' },
    { key: 'eventPhotos', label: 'Child Photos', route: '/parent/photos' },
    { key: 'communication', label: 'PTM, Menu & Alerts', route: '/parent/communication' },
  ],
};

export function defaultRoleModuleAccess(): Record<string, Record<string, boolean>> {
  const result: Record<string, Record<string, boolean>> = {};
  for (const [role, items] of Object.entries(PORTAL_MODULES)) {
    result[role] = {};
    for (const item of items) {
      result[role][item.key] = true;
    }
  }
  return result;
}

export interface SubFeatureItem {
  key: string;
  label: string;
  description: string;
  defaultEnabled: boolean;
  kind?: 'tab' | 'policy';
  href?: string;
  schoolModuleKey?: string;
  schoolFeatureKey?: string;
}

export const SUB_FEATURE_CATALOG: Record<string, SubFeatureItem[]> = {
  fees: [
    // Real Tabs (7)
    { key: 'tab_fees_pending', label: 'Pending Fees', description: 'Student dues ledger, WhatsApp reminders & fee counter.', defaultEnabled: true, kind: 'tab', href: '/dashboard/fees' },
    { key: 'tab_fees_structures', label: 'Fee Structures', description: 'Class-wise annual & installment fee setup.', defaultEnabled: true, kind: 'tab', href: '/dashboard/fees/structures' },
    { key: 'tab_fees_receipts', label: 'Payment Receipts', description: 'Official receipt register & UPI verification queue.', defaultEnabled: true, kind: 'tab', href: '/dashboard/fees/receipts' },
    { key: 'tab_fees_demand_bills', label: 'Demand Bills & Follow-up', description: 'Generate demand notices and follow-up lists.', defaultEnabled: true, kind: 'tab', href: '/dashboard/fees/demand-bills' },
    { key: 'tab_fees_accounting', label: 'Accounts & Expenses', description: 'School expenses, vouchers & ledger accounts.', defaultEnabled: true, kind: 'tab', href: '/dashboard/fees/accounting' },
    { key: 'tab_fees_statements', label: 'Statements (Dainikee & Cashbook)', description: 'Daily Dainikee and Cashbook financial statements.', defaultEnabled: true, kind: 'tab', href: '/dashboard/fees/statements' },
    { key: 'tab_fees_reports', label: 'Daybook, Concessions & Tally', description: 'Daybook summaries, fee concessions & Tally XML export.', defaultEnabled: true, kind: 'tab', href: '/dashboard/fees/reports' },
    // Policies & Field Options (9)
    { key: 'allowPrincipalFeeCollection', label: 'Allow Principal to Collect Fees', description: 'Turn ON only if Principal also acts as fee cashier (default: Accountant collects).', defaultEnabled: false, kind: 'policy' },
    { key: 'upiQrPayments', label: 'Dynamic UPI QR Payments', description: 'Show PhonePe / GPay / Paytm / BHIM 2-minute QR inside Parent Portal.', defaultEnabled: true, kind: 'policy' },
    { key: 'whatsappFeeReminders', label: 'WhatsApp Fee Reminders', description: 'Show one-tap WhatsApp reminder buttons on pending fees.', defaultEnabled: true, kind: 'policy' },
    { key: 'whatsappPaymentAck', label: 'WhatsApp Payment Acknowledgement', description: 'Show instant WhatsApp confirmation button after verifying a payment.', defaultEnabled: true, kind: 'policy' },
    { key: 'lateFeeCalculation', label: 'Late Fee Field', description: 'Include late fee input during manual fee collection.', defaultEnabled: true, kind: 'policy' },
    { key: 'gstReceipts', label: 'GST Field on Receipts', description: 'Include GST amount field during fee collection.', defaultEnabled: false, kind: 'policy' },
    { key: 'chequeTracking', label: 'Cheque Clearance Tracking', description: 'Allow cheque payments and Clear/Bounced status actions.', defaultEnabled: true, kind: 'policy' },
    { key: 'feeRefunds', label: 'Fee Refunds', description: 'Allow staff to mark paid receipts as refunded.', defaultEnabled: true, kind: 'policy' },
    { key: 'advanceFees', label: 'Advance Fee Credit', description: 'Allow recording advance payments for upcoming quarters.', defaultEnabled: true, kind: 'policy' },
  ],
  attendance: [
    { key: 'tab_att_register', label: 'Daily Class Register', description: 'Class-wise daily attendance & teacher submission tracker.', defaultEnabled: true, kind: 'tab', href: '/dashboard/attendance' },
    { key: 'tab_att_rfid', label: 'RFID Gate Logs', description: 'Student gate swipe-in/out logs.', defaultEnabled: true, kind: 'tab', href: '/dashboard/attendance/rfid' },
    { key: 'tab_att_daily_activity', label: 'Daily Activity & Hygiene', description: 'Tiffin, nails & uniform check logs.', defaultEnabled: true, kind: 'tab', href: '/dashboard/attendance/daily-activity' },
    { key: 'smsAbsentAlerts', label: 'Send Parent Absent Alert', description: 'Show parent absent alert checkbox on register.', defaultEnabled: true, kind: 'policy' },
  ],
  academics: [
    { key: 'tab_acad_homework', label: 'Homework', description: 'Daily homework assignments per class.', defaultEnabled: true, kind: 'tab', href: '/dashboard/academics' },
    { key: 'tab_acad_classwork', label: 'Class Work', description: 'Topics taught and daily classwork logs.', defaultEnabled: true, kind: 'tab', href: '/dashboard/academics/classwork' },
    { key: 'tab_acad_notes', label: 'Chapter Notes', description: 'Downloadable study notes and worksheets.', defaultEnabled: true, kind: 'tab', href: '/dashboard/academics/notes' },
    { key: 'tab_acad_videos', label: 'Learning Videos', description: 'Curated video lessons for students.', defaultEnabled: true, kind: 'tab', href: '/dashboard/academics/videos' },
    { key: 'tab_acad_syllabus', label: 'Syllabus & Papers', description: 'Term syllabus and question papers.', defaultEnabled: true, kind: 'tab', href: '/dashboard/academics/syllabus' },
    { key: 'tab_acad_lesson_plans', label: 'Lesson Plans', description: 'Weekly/monthly teacher lesson plans.', defaultEnabled: true, kind: 'tab', href: '/dashboard/academics/lesson-plans' },
    { key: 'tab_acad_diary', label: 'Teacher Diary', description: 'Daily teacher diary reviews.', defaultEnabled: true, kind: 'tab', href: '/dashboard/academics/diary' },
    { key: 'tab_acad_substitutions', label: 'Substitute Teachers', description: 'Proxy / substitute period assignment.', defaultEnabled: true, kind: 'tab', href: '/dashboard/academics/substitutions' },
  ],
  exams: [
    { key: 'tab_exams_timetable', label: 'Class Timetable', description: 'Weekly class period schedule.', defaultEnabled: true, kind: 'tab', href: '/dashboard/exams' },
    { key: 'tab_exams_schedules', label: 'Exam Date Sheet', description: 'Term exam schedules & timings.', defaultEnabled: true, kind: 'tab', href: '/dashboard/exams/schedules' },
    { key: 'tab_exams_admit_cards', label: 'Admit Cards & Roll No.', description: 'Hall tickets and roll number slips.', defaultEnabled: true, kind: 'tab', href: '/dashboard/exams/admit-cards' },
    { key: 'tab_exams_rooms', label: 'Exam Rooms & Seating', description: 'Seating plans and room allocations.', defaultEnabled: true, kind: 'tab', href: '/dashboard/exams/rooms' },
    { key: 'tab_exams_broadsheet', label: 'Class Result Sheet', description: 'Consolidated marks broadsheet.', defaultEnabled: true, kind: 'tab', href: '/dashboard/exams/broadsheet' },
    { key: 'tab_exams_hpc', label: 'NEP 2020 HPC', description: 'Holistic Progress Card evaluations.', defaultEnabled: true, kind: 'tab', href: '/dashboard/exams/hpc' },
    { key: 'tab_exams_online', label: 'Online Quizzes', description: 'Browser-based MCQ tests & quizzes.', defaultEnabled: true, kind: 'tab', href: '/dashboard/exams/online' },
    { key: 'tab_exams_progress_cards', label: 'Progress Cards', description: 'Printable term report cards.', defaultEnabled: true, kind: 'tab', href: '/dashboard/exams/progress-cards' },
  ],
  staff: [
    { key: 'tab_staff_directory', label: 'Staff Directory', description: 'Employee list & class-subject allocation.', defaultEnabled: true, kind: 'tab', href: '/dashboard/staff' },
    { key: 'tab_staff_attendance', label: 'Geofence Check-ins', description: 'GPS/geofence staff attendance logs.', defaultEnabled: true, kind: 'tab', href: '/dashboard/staff/attendance' },
    { key: 'tab_staff_audits', label: 'Inspection Audits', description: 'Principal classroom review audits.', defaultEnabled: true, kind: 'tab', href: '/dashboard/staff/audits' },
    { key: 'tab_staff_leaves', label: 'Leaves, Quotas & Gate Pass', description: 'Staff leave requests, quotas & passes.', defaultEnabled: true, kind: 'tab', href: '/dashboard/staff/leaves' },
    { key: 'tab_staff_id_cards', label: 'Staff ID Cards', description: 'Printable staff identity cards.', defaultEnabled: true, kind: 'tab', href: '/dashboard/staff/id-cards' },
    { key: 'tab_staff_payroll', label: 'Payroll', description: 'Monthly salary processing & payslips.', defaultEnabled: true, kind: 'tab', href: '/dashboard/staff/payroll' },
  ],
  transport: [
    { key: 'tab_ops_leaves', label: 'Leave Requests', description: 'Student leave applications desk.', defaultEnabled: true, kind: 'tab', href: '/dashboard/operations' },
    { key: 'tab_ops_gate_passes', label: 'Gate Passes', description: 'Early pickup & visitor gate passes.', defaultEnabled: true, kind: 'tab', href: '/dashboard/operations/gate-passes' },
    { key: 'tab_ops_gate_desk', label: 'Gate PIN Desk', description: '4-digit pickup security PIN verification.', defaultEnabled: true, kind: 'tab', href: '/dashboard/operations/gate-desk' },
    { key: 'tab_ops_certificates', label: 'Certificates', description: 'Bonafide, Character & Study certificates.', defaultEnabled: true, kind: 'tab', href: '/dashboard/operations/certificates' },
    { key: 'tab_ops_tc_register', label: 'TC Register & Alumni', description: 'Transfer Certificates & alumni records.', defaultEnabled: true, kind: 'tab', href: '/dashboard/operations/tc-register' },
    { key: 'tab_ops_transport', label: 'Bus Transport GPS', description: 'Bus routes, drivers & GPS status.', defaultEnabled: true, kind: 'tab', href: '/dashboard/operations/transport' },
    { key: 'tab_ops_downloads', label: 'Downloads', description: 'School forms & downloadable documents.', defaultEnabled: true, kind: 'tab', href: '/dashboard/operations/downloads' },
    { key: 'driverLiveGps', label: 'Driver Live GPS Console', description: 'Allow Driver login & live 10s trip GPS pings.', defaultEnabled: true, kind: 'policy' },
    { key: 'parentLiveBusMap', label: 'Parent Live Bus Map', description: 'Show live OpenStreetMap inside Parent Transport.', defaultEnabled: true, kind: 'policy' },
    { key: 'alumniContactFields', label: 'Alumni Details on TC Register', description: 'Track current college/company, phone & email on TC records.', defaultEnabled: true, kind: 'policy' },
  ],
  campusLife: [
    { key: 'tab_cl_events', label: 'Events & PTM', description: 'School events & PTM slot bookings.', defaultEnabled: true, kind: 'tab', href: '/dashboard/campus-life' },
    { key: 'tab_cl_live_classes', label: 'Live Classes', description: 'Online class links & schedules.', defaultEnabled: true, kind: 'tab', href: '/dashboard/campus-life/live-classes' },
    { key: 'tab_cl_food_menu', label: 'Mid-Day Food Menu', description: 'Weekly school meal plan.', defaultEnabled: true, kind: 'tab', href: '/dashboard/campus-life/food-menu' },
    { key: 'tab_cl_gallery', label: 'Photo Gallery', description: 'Public school campus photo gallery.', defaultEnabled: true, kind: 'tab', href: '/dashboard/campus-life/gallery' },
    { key: 'tab_cl_calendar', label: 'Academic Calendar', description: 'Holidays, exams & annual schedule.', defaultEnabled: true, kind: 'tab', href: '/dashboard/campus-life/calendar' },
    { key: 'ptmWhatsappReminder', label: 'PTM WhatsApp Reminder', description: 'Show 1-tap WhatsApp reminder on booked PTM slots.', defaultEnabled: true, kind: 'policy' },
    { key: 'ptmPostMeetingRemarks', label: 'PTM Post-Meeting Remarks', description: 'Allow teachers to save post-meeting PTM remarks.', defaultEnabled: true, kind: 'policy' },
  ],
  communication: [
    { key: 'tab_comm_circulars', label: 'Circulars', description: 'Official school notices & acknowledgements.', defaultEnabled: true, kind: 'tab', href: '/dashboard/communication' },
    { key: 'tab_comm_newsletters', label: 'Newsletters', description: 'Periodic school newsletters.', defaultEnabled: true, kind: 'tab', href: '/dashboard/communication/newsletters' },
    { key: 'tab_comm_feedback', label: 'Parent Feedback', description: 'Suggestions & complaint inbox.', defaultEnabled: true, kind: 'tab', href: '/dashboard/communication/feedback' },
    { key: 'tab_comm_inbox', label: 'Broadcast Inbox', description: 'Direct messages & announcements.', defaultEnabled: true, kind: 'tab', href: '/dashboard/communication/inbox' },
    { key: 'feedbackCategoryFilters', label: 'Feedback Category Filters', description: 'Show department filter chips on Parent Feedback.', defaultEnabled: true, kind: 'policy' },
    { key: 'feedbackWhatsappReply', label: 'Feedback WhatsApp Reply', description: 'Show 1-tap WhatsApp Reply button on Feedback cards.', defaultEnabled: true, kind: 'policy' },
  ],
  discipline: [
    { key: 'housePointsLeaderboard', label: 'House Points Leaderboard', description: 'Show House standings card on Behavior page.', defaultEnabled: true, kind: 'policy' },
    { key: 'threeStrikeEscalation', label: '3-Strike Auto-Escalation', description: 'Auto-flag Principal when a student reaches 3+ incidents.', defaultEnabled: true, kind: 'policy' },
    { key: 'parentDisciplineView', label: 'Parent Behavior View', description: 'Allow parents to view merits & incidents.', defaultEnabled: true, kind: 'policy' },
  ],
};

export const ROLE_SUB_FEATURE_CATALOG: Record<'TEACHER' | 'PARENT', Record<string, SubFeatureItem[]>> = {
  TEACHER: {
    attendance: [
      { key: 'rollRegister', label: 'Roll Call Register', description: 'Mark daily Present / Absent / Late for assigned classes.', defaultEnabled: true, kind: 'tab', schoolModuleKey: 'attendance', schoolFeatureKey: 'tab_att_register' },
      { key: 'rfidLogs', label: 'RFID Gate View', description: 'View student RFID swipe logs inside Attendance & Care.', defaultEnabled: true, kind: 'tab', schoolModuleKey: 'attendance', schoolFeatureKey: 'tab_att_rfid' },
      { key: 'dailyActivity', label: 'Daily Activity & Hygiene', description: 'Log tiffin, nails, water & uniform checks.', defaultEnabled: true, kind: 'tab', schoolModuleKey: 'attendance', schoolFeatureKey: 'tab_att_daily_activity' },
      { key: 'staffSelfCheckIn', label: 'Staff Self GPS Check-in', description: 'Show GPS self check-in button on Teacher Home.', defaultEnabled: true, kind: 'policy', schoolModuleKey: 'staff', schoolFeatureKey: 'tab_staff_attendance' },
    ],
    academics: [
      { key: 'assignHomework', label: 'Assign Homework', description: 'Post daily homework for assigned classes.', defaultEnabled: true, kind: 'tab', schoolModuleKey: 'academics', schoolFeatureKey: 'tab_acad_homework' },
      { key: 'homeworkAttachments', label: 'Homework PDF & Image Uploads', description: 'Allow teachers to attach PDFs & photos to homework.', defaultEnabled: true, kind: 'policy', schoolModuleKey: 'academics', schoolFeatureKey: 'tab_acad_homework' },
      { key: 'classworkLog', label: 'Classwork Log', description: 'Record daily topics taught and classroom activities.', defaultEnabled: true, kind: 'tab', schoolModuleKey: 'academics', schoolFeatureKey: 'tab_acad_classwork' },
      { key: 'lessonPlans', label: 'Lesson Plans', description: 'Create and track weekly/monthly lesson plans.', defaultEnabled: true, kind: 'tab', schoolModuleKey: 'academics', schoolFeatureKey: 'tab_acad_lesson_plans' },
      { key: 'chapterNotes', label: 'Chapter Notes', description: 'Publish study notes & worksheets for students.', defaultEnabled: true, kind: 'tab', schoolModuleKey: 'academics', schoolFeatureKey: 'tab_acad_notes' },
      { key: 'aiQuizGenerator', label: 'AI Quiz Generator', description: 'Generate instant MCQ practice quizzes from a topic.', defaultEnabled: true, kind: 'policy', schoolModuleKey: 'exams', schoolFeatureKey: 'tab_exams_online' },
      { key: 'timetableBuilder', label: 'Class Timetable Builder', description: 'Allow teachers to create/edit their class timetable.', defaultEnabled: true, kind: 'tab', schoolModuleKey: 'exams', schoolFeatureKey: 'tab_exams_timetable' },
    ],
    exams: [
      { key: 'marksEntry', label: 'Marks Entry', description: 'Enter student exam marks by class & subject.', defaultEnabled: true, kind: 'tab', schoolModuleKey: 'exams', schoolFeatureKey: 'tab_exams_broadsheet' },
      { key: 'nepHpc', label: 'NEP Holistic Progress Card', description: 'Evaluate 360° skills & holistic remarks.', defaultEnabled: true, kind: 'tab', schoolModuleKey: 'exams', schoolFeatureKey: 'tab_exams_hpc' },
    ],
    staff: [
      { key: 'leaveRequest', label: 'Apply Staff Leave', description: 'Allow teachers to submit leave requests.', defaultEnabled: true, kind: 'tab', schoolModuleKey: 'staff', schoolFeatureKey: 'tab_staff_leaves' },
      { key: 'ptmSlots', label: 'PTM Slots & Remarks', description: 'View booked PTM meetings and save remarks.', defaultEnabled: true, kind: 'tab', schoolModuleKey: 'campusLife', schoolFeatureKey: 'tab_cl_events' },
      { key: 'ptmWhatsapp', label: 'PTM WhatsApp Reminders', description: 'Show one-tap WhatsApp reminder button on PTM slots.', defaultEnabled: true, kind: 'policy', schoolModuleKey: 'campusLife', schoolFeatureKey: 'ptmWhatsappReminder' },
    ],
    eventPhotos: [
      { key: 'uploadEventPhotos', label: 'Upload Event Photos', description: 'Upload private tagged photos for parents.', defaultEnabled: true, kind: 'policy', schoolModuleKey: 'campusLife', schoolFeatureKey: 'tab_cl_gallery' },
    ],
    communication: [
      { key: 'circulars', label: 'Circulars & Notices', description: 'View and publish class circulars.', defaultEnabled: true, kind: 'tab', schoolModuleKey: 'communication', schoolFeatureKey: 'tab_comm_circulars' },
      { key: 'parentChat', label: 'Parent Messages / Inbox', description: 'Send and read messages with parents.', defaultEnabled: true, kind: 'tab', schoolModuleKey: 'communication', schoolFeatureKey: 'tab_comm_inbox' },
    ],
  },
  PARENT: {
    attendance: [
      { key: 'attendanceCalendar', label: 'Attendance Calendar', description: 'Monthly attendance summary & day-wise status.', defaultEnabled: true, kind: 'tab', schoolModuleKey: 'attendance', schoolFeatureKey: 'tab_att_register' },
      { key: 'rfidLogs', label: 'RFID Gate Swipes', description: 'Show child gate check-in / check-out swipe times.', defaultEnabled: true, kind: 'tab', schoolModuleKey: 'attendance', schoolFeatureKey: 'tab_att_rfid' },
      { key: 'dailyActivity', label: 'Daily Activity & Hygiene', description: 'Show tiffin, nails, water & uniform reports.', defaultEnabled: true, kind: 'tab', schoolModuleKey: 'attendance', schoolFeatureKey: 'tab_att_daily_activity' },
    ],
    academics: [
      { key: 'homework', label: 'Assigned Homework', description: 'View daily class homework & due dates.', defaultEnabled: true, kind: 'tab', schoolModuleKey: 'academics', schoolFeatureKey: 'tab_acad_homework' },
      { key: 'homeworkAttachments', label: 'Homework Attachment Downloads', description: 'Allow parents to view/download PDFs & photos.', defaultEnabled: true, kind: 'policy', schoolModuleKey: 'academics', schoolFeatureKey: 'tab_acad_homework' },
      { key: 'progressCards', label: 'Term Progress Cards', description: 'View published marks, grades & teacher remarks.', defaultEnabled: true, kind: 'tab', schoolModuleKey: 'exams', schoolFeatureKey: 'tab_exams_progress_cards' },
    ],
    fees: [
      { key: 'feeSummary', label: 'Fee Dues Summary', description: 'Show pending fees and installment breakup.', defaultEnabled: true, kind: 'tab', schoolModuleKey: 'fees', schoolFeatureKey: 'tab_fees_pending' },
      { key: 'upiQrPayments', label: 'Dynamic UPI QR Payments', description: 'Show PhonePe / GPay / Paytm / BHIM 2-min QR.', defaultEnabled: true, kind: 'policy', schoolModuleKey: 'fees', schoolFeatureKey: 'upiQrPayments' },
      { key: 'receiptDownloads', label: 'Receipt Download', description: 'View and download official paid fee receipts.', defaultEnabled: true, kind: 'tab', schoolModuleKey: 'fees', schoolFeatureKey: 'tab_fees_receipts' },
    ],
    requests: [
      { key: 'studentLeave', label: 'Apply Student Leave', description: 'Submit leave requests for linked child.', defaultEnabled: true, kind: 'tab', schoolModuleKey: 'transport', schoolFeatureKey: 'tab_ops_leaves' },
      { key: 'gatePickupPin', label: 'Gate Pickup PIN Request', description: 'Generate 4-digit security PIN for early pickup.', defaultEnabled: true, kind: 'tab', schoolModuleKey: 'transport', schoolFeatureKey: 'tab_ops_gate_desk' },
    ],
    profile: [
      { key: 'childProfile', label: 'Child Profile', description: 'View student details & emergency info.', defaultEnabled: true, kind: 'tab' },
      { key: 'authorizedPickups', label: 'Authorized Pickup Persons', description: 'Manage approved family/guardian pickup list.', defaultEnabled: true, kind: 'policy', schoolModuleKey: 'transport', schoolFeatureKey: 'tab_ops_gate_passes' },
    ],
    transport: [
      { key: 'busRouteDetails', label: 'Bus Route & Driver Info', description: 'Show assigned route, stops & driver contact.', defaultEnabled: true, kind: 'tab', schoolModuleKey: 'transport', schoolFeatureKey: 'tab_ops_transport' },
      { key: 'busLiveGps', label: 'Live Bus GPS Map', description: 'Show live OpenStreetMap location updates.', defaultEnabled: true, kind: 'policy', schoolModuleKey: 'transport', schoolFeatureKey: 'parentLiveBusMap' },
    ],
    eventPhotos: [
      { key: 'privatePhotoGallery', label: 'Private Child Photo Gallery', description: 'View school event photos tagged with their child.', defaultEnabled: true, kind: 'tab', schoolModuleKey: 'campusLife', schoolFeatureKey: 'tab_cl_gallery' },
    ],
    communication: [
      { key: 'ptmBooking', label: 'PTM Slot Booking', description: 'Book parent-teacher meeting slots.', defaultEnabled: true, kind: 'tab', schoolModuleKey: 'campusLife', schoolFeatureKey: 'tab_cl_events' },
      { key: 'foodMenu', label: 'Mid-Day Food Menu', description: 'View weekly school meal menu.', defaultEnabled: true, kind: 'tab', schoolModuleKey: 'campusLife', schoolFeatureKey: 'tab_cl_food_menu' },
      { key: 'circulars', label: 'Circulars & Notices', description: 'Read official school announcements.', defaultEnabled: true, kind: 'tab', schoolModuleKey: 'communication', schoolFeatureKey: 'tab_comm_circulars' },
      { key: 'feedback', label: 'Feedback & Complaints', description: 'Submit suggestions or concerns to school office.', defaultEnabled: true, kind: 'tab', schoolModuleKey: 'communication', schoolFeatureKey: 'tab_comm_feedback' },
    ],
  },
};

export interface DelegatableModuleItem {
  key: string;
  label: string;
  description: string;
  href: string;
}

export const TEACHER_DELEGATABLE_MODULES: DelegatableModuleItem[] = [
  {
    key: 'timetable',
    label: 'Class Timetable Builder',
    description: 'Let teachers create and update weekly class timetables on behalf of the Principal.',
    href: '/teacher/timetable',
  },
  {
    key: 'admissions',
    label: 'Admissions & Enquiries',
    description: 'Transfer enquiry follow-ups, call notes, and school visit tracking to teachers.',
    href: '/dashboard/admissions',
  },
  {
    key: 'circulars',
    label: 'Publish Circulars & Notices',
    description: 'Allow teachers to draft and publish school circulars and announcements.',
    href: '/dashboard/communication',
  },
  {
    key: 'gatePasses',
    label: 'Gate Passes & Student Leaves',
    description: 'Allow teachers to review and approve student leave and early gate pass requests.',
    href: '/dashboard/operations/gate-passes',
  },
  {
    key: 'certificates',
    label: 'Bonafide & Study Certificates',
    description: 'Allow teachers to prepare student certificates for Principal sign-off.',
    href: '/dashboard/operations/certificates',
  },
  {
    key: 'discipline',
    label: 'Behavior & House Points',
    description: 'Allow teachers to log merits, incidents, and update house standings.',
    href: '/dashboard/discipline',
  },
  {
    key: 'examSchedules',
    label: 'Exam Date Sheets & Rooms',
    description: 'Allow teachers to create term exam schedules and room seating plans.',
    href: '/dashboard/exams/schedules',
  },
  {
    key: 'eventGallery',
    label: 'Event Gallery & Calendar',
    description: 'Allow teachers to manage school event photos and academic calendar entries.',
    href: '/dashboard/campus-life/gallery',
  },
];
