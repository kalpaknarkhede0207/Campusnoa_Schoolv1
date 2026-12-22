// Shared TypeScript Types for Campusnoa School ERP
// Covers all 42 Student/Parent modules, 15 Teacher modules, and Admin ERP modules

export type UserRole = 'SUPER_ADMIN' | 'SCHOOL_ADMIN' | 'TEACHER' | 'STUDENT' | 'PARENT' | 'STAFF' | 'DRIVER';

export interface School {
  id: string;
  name: string;
  code: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  contactNumber: string;
  email: string;
  logoUrl?: string;
  session: string; // e.g. "2026-2027"
  affiliationNo?: string;
  board?: string; // CBSE, ICSE, State Board
  geoFenceLat?: number;
  geoFenceLng?: number;
  geoFenceRadiusMeters?: number; // default e.g. 100m
  createdAt: string;
}

export interface User {
  id: string;
  schoolId: string;
  email: string;
  phone: string;
  role: UserRole;
  isActive: boolean;
  profileId?: string; // links to Student or Staff
  createdAt: string;
}

// ==================== STUDENTS & PARENTS ====================

export interface Student {
  id: string;
  schoolId: string;
  scholarNo: string;
  admissionNo: string;
  rollNo?: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  gender: 'MALE' | 'FEMALE' | 'OTHER';
  bloodGroup?: string;
  aadhaarNo?: string;
  house?: string;
  category?: string;
  photoUrl?: string;
  fatherPhotoUrl?: string;
  motherPhotoUrl?: string;

  // Academic placement
  class: string; // "1st", "10th", "Nur"
  section: string; // "A", "B"
  stream?: string; // "Science", "Commerce", "NA"
  medium?: string; // "English", "Hindi"

  // Parent / Guardian info
  fatherName: string;
  fatherMobile: string;
  fatherOccupation?: string;
  motherName: string;
  motherMobile: string;
  motherOccupation?: string;
  address: string;

  // Siblings
  siblingIds?: string[];
  rfidCardId?: string;
  transportOpted: boolean;
  busRouteId?: string;
  busStopId?: string;
}

// ==================== STAFF & TEACHERS ====================

export interface Staff {
  id: string;
  schoolId: string;
  employeeCode: string;
  name: string;
  fatherName?: string;
  qualification: string;
  designation: string; // "TGT", "PGT", "PRT", "Warden", "Clerk"
  department: string; // "ACADEMIC", "SPORTS", "ADMIN", "TRANSPORT"
  category: string; // "WARDEN", "TEACHER", "OFFICE"
  phone: string;
  email: string;
  photoUrl?: string;
  dateOfBirth: string;
  dateOfJoining: string;
  aadhaarNo?: string;
  address: string;

  // Banking
  bankAccountNo?: string;
  bankName?: string;
  ifscCode?: string;

  // Subjects & Classes assigned
  assignedClasses?: { class: string; section: string; subject: string }[];
}

// ==================== ATTENDANCE ====================

export type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'LEAVE' | 'HOLIDAY' | 'HALF_DAY';

export interface StudentAttendance {
  id: string;
  schoolId: string;
  studentId: string;
  date: string; // YYYY-MM-DD
  status: AttendanceStatus;
  markedByStaffId: string;
  remark?: string;
  markedVia: 'MANUAL' | 'QR' | 'AI_FACE' | 'RFID';
  createdAt: string;
}

export interface RfidAttendanceLog {
  id: string;
  schoolId: string;
  studentId: string;
  date: string;
  inTime?: string;
  outTime?: string;
  rfidCardNo: string;
  status: 'PENDING' | 'LOGGED';
}

export interface StaffAttendance {
  id: string;
  schoolId: string;
  staffId: string;
  date: string;
  inTime: string;
  outTime?: string;
  checkInLat?: number;
  checkInLng?: number;
  checkInDistanceMeters?: number;
  isWithinGeofence: boolean;
  selfieUrl?: string;
  verificationStatus: 'VERIFIED' | 'FLAGGED' | 'MANUAL_APPROVAL';
  lateMinutes?: number;
}

// ==================== ACADEMICS ====================

export interface Homework {
  id: string;
  schoolId: string;
  class: string;
  section: string;
  stream?: string;
  subject: string;
  title: string;
  description: string;
  assignDate: string;
  dueDate: string;
  attachmentUrls?: string[];
  videoUrl?: string;
  smsNotification: boolean;
  pushNotification: boolean;
  createdByStaffId: string;
  createdAt: string;
}

export interface HomeworkSubmission {
  id: string;
  homeworkId: string;
  studentId: string;
  submissionDate: string;
  fileUrls: string[];
  remarks?: string;
  status: 'SUBMITTED' | 'REVIEWED' | 'LATE';
  feedback?: string;
  grade?: string;
}

export interface AcademicNote {
  id: string;
  schoolId: string;
  class: string;
  section?: string;
  subject: string;
  chapter: string;
  topic: string;
  description?: string;
  attachmentUrls: string[];
  createdAt: string;
}

export interface AcademicVideo {
  id: string;
  schoolId: string;
  class: string;
  subject: string;
  chapter: string;
  topic: string;
  youtubeUrl: string;
  description?: string;
  createdAt: string;
}

export interface ClassWorkLog {
  id: string;
  schoolId: string;
  class: string;
  section: string;
  subject: string;
  date: string;
  topicTaught: string;
  classActivity: string;
  homeworkAssigned?: string;
  staffId: string;
}

export interface SyllabusItem {
  id: string;
  schoolId: string;
  class: string;
  subject: string;
  type: 'Annual Syllabus' | 'Quarterly' | 'Half Yearly' | 'Periodic';
  title: string;
  totalLessons: number;
  attachmentUrl?: string;
  publishedDate: string;
}

export interface PreviousYearPaper {
  id: string;
  schoolId: string;
  class: string;
  subject: string;
  year: string;
  examType: string;
  fileUrl: string;
}

export interface LessonPlan {
  id: string;
  schoolId: string;
  staffId: string;
  class: string;
  section: string;
  subject: string;
  date: string;
  endDate: string;
  noOfPeriods: number;
  topic: string;
  description: string;
  attachmentUrl?: string;
  status: 'PENDING' | 'IN_PROGRESS' | 'VERIFIED' | 'COMPLETED';
}

export interface TeacherDiaryEntry {
  id: string;
  schoolId: string;
  staffId: string;
  date: string;
  class: string;
  section: string;
  subject: string;
  periodsDone: number;
  topicsCovered: string;
  status: 'PENDING' | 'IN_PROGRESS' | 'VERIFIED';
  verifiedBy?: string;
}

// ==================== EXAMS & RESULTS ====================

export interface TimetableSlot {
  day: 'MONDAY' | 'TUESDAY' | 'WEDNESDAY' | 'THURSDAY' | 'FRIDAY' | 'SATURDAY';
  periodNumber: number;
  startTime: string; // "10:00 AM"
  endTime: string;   // "10:40 AM"
  subject: string;
  teacherName: string;
  room?: string;
}

export interface ClassTimetable {
  id: string;
  schoolId: string;
  class: string;
  section: string;
  slots: TimetableSlot[];
}

export interface ExamSchedule {
  id: string;
  schoolId: string;
  examTitle: string; // e.g. "Half Yearly Exam 2026-2027"
  class: string;
  papers: {
    subject: string;
    date: string;
    day: string;
    startTime: string;
    endTime: string;
    maxMarks: number;
  }[];
}

export interface OnlineExamQuestion {
  id: string;
  question: string;
  options: string[];
  correctOptionIndex: number;
  marks: number;
}

export interface OnlineExam {
  id: string;
  schoolId: string;
  title: string;
  class: string;
  subject: string;
  chapter?: string;
  date: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  totalMarks: number;
  questions: OnlineExamQuestion[];
  isPublished: boolean;
}

export interface OnlineExamSubmission {
  id: string;
  examId: string;
  studentId: string;
  answers: { questionId: string; selectedOption: number }[];
  score: number;
  totalMarks: number;
  submittedAt: string;
}

export interface ProgressCard {
  id: string;
  schoolId: string;
  studentId: string;
  examName: string; // e.g. "Quarterly Exam", "Annual Exam"
  session: string;
  subjects: {
    subject: string;
    maxMarks: number;
    marksObtained: number;
    grade: string;
  }[];
  totalMarks: number;
  obtainedMarks: number;
  percentage: number;
  overallGrade: string;
  attendanceDays: number;
  totalWorkingDays: number;
  teacherRemarks?: string;
  publishedDate: string;
}

// ==================== FEES ====================

export interface FeeHead {
  name: string; // "Tuition Fee", "Activities & Maintenance", "Regis & Admission"
  amount: number;
  paidAmount: number;
  balance: number;
}

export interface FeeStructure {
  id: string;
  schoolId: string;
  class: string;
  session: string;
  installmentName: string; // "Quarterly Contribution", "September 2026"
  totalFee: number;
  heads: FeeHead[];
}

export interface FeePaymentRecord {
  id: string;
  schoolId: string;
  studentId: string;
  receiptNo: string;
  installment: string;
  amount: number;
  lateFee: number;
  netPaidAmount: number;
  paymentMode: 'ONLINE' | 'CASH' | 'CHEQUE' | 'UPI';
  transactionId?: string;
  paymentDate: string;
  status: 'SUCCESS' | 'PENDING' | 'FAILED';
}

// ==================== COMMUNICATION & NOTIFICATIONS ====================

export interface ChatMessage {
  id: string;
  schoolId: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  recipientId: string; // User ID or Room ID
  message: string;
  fileAttachment?: string;
  sentAt: string;
  isRead: boolean;
}

export interface Circular {
  id: string;
  schoolId: string;
  title: string;
  date: string;
  targetClass?: string; // "None selected" = all classes
  targetSection?: string;
  targetStudentId?: string;
  content: string;
  attachmentUrls?: string[];
  smsNotification: boolean;
}

export interface Newsletter {
  id: string;
  schoolId: string;
  title: string;
  month: string; // "January 2026"
  date: string;
  class?: string;
  attachmentUrl: string;
  coverImageUrl?: string;
}

export interface Feedback {
  id: string;
  schoolId: string;
  submittedByUserId: string;
  feedbackType: 'Feedback' | 'Suggestion' | 'Complaint';
  departmentType: 'Academic' | 'Transport' | 'Accounts' | 'Admin';
  message: string;
  imageUrl?: string;
  reply?: string;
  status: 'PENDING' | 'RESOLVED';
  createdAt: string;
}

// ==================== EVENTS, MEDIA & LIVE CLASSES ====================

export interface SchoolEvent {
  id: string;
  schoolId: string;
  title: string;
  eventType: 'FUNCTION' | 'PTM' | 'SPORTS' | 'EXHIBITION';
  date: string;
  startTime?: string;
  endTime?: string;
  description: string;
  location?: string;
  attendanceRecords?: {
    studentId: string;
    relationship: 'Father' | 'Mother' | 'Brother' | 'Sister' | 'Guardian';
    visitorName: string;
    feedback?: string;
    actionTaken?: string;
    remark?: string;
  }[];
}

export interface GalleryItem {
  id: string;
  schoolId: string;
  title: string;
  category: string; // "Annual Function", "Sports Day", "Artificial Intelligence"
  class?: string;
  displayType: 'Photo' | 'Video' | 'Both';
  imageUrls: string[];
  sortOrder: number;
  date: string;
}

export interface LiveClass {
  id: string;
  schoolId: string;
  class: string;
  section: string;
  stream?: string;
  subject: string;
  instructorStaffId: string;
  title: string;
  startDate: string;
  startTime: string;
  endDate: string;
  endTime: string;
  meetingLink: string;
  platform: 'GOOGLE_MEET' | 'ZOOM' | 'BUILTIN';
  status: 'UPCOMING' | 'LIVE' | 'COMPLETED';
}

export interface FoodMenuItem {
  id: string;
  schoolId: string;
  day: 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday';
  breakfast: string;
  lunch: string;
  snack: string;
  classCategory?: string;
}

export interface StudentLeave {
  id: string;
  schoolId: string;
  studentId: string;
  startDate: string;
  endDate: string;
  reason: string;
  appliedDate: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  reviewedByStaffId?: string;
  rejectionReason?: string;
}

// ==================== REQUESTS, CERTIFICATES & TRANSPORT ====================

export interface GatePass {
  id: string;
  schoolId: string;
  studentId: string;
  relationWithStudent: string;
  accompaniedBy: string;
  reason: string;
  pickupDate: string;
  pickupTime: string;
  photoUrl?: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'EXPIRED';
  issuedAt?: string;
}

export interface CertificateRequest {
  id: string;
  schoolId: string;
  studentId: string;
  certificateType: 'Birthday Certificate' | 'Transfer Certificate' | 'Bonafide' | 'Character Certificate';
  remark?: string;
  status: 'APPLIED' | 'GENERATED' | 'DELIVERED';
  appliedDate: string;
  downloadUrl?: string;
}

export interface TransportBus {
  id: string;
  schoolId: string;
  busNumber: string;
  routeNumber: string;
  routeName: string;
  driverName: string;
  driverPhone: string;
  currentLat: number;
  currentLng: number;
  speedKmH: number;
  lastUpdated: string;
  stops: { stopName: string; pickupTime: string; dropTime: string; lat: number; lng: number }[];
}

export interface AcademicCalendarEvent {
  id: string;
  schoolId: string;
  title: string;
  startDate: string;
  endDate: string;
  type: 'HOLIDAY' | 'EXAM' | 'EVENT' | 'VACATION';
  description?: string;
}

export interface DownloadResource {
  id: string;
  schoolId: string;
  title: string;
  downloadType: 'Form' | 'Worksheet' | 'Sample Paper' | 'General';
  class?: string;
  section?: string;
  studentId?: string;
  fileUrl: string;
  date: string;
}

// ==================== STAFF AUDITS & PERFORMANCE ====================

export interface StaffAudit {
  id: string;
  schoolId: string;
  staffId: string;
  department: string;
  class?: string;
  subjectOrTaskName: string;
  inspectionDate: string;
  auditorName: string;
  ratingPercentage: number; // 0 to 100
  observationFeedback: string;
  photos: string[];
  createdAt: string;
}
