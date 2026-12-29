import { Ionicons } from '@expo/vector-icons';

export type MobileRoleKey = 'PRINCIPAL' | 'TEACHER' | 'PARENT';

export interface ModuleEntry {
  key: string;
  section: string;
  label: string;
  subtitle: string;
  icon: keyof typeof Ionicons.glyphMap;
  moduleKey?: string;
  subFeatureKey?: string;
  /** If set, switches directly to this bottom tab instead of pushing ModuleDetail */
  tabName?: string;
  /** API endpoint fetched by ModuleListScreen */
  endpoint?: string;
  /** JSON key inside response object (e.g., "admissions", "staff", "records") */
  listKey?: string;
  /** Display hints for universal native list cards */
  titleField?: string;
  subtitleField?: string;
  badgeField?: string;
  secondaryField?: string;
}

export const PRINCIPAL_MODULES: ModuleEntry[] = [
  { key: 'home', section: 'Overview', label: 'Home Dashboard', subtitle: 'KPIs & live campus summary', icon: 'home-outline', tabName: 'Home' },

  { key: 'admissions', section: 'Students & Staff', label: 'Admissions & Enquiries', subtitle: 'Leads, follow-ups & conversion', icon: 'person-add-outline', moduleKey: 'admissions', endpoint: '/principal/admissions', listKey: 'inquiries', titleField: 'studentName', subtitleField: 'className', badgeField: 'status', secondaryField: 'fatherMobile' },
  { key: 'students', section: 'Students & Staff', label: 'Student Directory', subtitle: 'Profiles, Roll No. & siblings', icon: 'school-outline', moduleKey: 'students', tabName: 'Students' },
  { key: 'staff', section: 'Students & Staff', label: 'Staff, Leaves & Payroll', subtitle: 'Teachers, leaves & salaries', icon: 'people-outline', moduleKey: 'staff', endpoint: '/staff', listKey: 'staff', titleField: 'name', subtitleField: 'designation', badgeField: 'employeeCode', secondaryField: 'phone' },
  { key: 'attendance', section: 'Students & Staff', label: 'Attendance & Hygiene', subtitle: 'Register, RFID & daily checks', icon: 'calendar-outline', moduleKey: 'attendance', tabName: 'Attendance' },

  { key: 'academics', section: 'Academics & Fees', label: 'Homework & Diary', subtitle: 'Daily homework & classwork', icon: 'book-outline', moduleKey: 'academics', endpoint: '/academics/homework', listKey: 'homework', titleField: 'title', subtitleField: 'subject', badgeField: 'className', secondaryField: 'dueDate' },
  { key: 'exams', section: 'Academics & Fees', label: 'Timetable, Exams & Cards', subtitle: 'Date sheets & schedules', icon: 'clipboard-outline', moduleKey: 'exams', endpoint: '/exams/schedules', listKey: 'schedules', titleField: 'subject', subtitleField: 'className', badgeField: 'examName', secondaryField: 'date' },
  { key: 'fees', section: 'Academics & Fees', label: 'Fees & Receipts', subtitle: 'Dues, UPI QR & receipts', icon: 'card-outline', moduleKey: 'fees', tabName: 'Fees' },

  { key: 'communication', section: 'Campus & Safety', label: 'Notices & Feedback', subtitle: 'Circulars & parent messages', icon: 'megaphone-outline', moduleKey: 'communication', endpoint: '/communication/circulars', listKey: 'circulars', titleField: 'title', subtitleField: 'category', badgeField: 'targetClass', secondaryField: 'publishedDate' },
  { key: 'campusLife', section: 'Campus & Safety', label: 'Events, PTM & Menu', subtitle: 'School events & meal plan', icon: 'sparkles-outline', moduleKey: 'campusLife', endpoint: '/campus-life/events', listKey: 'events', titleField: 'title', subtitleField: 'location', badgeField: 'category', secondaryField: 'date' },
  { key: 'transport', section: 'Campus & Safety', label: 'Bus Routes & Live GPS', subtitle: 'Fleet, drivers & stops', icon: 'bus-outline', moduleKey: 'transport', endpoint: '/operations/transport', listKey: 'routes', titleField: 'routeName', subtitleField: 'driverName', badgeField: 'routeNumber', secondaryField: 'driverPhone' },
  { key: 'frontOffice', section: 'Campus & Safety', label: 'Visitors & Lost-Found', subtitle: 'Gate passes & reception log', icon: 'clipboard-outline', moduleKey: 'frontOffice', endpoint: '/principal/visitors', listKey: 'visitors', titleField: 'visitorName', subtitleField: 'purpose', badgeField: 'passNo', secondaryField: 'date' },
  { key: 'discipline', section: 'Campus & Safety', label: 'Behavior & House Points', subtitle: 'Merits (+), incidents & houses', icon: 'trophy-outline', moduleKey: 'discipline', endpoint: '/principal/discipline', listKey: 'records', titleField: 'studentName', subtitleField: 'description', badgeField: 'entryType', secondaryField: 'date' },
  { key: 'inventory', section: 'Campus & Safety', label: 'Store & Supplies', subtitle: 'Stock items & indents', icon: 'cube-outline', moduleKey: 'inventory', endpoint: '/principal/inventory', listKey: 'items', titleField: 'name', subtitleField: 'category', badgeField: 'unit', secondaryField: 'sku' },
  { key: 'library', section: 'Campus & Safety', label: 'Library', subtitle: 'Books & issue register', icon: 'library-outline', moduleKey: 'library', endpoint: '/principal/library', listKey: 'books', titleField: 'title', subtitleField: 'author', badgeField: 'accessionNo', secondaryField: 'category' },
  { key: 'tc', section: 'Campus & Safety', label: 'TC Register & Alumni', subtitle: 'Transfer certs & alumni', icon: 'document-text-outline', moduleKey: 'transport', subFeatureKey: 'tab_ops_tc_register', endpoint: '/operations/tc-register', listKey: 'transferCertificates', titleField: 'tcNumber', subtitleField: 'reason', badgeField: 'issueDate', secondaryField: 'lastClassAttended' },
];

export const TEACHER_MODULES: ModuleEntry[] = [
  { key: 'home', section: 'Teaching', label: 'Classes & Check-In', subtitle: 'Schedule & GPS check-in', icon: 'home-outline', tabName: 'Classes' },
  { key: 'attendance', section: 'Teaching', label: 'Daily Attendance', subtitle: 'Mark roll call in 30 seconds', icon: 'calendar-outline', moduleKey: 'attendance', tabName: 'Attendance' },
  { key: 'students', section: 'Teaching', label: 'My Students', subtitle: 'Assigned class roster', icon: 'people-outline', tabName: 'Students' },
  { key: 'photos', section: 'Teaching', label: 'Event Photos', subtitle: 'Private tagged uploads', icon: 'camera-outline', moduleKey: 'eventPhotos', tabName: 'Photos' },
  { key: 'homework', section: 'Academics', label: 'Homework & Diary', subtitle: 'Assignments for your classes', icon: 'book-outline', moduleKey: 'academics', endpoint: '/academics/homework', listKey: 'homework', titleField: 'title', subtitleField: 'subject', badgeField: 'className', secondaryField: 'dueDate' },
  { key: 'leaves', section: 'Schedule & PTM', label: 'Leaves & PTM Slots', subtitle: 'Student & staff leave queue', icon: 'time-outline', endpoint: '/teacher/leaves', listKey: 'studentLeaves', titleField: 'leaveType', subtitleField: 'reason', badgeField: 'status', secondaryField: 'startDate' },
  { key: 'ptm', section: 'Schedule & PTM', label: 'My PTM Slots', subtitle: 'Booked slots & reminders', icon: 'chatbubbles-outline', moduleKey: 'campusLife', endpoint: '/teacher/ptm-slots', listKey: 'slots', titleField: 'date', subtitleField: 'parentName', badgeField: 'startTime', secondaryField: 'endTime' },
  { key: 'circulars', section: 'Communication', label: 'Circulars & Notices', subtitle: 'School announcements', icon: 'megaphone-outline', moduleKey: 'communication', endpoint: '/communication/circulars', listKey: 'circulars', titleField: 'title', subtitleField: 'category', badgeField: 'targetClass', secondaryField: 'publishedDate' },
  { key: 'audits', section: 'Performance', label: 'Classroom Reviews', subtitle: 'Inspection audits & ratings', icon: 'ribbon-outline', endpoint: '/teacher/my-audits', listKey: 'audits', titleField: 'subjectOrTaskName', subtitleField: 'observationFeedback', badgeField: 'ratingPercentage', secondaryField: 'inspectionDate' },
];

export const PARENT_MODULES: ModuleEntry[] = [
  { key: 'home', section: 'My Child', label: 'Child Overview', subtitle: 'Attendance, fees & quick view', icon: 'home-outline', tabName: 'My Child' },
  { key: 'updates', section: 'My Child', label: 'Homework & Updates', subtitle: 'Daily homework & notices', icon: 'book-outline', moduleKey: 'academics', tabName: 'Updates' },
  { key: 'fees', section: 'My Child', label: 'Fees & Receipts', subtitle: 'Dues, UPI QR & receipts', icon: 'card-outline', moduleKey: 'fees', tabName: 'Fees' },
  { key: 'photos', section: 'My Child', label: 'Private Event Photos', subtitle: 'Photos tagged to your child', icon: 'camera-outline', moduleKey: 'eventPhotos', tabName: 'Photos' },
  { key: 'discipline', section: 'Care & Growth', label: 'Behavior & Merits', subtitle: 'Positive merits & notices', icon: 'trophy-outline', moduleKey: 'discipline', subFeatureKey: 'parentDisciplineView', endpoint: '/parent-portal/discipline', listKey: 'records', titleField: 'category', subtitleField: 'description', badgeField: 'entryType', secondaryField: 'date' },
  { key: 'circulars', section: 'Communication', label: 'School Circulars', subtitle: 'Official announcements', icon: 'megaphone-outline', moduleKey: 'communication', endpoint: '/communication/circulars', listKey: 'circulars', titleField: 'title', subtitleField: 'category', badgeField: 'targetClass', secondaryField: 'publishedDate' },
  { key: 'events', section: 'Campus Life', label: 'School Events & Calendar', subtitle: 'Upcoming school activities', icon: 'calendar-outline', moduleKey: 'campusLife', endpoint: '/campus-life/events', listKey: 'events', titleField: 'title', subtitleField: 'location', badgeField: 'category', secondaryField: 'date' },
  { key: 'foodMenu', section: 'Campus Life', label: 'Mid-Day Food Menu', subtitle: 'Weekly meal schedule', icon: 'restaurant-outline', moduleKey: 'campusLife', subFeatureKey: 'tab_cl_food_menu', endpoint: '/campus-life/food-menu', listKey: 'menu', titleField: 'day', subtitleField: 'items', badgeField: 'mealType', secondaryField: '' },
];
