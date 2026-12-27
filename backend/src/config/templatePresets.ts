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
}

export const SUB_FEATURE_CATALOG: Record<string, SubFeatureItem[]> = {
  fees: [
    { key: 'allowPrincipalFeeCollection', label: 'Allow Principal to Collect Fees', description: 'Turn ON only if Principal also acts as fee cashier (default: Accountant collects).', defaultEnabled: false },
    { key: 'upiQrPayments', label: 'Dynamic UPI QR Payments', description: 'Show PhonePe / GPay / Paytm / BHIM 2-minute QR inside Parent Portal.', defaultEnabled: true },
    { key: 'whatsappFeeReminders', label: 'WhatsApp Fee Reminders', description: 'Show one-tap WhatsApp reminder buttons on pending fees.', defaultEnabled: true },
    { key: 'whatsappPaymentAck', label: 'WhatsApp Payment Acknowledgement', description: 'Show instant WhatsApp confirmation button after verifying a payment.', defaultEnabled: true },
    { key: 'lateFeeCalculation', label: 'Late Fee Field', description: 'Include late fee input during manual fee collection.', defaultEnabled: true },
    { key: 'gstReceipts', label: 'GST Field on Receipts', description: 'Include GST amount field during fee collection.', defaultEnabled: false },
    { key: 'chequeTracking', label: 'Cheque Clearance Tracking', description: 'Allow cheque payments and Clear/Bounced status actions.', defaultEnabled: true },
    { key: 'feeRefunds', label: 'Fee Refunds', description: 'Allow staff to mark paid receipts as refunded.', defaultEnabled: true },
    { key: 'advanceFees', label: 'Advance Fee Credit', description: 'Allow recording advance payments for upcoming quarters.', defaultEnabled: true },
  ],
  attendance: [
    { key: 'rfidGateLogs', label: 'RFID Gate Logs Tab', description: 'Show student gate swipe-in/out logs.', defaultEnabled: true },
    { key: 'dailyCareHygiene', label: 'Daily Activity & Hygiene', description: 'Show tiffin, nails & uniform check logs.', defaultEnabled: true },
    { key: 'smsAbsentAlerts', label: 'Send Parent Absent Alert', description: 'Show parent absent alert checkbox on register.', defaultEnabled: true },
  ],
  students: [
    { key: 'bulkPromotion', label: 'Bulk Promotion & Archive', description: 'Promote students across classes at session end.', defaultEnabled: true },
    { key: 'idCardPrinting', label: 'Bulk ID Cards', description: 'Generate printable student ID cards.', defaultEnabled: true },
  ],
  exams: [
    { key: 'admitCards', label: 'Admit Cards Generator', description: 'Print hall tickets / admit cards for exams.', defaultEnabled: true },
    { key: 'onlineExams', label: 'Online Exams', description: 'Enable browser-based MCQ/quiz exams.', defaultEnabled: true },
    { key: 'classBroadsheet', label: 'Class Result Sheet (Broadsheet)', description: 'Show consolidated class-wise marks sheet.', defaultEnabled: true },
  ],
  staff: [
    { key: 'staffPayroll', label: 'Staff Payroll & Payslips', description: 'Enable monthly salary processing and slips.', defaultEnabled: true },
    { key: 'staffLeaves', label: 'Staff Leave Approvals', description: 'Enable leave request and approval desk.', defaultEnabled: true },
    { key: 'classroomAudits', label: 'Classroom Reviews', description: 'Enable Principal teacher inspection reviews.', defaultEnabled: true },
  ],
  transport: [
    { key: 'busGpsTracking', label: 'Bus Routes & GPS Status', description: 'Show bus route details and GPS status to parents.', defaultEnabled: true },
    { key: 'gatePickupPin', label: '4-Digit Gate Pickup PIN', description: 'Verify early pickups with a security PIN.', defaultEnabled: true },
    { key: 'certificatesGenerator', label: 'TC & Bonafide Certificates', description: 'Generate printable school certificates.', defaultEnabled: true },
  ],
  communication: [
    { key: 'circularAcknowledgements', label: 'Parent Consent / Acknowledgements', description: 'Require parents to acknowledge important circulars.', defaultEnabled: true },
    { key: 'parentHelpdeskQa', label: 'Parent Helpdesk Q&A', description: 'Show instant record-grounded Q&A on Parent Home.', defaultEnabled: true },
  ],
};
