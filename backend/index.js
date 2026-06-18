import express from 'express';
import cors from 'cors';
import { registerStudent, loginStudent, requestStudentOtp, verifyStudentOtp, meStudent, updateMeStudent, removeMeStudent, indexStudents, showStudent, exportStudentsExcel } from './src/controllers/studentController.js';
import { registerAdmin, loginAdmin, meAdmin, updateMeAdmin, removeMeAdmin, showAdmin, editAdmin} from './src/controllers/adminController.js';
import { createSchool, indexSchools, showSchool, editSchool, removeSchool, indexSchoolsWithStats, exportSchoolsExcel } from './src/controllers/schoolController.js';
import { createPathway, indexPathway, showPathway, editPathway, removePathway, exportPathwaysExcel } from './src/controllers/jurusanController.js';
import { createSkor, indexSkor, showSkor, editSkor, exportScoresExcel } from './src/controllers/scoreController.js';
import { createRegistration, indexRegistration, showRegistration, editRegistration, removeRegistration, confirmRegistration, acceptRegistration, rejectRegistration, exportRegistrationsExcel, downloadLetter } from './src/controllers/registrationController.js';
import { getDashboardStats } from './src/controllers/dashboardController.js';
import { cleanupExpiredStudentOtpCodes, deleteStaleStudentOtpRecords } from './src/models/studentModel.js';
import { authenticate } from './src/middleware/authMiddleware.js';
import { uploadStudentDocumentsFields, uploadAdminPhoto } from './src/middleware/uploadMiddleware.js';
import { initializeDatabase } from './src/config/db.js';

const app = express();
const PORT = 5000;
const API_PREFIX = "/api";
const OTP_CLEANUP_INTERVAL_MS = Number(process.env.OTP_CLEANUP_INTERVAL_MS) || 15 * 60 * 1000;
const OTP_CLEANUP_RETENTION_DAYS = Number(process.env.OTP_CLEANUP_RETENTION_DAYS) || 30;
let isDatabaseReady = false;
let otpCleanupRunning = false;

const runOtpCleanupJob = async () => {
  if (otpCleanupRunning) {
    return;
  }

  otpCleanupRunning = true;

  try {
    const expiredOtpCount = await cleanupExpiredStudentOtpCodes();
    const staleRecordCount = await deleteStaleStudentOtpRecords(OTP_CLEANUP_RETENTION_DAYS);

    if (expiredOtpCount > 0 || staleRecordCount > 0) {
      console.log(`OTP cleanup: expired=${expiredOtpCount}, deleted=${staleRecordCount}`);
    }
  } catch (error) {
    console.error("OTP cleanup error:", error.message);
  } finally {
    otpCleanupRunning = false;
  }
};

app.use(
  cors({
    origin: ["http://localhost:5173", "http://localhost:5174"],
    credentials: true,
  })
);

// Middleware untuk parsing JSON
app.use(express.json());
app.use('/uploads', express.static('uploads'));

app.get(`${API_PREFIX}/health`, (_req, res) => {
  res.status(isDatabaseReady ? 200 : 503).json({
    status: isDatabaseReady ? "ok" : "degraded",
    database: isDatabaseReady ? "connected" : "disconnected",
  });
});

app.use(`${API_PREFIX}`, (req, res, next) => {
  if (req.path === "/health") {
    return next();
  }

  if (!isDatabaseReady) {
    return res.status(503).json({ message: "Database tidak tersedia. Periksa konfigurasi backend DB." });
  }

  return next();
});

// Routes untuk siswa
app.get(`${API_PREFIX}/students/signup`);
app.get(`${API_PREFIX}/students/login`);
app.post(`${API_PREFIX}/students/signup/auth`, registerStudent);
app.post(`${API_PREFIX}/students/request-otp`, requestStudentOtp);
app.post(`${API_PREFIX}/students/verify-otp`, verifyStudentOtp);
app.post(`${API_PREFIX}/students/login/auth`, loginStudent);
app.get(`${API_PREFIX}/students/me`, authenticate, meStudent);
app.get(`${API_PREFIX}/students/me/:id`, authenticate, meStudent);
app.put(`${API_PREFIX}/students/me/update`, authenticate, uploadStudentDocumentsFields, updateMeStudent);
app.delete(`${API_PREFIX}/students/me`, authenticate, removeMeStudent);
// Endpoint pencarian siswa (public, tanpa autentikasi)
import { searchStudentsHandler } from './src/controllers/studentController.js';
app.get(`${API_PREFIX}/students/search`, searchStudentsHandler);
app.get(`${API_PREFIX}/students`, authenticate, indexStudents);
app.get(`${API_PREFIX}/students/export`, authenticate, exportStudentsExcel);
app.get(`${API_PREFIX}/students/:id`, authenticate, showStudent);
//routes untuk admin
app.get(`${API_PREFIX}/admin/register`);
app.get(`${API_PREFIX}/admin/login`);
app.post(`${API_PREFIX}/admin/register/auth`, uploadAdminPhoto, registerAdmin);
app.post(`${API_PREFIX}/admin/login/auth`, loginAdmin);
app.get(`${API_PREFIX}/admin/me`, authenticate, meAdmin);
app.get(`${API_PREFIX}/admin/me/:id`, authenticate, meAdmin);
app.get(`${API_PREFIX}/admin/:id`, authenticate, showAdmin);
app.put(`${API_PREFIX}/admin/me/update`, authenticate, uploadAdminPhoto, updateMeAdmin);
app.put(`${API_PREFIX}/admin/:id/update`, authenticate, uploadAdminPhoto, editAdmin);
app.delete(`${API_PREFIX}/admin/me`, authenticate, removeMeAdmin);
//routes untuk sekolah
app.get(`${API_PREFIX}/schools/create`, authenticate);
app.post(`${API_PREFIX}/schools`, authenticate, createSchool);
app.get(`${API_PREFIX}/schools/stats`, authenticate, indexSchoolsWithStats);
app.get(`${API_PREFIX}/schools/export`, authenticate, exportSchoolsExcel);
app.get(`${API_PREFIX}/schools`, authenticate, indexSchools);
app.get(`${API_PREFIX}/schools/:id`, authenticate, showSchool);
app.get(`${API_PREFIX}/schools/:id/edit`, authenticate, showSchool);
app.put(`${API_PREFIX}/schools/:id/update`, authenticate, editSchool);
app.delete(`${API_PREFIX}/schools/:id`, authenticate, removeSchool);
//routes untuk jurusan
app.get(`${API_PREFIX}/pathways/create`, authenticate);
app.post(`${API_PREFIX}/pathways`, authenticate, createPathway);
app.get(`${API_PREFIX}/pathways/export`, authenticate, exportPathwaysExcel);
app.get(`${API_PREFIX}/pathways`, authenticate, indexPathway);
app.get(`${API_PREFIX}/pathways/:id/edit`, authenticate, showPathway);
app.put(`${API_PREFIX}/pathways/:id/update`, authenticate, editPathway);
app.delete(`${API_PREFIX}/pathways/:id`, authenticate, removePathway);
//routes untuk skor
app.post(`${API_PREFIX}/scores/create`, authenticate, createSkor);
app.get(`${API_PREFIX}/scores/export`, authenticate, exportScoresExcel);
app.get(`${API_PREFIX}/scores`, authenticate, indexSkor);
app.get(`${API_PREFIX}/scores/:id/edit`, authenticate, showSkor);
app.put(`${API_PREFIX}/scores/:id/update`, authenticate, editSkor);
//routes untuk pendaftaran
app.post(`${API_PREFIX}/registrations/create`, authenticate, createRegistration);
app.get(`${API_PREFIX}/registrations/export`, authenticate, exportRegistrationsExcel);
app.get(`${API_PREFIX}/registrations`, authenticate, indexRegistration);
// siswa bisa lihat pendaftaran sendiri, admin bisa lihat semua
app.get(`${API_PREFIX}/registrations/:id`, authenticate, showRegistration);
app.put(`${API_PREFIX}/registrations/:id`, authenticate, editRegistration);
app.delete(`${API_PREFIX}/registrations/:id`, authenticate, removeRegistration);
app.post(`${API_PREFIX}/registrations/:id/confirm`, authenticate, confirmRegistration);
//diterima dan ditolak itu update status di pendaftaran
app.post(`${API_PREFIX}/registrations/:id/accept`, authenticate, acceptRegistration);
app.post(`${API_PREFIX}/registrations/:id/reject`, authenticate, rejectRegistration);
// download surat penerimaan/penolakan
app.get(`${API_PREFIX}/registrations/:id/letter`, authenticate, downloadLetter);
//about route
app.get(`${API_PREFIX}/about`, authenticate);
app.get(`${API_PREFIX}/dashboard/stats`, authenticate, getDashboardStats);
app.use((err, _req, res, _next) => {
  console.error(err);

  if (err?.name === 'MulterError') {
    return res.status(400).json({ message: `Upload error: ${err.message}` });
  }

  if (err?.message?.includes('Format') || err?.message?.includes('Field file')) {
    return res.status(400).json({ message: err.message });
  }

  res.status(500).json({ message: "Internal server error" });
});

const startServer = async () => {
  try {
    await initializeDatabase();
    isDatabaseReady = true;
    await runOtpCleanupJob();
    setInterval(runOtpCleanupJob, OTP_CLEANUP_INTERVAL_MS);
  } catch (error) {
    isDatabaseReady = false;
    console.error("Database initialization failed:", error.message);
  }

  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
};

startServer();


