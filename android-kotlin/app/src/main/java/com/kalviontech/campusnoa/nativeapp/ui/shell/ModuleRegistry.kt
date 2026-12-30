package com.kalviontech.campusnoa.nativeapp.ui.shell

import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.*
import androidx.compose.ui.graphics.vector.ImageVector
import com.kalviontech.campusnoa.nativeapp.core.flags.FeatureFlags

data class AppModule(
    val key: String,
    val section: String,
    val label: String,
    val subtitle: String,
    val icon: ImageVector,
    val moduleKey: String? = null,
    val subFeatureKey: String? = null,
    val endpoint: String = "",
    val listKey: String = "",
    val titleField: String = "title",
    val subtitleField: String = "",
    val badgeField: String = "",
    val isHome: Boolean = false
)

object ModuleRegistry {
    val principalModules = listOf(
        AppModule("home", "Overview", "Dashboard", "KPIs & live campus summary", Icons.Rounded.Dashboard, isHome = true),
        AppModule("admissions", "Students & Staff", "Admissions & Enquiries", "Leads & follow-ups", Icons.Rounded.PersonAdd, "admissions", endpoint = "principal/admissions", listKey = "inquiries", titleField = "studentName", subtitleField = "className", badgeField = "status"),
        AppModule("students", "Students & Staff", "Student Directory", "Profiles & Roll No.", Icons.Rounded.School, "students", endpoint = "students", listKey = "students", titleField = "firstName", subtitleField = "className", badgeField = "scholarNo"),
        AppModule("staff", "Students & Staff", "Staff, Leaves & Payroll", "Faculty & employee roster", Icons.Rounded.Groups, "staff", endpoint = "staff", listKey = "staff", titleField = "name", subtitleField = "designation", badgeField = "employeeCode"),
        AppModule("attendance", "Students & Staff", "Attendance & Hygiene", "Daily register", Icons.Rounded.EventAvailable, "attendance", endpoint = "attendance", listKey = "records", titleField = "date", subtitleField = "className", badgeField = "status"),
        AppModule("rfid", "Students & Staff", "RFID Gate Logs", "Auto in/out timings", Icons.Rounded.Badge, "attendance", "tab_att_rfid", "attendance/rfid", "logs", "studentName", "inTime", "status"),
        AppModule("dailyActivity", "Students & Staff", "Daily Activity", "Tiffin, nails & uniform", Icons.Rounded.Checklist, "attendance", "tab_att_daily_activity", "attendance/daily-activity", "logs", "activityType", "date", "activityPoint"),
        AppModule("homework", "Academics & Fees", "Homework", "Assignments by subject", Icons.Rounded.MenuBook, "academics", "tab_acad_homework", "academics/homework", "homework", "title", "subject", "dueDate"),
        AppModule("classwork", "Academics & Fees", "Class Work", "Daily classroom logs", Icons.Rounded.EditNote, "academics", "tab_acad_classwork", "academics/classwork", "classwork", "title", "subject", "date"),
        AppModule("notes", "Academics & Fees", "Academic Notes", "Chapter-wise notes", Icons.Rounded.Description, "academics", "tab_acad_notes", "academics/notes", "notes", "title", "subject", "className"),
        AppModule("videos", "Academics & Fees", "Academic Videos", "Topic video lessons", Icons.Rounded.PlayCircle, "academics", "tab_acad_videos", "academics/videos", "videos", "title", "subject", "className"),
        AppModule("syllabus", "Academics & Fees", "Syllabus & Papers", "Curriculum & past papers", Icons.Rounded.LibraryBooks, "academics", "tab_acad_syllabus", "academics/syllabus", "syllabus", "title", "subject", "className"),
        AppModule("exams", "Academics & Fees", "Exam Date Sheet", "Schedules & rooms", Icons.Rounded.Assignment, "exams", "tab_exams_schedules", "exams/schedules", "schedules", "subject", "className", "date"),
        AppModule("progress", "Academics & Fees", "Progress Cards", "Marks & NEP 2020 HPC", Icons.Rounded.WorkspacePremium, "exams", "tab_exams_progress_cards", "exams/progress-cards", "progressCards", "examName", "grade", "percentage"),
        AppModule("fees", "Academics & Fees", "Fees & Receipts", "Dues & UPI verification", Icons.Rounded.Payments, "fees", endpoint = "fees/payments", listKey = "payments", titleField = "receiptNo", subtitleField = "paymentMode", badgeField = "status"),
        AppModule("circulars", "Communication", "Circulars & Notices", "Official announcements", Icons.Rounded.Campaign, "communication", "tab_comm_circulars", "communication/circulars", "circulars", "title", "category", "publishedDate"),
        AppModule("feedback", "Communication", "Parent Feedback", "Suggestions & queries", Icons.Rounded.Forum, "communication", "tab_comm_feedback", "communication/feedback", "feedback", "submittedBy", "message", "status"),
        AppModule("newsletters", "Communication", "News Letters", "Monthly editions", Icons.Rounded.Newspaper, "communication", "tab_comm_newsletters", "communication/newsletters", "newsletters", "title", "month", "publishedDate"),
        AppModule("events", "Campus & Safety", "Events & PTM", "Annual days & slots", Icons.Rounded.Event, "campusLife", "tab_cl_events", "campus-life/events", "events", "title", "location", "date"),
        AppModule("liveClasses", "Campus & Safety", "Live Classes", "Online interactive sessions", Icons.Rounded.Videocam, "campusLife", "tab_cl_live_classes", "campus-life/live-classes", "liveClasses", "subject", "teacherName", "status"),
        AppModule("foodMenu", "Campus & Safety", "Mid-Day Food Menu", "Weekly meal plan", Icons.Rounded.Restaurant, "campusLife", "tab_cl_food_menu", "campus-life/food-menu", "menu", "day", "items", "mealType"),
        AppModule("gallery", "Campus & Safety", "News Gallery", "Campus media albums", Icons.Rounded.PhotoLibrary, "campusLife", "tab_cl_gallery", "campus-life/gallery", "gallery", "title", "category", "date"),
        AppModule("calendar", "Campus & Safety", "Academic Calendar", "Full year schedule", Icons.Rounded.CalendarMonth, "campusLife", "tab_cl_calendar", "campus-life/calendar", "events", "title", "category", "date"),
        AppModule("leaves", "Campus & Safety", "Leave Requests", "Student leave approvals", Icons.Rounded.TimeToLeave, "transport", "tab_ops_leaves", "operations/leaves", "leaves", "leaveType", "reason", "status"),
        AppModule("gatePasses", "Campus & Safety", "Gate Passes & PIN", "Early pickup permissions", Icons.Rounded.QrCode2, "transport", "tab_ops_gate_passes", "operations/gate-passes", "gatePasses", "studentName", "reason", "status"),
        AppModule("certs", "Campus & Safety", "Certificates", "Bonafide & study certs", Icons.Rounded.Verified, "transport", "tab_ops_certificates", "operations/certificates", "certificates", "certificateType", "studentName", "status"),
        AppModule("tc", "Campus & Safety", "TC Register & Alumni", "TC & alumni directory", Icons.Rounded.HistoryEdu, "transport", "tab_ops_tc_register", "operations/tc-register", "transferCertificates", "tcNumber", "reason", "issueDate"),
        AppModule("transport", "Campus & Safety", "Bus Routes & GPS", "Live fleet tracking", Icons.Rounded.DirectionsBus, "transport", "tab_ops_transport", "operations/transport", "routes", "routeName", "driverName", "routeNumber"),
        AppModule("visitors", "Campus & Safety", "Visitors & Lost-Found", "Reception register", Icons.Rounded.MeetingRoom, "frontOffice", endpoint = "principal/visitors", listKey = "visitors", titleField = "visitorName", subtitleField = "purpose", badgeField = "passNo"),
        AppModule("discipline", "Campus & Safety", "Behavior & House Points", "Merits (+), incidents & houses", Icons.Rounded.EmojiEvents, "discipline", endpoint = "principal/discipline", listKey = "records", titleField = "studentName", subtitleField = "description", badgeField = "entryType"),
        AppModule("inventory", "Campus & Safety", "Store & Supplies", "Inventory & indents", Icons.Rounded.Inventory2, "inventory", endpoint = "principal/inventory", listKey = "items", titleField = "name", subtitleField = "category", badgeField = "unit"),
        AppModule("library", "Campus & Safety", "Library", "Book catalog & issues", Icons.Rounded.LocalLibrary, "library", endpoint = "principal/library", listKey = "books", titleField = "title", subtitleField = "author", badgeField = "accessionNo"),
        AppModule("downloads", "Campus & Safety", "Downloads", "Forms & school resources", Icons.Rounded.Download, "transport", "tab_ops_downloads", "operations/downloads", "resources", "title", "category", "fileType")
    )

    val teacherModules = listOf(
        AppModule("home", "Teaching", "Today's Classes", "Schedule & GPS check-in", Icons.Rounded.Dashboard, isHome = true),
        AppModule("students", "Teaching", "My Students", "Assigned class roster", Icons.Rounded.Groups, endpoint = "teacher/students", listKey = "students", titleField = "firstName", subtitleField = "className", badgeField = "scholarNo"),
        AppModule("attendance", "Teaching", "Attendance Register", "Mark roll call in 30s", Icons.Rounded.EventAvailable, "attendance", endpoint = "teacher/attendance", listKey = "records", titleField = "date", subtitleField = "status", badgeField = "className"),
        AppModule("homework", "Academics", "Homework", "Class assignments", Icons.Rounded.MenuBook, "academics", "tab_acad_homework", "academics/homework", "homework", "title", "subject", "dueDate"),
        AppModule("classwork", "Academics", "Class Work", "Topics taught today", Icons.Rounded.EditNote, "academics", "tab_acad_classwork", "academics/classwork", "classwork", "title", "subject", "date"),
        AppModule("notes", "Academics", "Academic Notes", "Shared chapter notes", Icons.Rounded.Description, "academics", "tab_acad_notes", "academics/notes", "notes", "title", "subject", "className"),
        AppModule("leaves", "Leaves & PTM", "Leave Requests", "Student & own leaves", Icons.Rounded.TimeToLeave, endpoint = "teacher/leaves", listKey = "studentLeaves", titleField = "leaveType", subtitleField = "reason", badgeField = "status"),
        AppModule("ptm", "Leaves & PTM", "PTM Slots", "Parent meeting schedule", Icons.Rounded.QuestionAnswer, "campusLife", endpoint = "teacher/ptm-slots", listKey = "slots", titleField = "date", subtitleField = "parentName", badgeField = "startTime"),
        AppModule("circulars", "Communication", "Circulars & Notices", "School updates", Icons.Rounded.Campaign, "communication", "tab_comm_circulars", "communication/circulars", "circulars", "title", "category", "publishedDate"),
        AppModule("events", "Campus Life", "Events & Calendar", "Annual school events", Icons.Rounded.Event, "campusLife", "tab_cl_events", "campus-life/events", "events", "title", "location", "date"),
        AppModule("audits", "Performance", "Classroom Reviews", "Principal inspection logs", Icons.Rounded.Assessment, endpoint = "teacher/my-audits", listKey = "audits", titleField = "subjectOrTaskName", subtitleField = "observationFeedback", badgeField = "ratingPercentage")
    )

    val parentModules = listOf(
        AppModule("home", "My Child", "Dashboard", "Attendance, fees & quick view", Icons.Rounded.Dashboard, isHome = true),
        AppModule("attendance", "Attendance", "Attendance Calendar", "Daily presence & logs", Icons.Rounded.EventAvailable, "attendance", endpoint = "parent-portal/overview", listKey = "attendances", titleField = "date", subtitleField = "status", badgeField = "status"),
        AppModule("rfid", "Attendance", "RFID Attendance Log", "Auto gate in/out timings", Icons.Rounded.Badge, "attendance", "tab_att_rfid", "parent-portal/overview", "rfidLogs", "date", "inTime", "status"),
        AppModule("dailyActivity", "Attendance", "Daily Activity", "Nails, uniform & tiffin", Icons.Rounded.Checklist, "attendance", "tab_att_daily_activity", "parent-portal/overview", "dailyActivities", "activityType", "remark", "activityPoint"),
        AppModule("homework", "Academics", "Homework", "Daily subject homework", Icons.Rounded.MenuBook, "academics", "tab_acad_homework", "parent-portal/overview", "homework", "title", "subject", "dueDate"),
        AppModule("classwork", "Academics", "Class Work", "Daily classwork log", Icons.Rounded.EditNote, "academics", "tab_acad_classwork", "academics/classwork", "classwork", "title", "subject", "date"),
        AppModule("notes", "Academics", "Academic Notes", "Chapter notes & guides", Icons.Rounded.Description, "academics", "tab_acad_notes", "academics/notes", "notes", "title", "subject", "className"),
        AppModule("videos", "Academics", "Academic Videos", "Topic learning videos", Icons.Rounded.PlayCircle, "academics", "tab_acad_videos", "academics/videos", "videos", "title", "subject", "className"),
        AppModule("syllabus", "Academics", "Syllabus & Papers", "Curriculum & past papers", Icons.Rounded.LibraryBooks, "academics", "tab_acad_syllabus", "academics/syllabus", "syllabus", "title", "subject", "className"),
        AppModule("exams", "Exams & Results", "Exam Time Table", "Dates & subjects", Icons.Rounded.Assignment, "exams", "tab_exams_schedules", "exams/schedules", "schedules", "subject", "className", "date"),
        AppModule("progress", "Exams & Results", "Progress Card", "Report cards & grades", Icons.Rounded.WorkspacePremium, "exams", "tab_exams_progress_cards", "parent-portal/overview", "progressCards", "examName", "grade", "percentage"),
        AppModule("fees", "Fees", "Fees & Receipts", "Dues & payment history", Icons.Rounded.Payments, "fees", endpoint = "parent-portal/overview", listKey = "feePayments", titleField = "receiptNo", subtitleField = "paymentMode", badgeField = "status"),
        AppModule("discipline", "Care & Growth", "Behavior & Merits", "Positive merits & notices", Icons.Rounded.EmojiEvents, "discipline", "parentDisciplineView", "parent-portal/discipline", "records", "category", "description", "entryType"),
        AppModule("circulars", "Communication", "Circulars", "Important notices", Icons.Rounded.Campaign, "communication", "tab_comm_circulars", "parent-portal/overview", "circulars", "title", "category", "publishedDate"),
        AppModule("feedback", "Communication", "Feedback & Support", "Message the school", Icons.Rounded.Forum, "communication", "tab_comm_feedback", "parent-portal/overview", "feedback", "departmentType", "message", "status"),
        AppModule("photos", "Events & Media", "Private Event Photos", "Only your tagged child", Icons.Rounded.PhotoCamera, "eventPhotos", endpoint = "parent-portal/photos", listKey = "photos", titleField = "eventTitle", subtitleField = "caption", badgeField = "eventDate"),
        AppModule("events", "Events & Media", "Events & PTM", "Upcoming activities", Icons.Rounded.Event, "campusLife", "tab_cl_events", "campus-life/events", "events", "title", "location", "date"),
        AppModule("foodMenu", "Events & Media", "Food Menu", "Daily meal schedule", Icons.Rounded.Restaurant, "campusLife", "tab_cl_food_menu", "parent-portal/overview", "foodMenu", "day", "items", "mealType"),
        AppModule("calendar", "Events & Media", "Academic Calendar", "Year event calendar", Icons.Rounded.CalendarMonth, "campusLife", "tab_cl_calendar", "parent-portal/overview", "calendar", "title", "category", "date"),
        AppModule("leaves", "Requests", "Apply Leave", "Leave history & status", Icons.Rounded.TimeToLeave, "transport", "tab_ops_leaves", "parent-portal/overview", "leaves", "leaveType", "reason", "status"),
        AppModule("gatePasses", "Requests", "Gate Pass", "Pickup & exit pass", Icons.Rounded.QrCode2, "transport", "tab_ops_gate_passes", "parent-portal/overview", "gatePasses", "reason", "pickupDate", "status"),
        AppModule("certs", "Requests", "Certificates", "Issued & requested", Icons.Rounded.Verified, "transport", "tab_ops_certificates", "parent-portal/overview", "certificates", "certificateType", "remarks", "status"),
        AppModule("transport", "Transport", "Bus Route & GPS", "Assigned bus & driver", Icons.Rounded.DirectionsBus, "transport", "tab_ops_transport", "parent-portal/overview", "busBoardings", "stopName", "tripType", "action"),
        AppModule("downloads", "Resources", "Downloads", "Forms & school files", Icons.Rounded.Download, "transport", "tab_ops_downloads", "operations/downloads", "resources", "title", "category", "fileType")
    )

    val driverModules = listOf(
        AppModule("home", "Driver Console", "Live Bus Trip", "Start/End trip & GPS", Icons.Rounded.DirectionsBus, isHome = true)
    )

    fun modulesForRole(role: String, flags: FeatureFlags): List<AppModule> {
        val raw = when (role.uppercase()) {
            "TEACHER" -> teacherModules
            "PARENT" -> parentModules
            "DRIVER" -> driverModules
            else -> principalModules
        }
        return raw.filter { m ->
            if (m.moduleKey != null && !flags.isModuleEnabled(m.moduleKey)) return@filter false
            if (m.moduleKey != null && m.subFeatureKey != null && !flags.isFeatureEnabled(m.moduleKey, m.subFeatureKey, true)) {
                return@filter false
            }
            true
        }
    }
}
