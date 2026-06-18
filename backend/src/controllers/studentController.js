import jwt from "jsonwebtoken";
import {
	createSiswa,
	getStudents,
	getStudentById,
	getStudentAuthById,
	getStudentByNisn,
    searchStudents,
	updateStudentById,
	deleteStudentAccountWithRelatedDataById,
	getStudentOtpByStudentId,
	setStudentVerifiedById,
	upsertStudentOtpByStudentId,
} from "../models/studentModel.js";
// Search students by NISN or asal_sekolah
export const searchStudentsHandler = async (req, res) => {
	try {
		const q = String(req.query.q || "").trim();
		if (!q) {
			return res.status(400).json({ message: "Query pencarian wajib diisi (parameter 'q')" });
		}
		const students = await searchStudents(q);
		return res.json(students);
	} catch (error) {
		console.error("Search students error:", error);
		return res.status(500).json({ message: "Gagal mencari siswa" });
	}
};
import { hashPassword, comparePassword } from "../utils/hash.js";
import { sendExcel } from "../utils/excel.js";

const JWT_SECRET = process.env.JWT_SECRET || "secretkey";
const OTP_EXPIRES_IN_MS = 5 * 60 * 1000;
const OTP_REQUEST_LIMIT = Number(process.env.OTP_REQUEST_LIMIT) || 3;
const OTP_REQUEST_WINDOW_MS = Number(process.env.OTP_REQUEST_WINDOW_MS) || 10 * 60 * 1000;
const OTP_BLOCK_DURATION_MS = Number(process.env.OTP_BLOCK_DURATION_MS) || 15 * 60 * 1000;
const OTP_MAX_VERIFY_ATTEMPTS = Number(process.env.OTP_MAX_VERIFY_ATTEMPTS) || 5;
const OTP_LENGTH = 6;

const isProduction = () => process.env.NODE_ENV === "production";

const generateOtpCode = () =>
	String(Math.floor(Math.random() * Math.pow(10, OTP_LENGTH))).padStart(OTP_LENGTH, "0");

const toTimestamp = (value) => {
	if (!value) {
		return null;
	}

	const date = value instanceof Date ? value : new Date(value);
	return Number.isNaN(date.getTime()) ? null : date;
};

const issueStudentOtp = async (studentId, previousState = null) => {
	const now = Date.now();
	const otp = generateOtpCode();
	const expiresAt = new Date(now + OTP_EXPIRES_IN_MS);

	const requestWindowStart =
		toTimestamp(previousState?.request_window_start) || new Date(now);
	const requestCount = Number(previousState?.request_count) || 0;

	await upsertStudentOtpByStudentId(studentId, {
		otp_code: otp,
		expires_at: expiresAt,
		attempts: 0,
		request_window_start: requestWindowStart,
		request_count: requestCount,
		blocked_until: null,
	});

	return {
		otp,
		expiresAt,
	};
};

const getStudentErrorResponse = (error, fallbackMessage) => {
	const dbConnectionErrors = ["ECONNREFUSED", "ENOTFOUND", "28P01", "3D000"];

	if (dbConnectionErrors.includes(error?.code)) {
		return {
			status: 503,
			message: "Database tidak tersedia. Periksa konfigurasi DB di backend.",
		};
	}

	if (error?.code === "42P01") {
		return {
			status: 500,
			message: "Schema database belum siap.",
		};
	}

	if (error?.code === "23505") {
		return {
			status: 409,
			message: "Data siswa sudah terdaftar (unik).",
		};
	}

	return {
		status: 500,
		message: fallbackMessage,
	};
};

const hasAdminRole = (user) => user?.role === "administrator" || user?.role === "admin";
const hasStudentRole = (user) => user?.role === "siswa";
const getStudentIdFromToken = (user) => user?.id_siswa ?? user?.id ?? null;

const uploadFolderByField = {
	sertifikat: "sertifikat",
	file_ijazah: "ijazah",
	foto_siswa: "foto",
};

const getUploadedFilePath = (files, fieldName) => {
	const file = Array.isArray(files?.[fieldName]) ? files[fieldName][0] : null;
	if (!file?.filename) {
		return null;
	}

	const folder = uploadFolderByField[fieldName];
	if (!folder) {
		return null;
	}

	return `/uploads/${folder}/${file.filename}`;
};

const ensureAdminAccess = (res, user) => {
	if (!hasAdminRole(user)) {
		res.status(403).json({ message: "Forbidden: hanya admin" });
		return false;
	}

	return true;
};

const ensureStudentAccess = (res, user) => {
	if (!hasStudentRole(user)) {
		res.status(403).json({ message: "Forbidden: hanya siswa" });
		return null;
	}

	const studentId = getStudentIdFromToken(user);
	if (!studentId) {
		res.status(401).json({ message: "Unauthorized" });
		return null;
	}

	return studentId;
};

const toNullableString = (value) => {
	if (typeof value !== "string") {
		return null;
	}

	const trimmed = value.trim();
	return trimmed.length ? trimmed : null;
};

const toNullableNumber = (value) => {
	if (value === undefined || value === null || value === "") {
		return null;
	}

	const parsed = Number(value);
	return Number.isFinite(parsed) ? parsed : null;
};

const formatStudentWithScore = (student) => {
	if (!student) {
		return student;
	}

	const {
		id_nilai,
		matematika,
		bahasa_indonesia,
		bahasa_inggris,
		kejuruan,
		rata_rata,
		...studentData
	} = student;

	return {
		...studentData,
		nilai_ujian:
			id_nilai === null || id_nilai === undefined
				? null
				: {
					id_nilai,
					matematika,
					bahasa_indonesia,
					bahasa_inggris,
					kejuruan,
					rata_rata,
				},
	};
};
// daftar siswa baru
export const registerStudent = async (req, res) => {
	try {
		const {
			nisn,
			nama,
			nama_lengkap,
			tempat_lahir,
			tanggal_lahir,
			alamat,
			no_hp,
			nomor_hp,
			email,
			password,
			asal_sekolah,
			tahun_lulus,
			foto_siswa,
		} = req.body;

		const resolvedNama = nama || nama_lengkap;
		const resolvedNomorHp = nomor_hp || no_hp;

		if (!nisn || !resolvedNama || !password) {
			return res.status(400).json({
				message: "NISN, nama, dan password wajib diisi",
			});
		}

		const existingByNisn = await getStudentByNisn(nisn);
		if (existingByNisn) {
			return res.status(400).json({ message: "NISN already exists" });
		}

		const passwordHash = await hashPassword(password);
		const student = await createSiswa({
			nisn,
			nama: resolvedNama,
			tempat_lahir,
			tanggal_lahir,
			alamat,
			nomor_hp: resolvedNomorHp,
			email,
			password: passwordHash,
			asal_sekolah,
			tahun_lulus: tahun_lulus ?? null,
			foto_siswa,
		});

		const { otp, expiresAt } = await issueStudentOtp(student.id_siswa);

		return res.status(201).json({
			message: "Registrasi berhasil. Masukkan OTP untuk verifikasi akun.",
			student,
			otp_expires_in_seconds: Math.floor((expiresAt - Date.now()) / 1000),
			otp_dev: isProduction() ? undefined : otp,
		});
	} catch (error) {
		const parsedError = getStudentErrorResponse(error, "Failed to register student");
		console.error("Register student error:", error);
		return res.status(parsedError.status).json({ message: parsedError.message });
	}
};

export const requestStudentOtp = async (req, res) => {
	try {
		const nisn = String(req.body?.nisn || "").trim();

		if (!nisn) {
			return res.status(400).json({ message: "NISN wajib diisi" });
		}

		const student = await getStudentByNisn(nisn);
		if (!student) {
			return res.status(404).json({ message: "Siswa tidak ditemukan" });
		}

		if (student.is_verified) {
			return res.status(400).json({ message: "Akun sudah terverifikasi. Silakan login." });
		}

		const currentOtpState = await getStudentOtpByStudentId(student.id_siswa);
		const now = Date.now();
		const blockedUntil = toTimestamp(currentOtpState?.blocked_until);

		if (blockedUntil && blockedUntil.getTime() > now) {
			return res.status(429).json({
				message: "Terlalu banyak permintaan OTP. Coba lagi nanti",
				retry_after_seconds: Math.ceil((blockedUntil.getTime() - now) / 1000),
			});
		}

		const existingWindowStart = toTimestamp(currentOtpState?.request_window_start);
		const windowHasExpired =
			!existingWindowStart || now - existingWindowStart.getTime() >= OTP_REQUEST_WINDOW_MS;
		const windowStart = windowHasExpired ? new Date(now) : existingWindowStart;
		const previousCount = windowHasExpired ? 0 : Number(currentOtpState?.request_count) || 0;
		const nextCount = previousCount + 1;

		if (nextCount > OTP_REQUEST_LIMIT) {
			const nextBlockedUntil = new Date(now + OTP_BLOCK_DURATION_MS);

			await upsertStudentOtpByStudentId(student.id_siswa, {
				otp_code: currentOtpState?.otp_code || null,
				expires_at: toTimestamp(currentOtpState?.expires_at),
				attempts: Number(currentOtpState?.attempts) || 0,
				request_window_start: windowStart,
				request_count: nextCount,
				blocked_until: nextBlockedUntil,
			});

			return res.status(429).json({
				message: "Terlalu banyak permintaan OTP. Coba lagi nanti",
				retry_after_seconds: Math.ceil(OTP_BLOCK_DURATION_MS / 1000),
			});
		}

		const { otp, expiresAt } = await issueStudentOtp(student.id_siswa, {
			request_window_start: windowStart,
			request_count: nextCount,
		});

		return res.json({
			message: "Kode OTP berhasil dibuat",
			nisn: student.nisn,
			otp_expires_in_seconds: Math.floor((expiresAt - Date.now()) / 1000),
			otp_dev: isProduction() ? undefined : otp,
		});
	} catch (error) {
		const parsedError = getStudentErrorResponse(error, "Failed to request student OTP");
		console.error("Request student OTP error:", error);
		return res.status(parsedError.status).json({ message: parsedError.message });
	}
};

export const verifyStudentOtp = async (req, res) => {
	try {
		const nisn = String(req.body?.nisn || "").trim();
		const otp = String(req.body?.otp || "").trim();

		if (!nisn || !otp) {
			return res.status(400).json({ message: "NISN dan OTP wajib diisi" });
		}

		if (!/^\d{6}$/.test(otp)) {
			return res.status(400).json({ message: "Format OTP tidak valid. Gunakan 6 digit angka." });
		}

		const student = await getStudentByNisn(nisn);
		if (!student) {
			return res.status(404).json({ message: "Siswa tidak ditemukan" });
		}

		if (student.is_verified) {
			const token = jwt.sign(
				{
					id_siswa: student.id_siswa,
					nisn: student.nisn,
					email: student.email,
					role: "siswa",
				},
				JWT_SECRET,
				{ expiresIn: "1h" }
			);

			return res.json({
				message: "Akun sudah terverifikasi",
				token,
			});
		}

		const otpState = await getStudentOtpByStudentId(student.id_siswa);
		if (!otpState?.otp_code || !otpState?.expires_at) {
			return res.status(400).json({ message: "Kode OTP belum dibuat untuk NISN ini" });
		}

		const expiresAt = toTimestamp(otpState.expires_at);
		if (!expiresAt || Date.now() > expiresAt.getTime()) {
			await upsertStudentOtpByStudentId(student.id_siswa, {
				otp_code: null,
				expires_at: null,
				attempts: 0,
				request_window_start: toTimestamp(otpState.request_window_start),
				request_count: Number(otpState.request_count) || 0,
				blocked_until: toTimestamp(otpState.blocked_until),
			});

			return res.status(400).json({ message: "Kode OTP sudah kedaluwarsa" });
		}

		if (String(otpState.otp_code) !== String(otp)) {
			const nextAttempts = (Number(otpState.attempts) || 0) + 1;

			if (nextAttempts >= OTP_MAX_VERIFY_ATTEMPTS) {
				await upsertStudentOtpByStudentId(student.id_siswa, {
					otp_code: null,
					expires_at: null,
					attempts: 0,
					request_window_start: toTimestamp(otpState.request_window_start),
					request_count: Number(otpState.request_count) || 0,
					blocked_until: toTimestamp(otpState.blocked_until),
				});

				return res.status(400).json({ message: `OTP salah ${OTP_MAX_VERIFY_ATTEMPTS} kali. Silakan minta kode baru` });
			}

			await upsertStudentOtpByStudentId(student.id_siswa, {
				otp_code: otpState.otp_code,
				expires_at: expiresAt,
				attempts: nextAttempts,
				request_window_start: toTimestamp(otpState.request_window_start),
				request_count: Number(otpState.request_count) || 0,
				blocked_until: toTimestamp(otpState.blocked_until),
			});

			return res.status(400).json({ message: "Kode OTP tidak valid" });
		}

		await upsertStudentOtpByStudentId(student.id_siswa, {
			otp_code: null,
			expires_at: null,
			attempts: 0,
			request_window_start: toTimestamp(otpState.request_window_start),
			request_count: Number(otpState.request_count) || 0,
			blocked_until: toTimestamp(otpState.blocked_until),
		});

		await setStudentVerifiedById(student.id_siswa, true);

		const token = jwt.sign(
			{
				id_siswa: student.id_siswa,
				nisn: student.nisn,
				email: student.email,
				role: "siswa",
			},
			JWT_SECRET,
			{ expiresIn: "1h" }
		);

		return res.json({
			message: "Verifikasi OTP berhasil",
			token,
		});
	} catch (error) {
		const parsedError = getStudentErrorResponse(error, "Failed to verify student OTP");
		console.error("Verify student OTP error:", error);
		return res.status(parsedError.status).json({ message: parsedError.message });
	}
};

export const loginStudent = async (req, res) => {
	try {
		const nisn = String(req.body?.nisn || "").trim();
		const password = String(req.body?.password || "");

		if (!nisn || !password) {
			return res.status(400).json({ message: "NISN dan password wajib diisi" });
		}

		const student = await getStudentByNisn(nisn);

		if (!student) {
			return res.status(400).json({ message: "Invalid credentials" });
		}

		const isMatch = await comparePassword(password, student.password);
		if (!isMatch) {
			return res.status(400).json({ message: "Invalid credentials" });
		}

		if (!student.is_verified) {
			return res.status(403).json({
				message: "Akun belum diverifikasi OTP. Silakan verifikasi terlebih dahulu.",
				requires_verification: true,
			});
		}

		const token = jwt.sign(
			{
				id_siswa: student.id_siswa,
				nisn: student.nisn,
				email: student.email,
				role: "siswa",
			},
			JWT_SECRET,
			{ expiresIn: "1h" }
		);

		return res.json({ token });
	} catch (error) {
		const parsedError = getStudentErrorResponse(error, "Failed to login student");
		console.error("Login student error:", error);
		return res.status(parsedError.status).json({ message: parsedError.message });
	}
};
// show siswa berdasarkan NISN dan id_siswa bisa dilihat oleh siswa dan admin, tapi hanya siswa yang bisa melihat data dirinya sendiri berdasarkan token yang dikirimkan saat login, sedangkan admin bisa melihat semua data siswa
export const meStudent = async (req, res) => {
	try {
		const studentId = ensureStudentAccess(res, req.user);
		if (!studentId) return;

		const student = await getStudentById(studentId);
		if (!student) {
			return res.status(404).json({ message: "Siswa not found" });
		}

		return res.json(formatStudentWithScore(student));
	} catch (error) {
		const parsedError = getStudentErrorResponse(error, "Failed to fetch student profile");
		console.error("Get student profile error:", error);
		return res.status(parsedError.status).json({ message: parsedError.message });
	}
};

export const updateMeStudent = async (req, res) => {
	try {
		const studentId = ensureStudentAccess(res, req.user);
		if (!studentId) return;

		const currentStudent = await getStudentAuthById(studentId);
		if (!currentStudent) {
			return res.status(404).json({ message: "Siswa not found" });
		}

		const {
			nisn,
			nama,
			nama_lengkap,
			tempat_lahir,
			tanggal_lahir,
			alamat,
			no_hp,
			nomor_hp,
			email,
			password,
			asal_sekolah,
			tahun_lulus,
			no_ijazah,
			nilai_rata_rata,
			ortu,
			pekerjaan_ortu,
			foto_siswa,
			sertifikat,
			file_ijazah,
		} = req.body;

		const resolvedNama = nama || nama_lengkap;
		const uploadedSertifikat = getUploadedFilePath(req.files, "sertifikat");
		const uploadedFileIjazah = getUploadedFilePath(req.files, "file_ijazah");
		const uploadedFotoSiswa = getUploadedFilePath(req.files, "foto_siswa");

		const resolvedNomorHp = nomor_hp || no_hp || currentStudent.nomor_hp;
		const resolvedNoIjazah = toNullableString(no_ijazah);
		const resolvedNilaiRataRata = toNullableNumber(nilai_rata_rata);
		const resolvedFileIjazah = toNullableString(file_ijazah);
		const resolvedSertifikat = toNullableString(sertifikat);
		const resolvedFotoSiswa = toNullableString(foto_siswa);
		const targetNisn = nisn || currentStudent.nisn;

		const duplicateNisn = await getStudentByNisn(targetNisn);

		if (duplicateNisn && Number(duplicateNisn.id_siswa) !== Number(studentId)) {
			return res.status(400).json({ message: "NISN already exists" });
		}

		const passwordHash = password ? await hashPassword(password) : currentStudent.password;

		const updatedStudent = await updateStudentById(studentId, {
			nisn: targetNisn,
			nama: resolvedNama || currentStudent.nama,
			tempat_lahir: tempat_lahir || currentStudent.tempat_lahir,
			tanggal_lahir: tanggal_lahir || currentStudent.tanggal_lahir,
			alamat: alamat || currentStudent.alamat,
			nomor_hp: resolvedNomorHp || currentStudent.nomor_hp,
			email: email || currentStudent.email,
			password: passwordHash,
			asal_sekolah: asal_sekolah || currentStudent.asal_sekolah,
			tahun_lulus: tahun_lulus ?? currentStudent.tahun_lulus,
			no_ijazah: resolvedNoIjazah || currentStudent.no_ijazah,
			nilai_rata_rata: resolvedNilaiRataRata ?? currentStudent.nilai_rata_rata,
			ortu: ortu || currentStudent.ortu,
			pekerjaan_ortu: pekerjaan_ortu || currentStudent.pekerjaan_ortu,
			foto_siswa: uploadedFotoSiswa || resolvedFotoSiswa || currentStudent.foto_siswa,
			sertifikat: uploadedSertifikat || resolvedSertifikat || currentStudent.sertifikat,
			file_ijazah: uploadedFileIjazah || resolvedFileIjazah || currentStudent.file_ijazah,
		});

		if (!updatedStudent) {
			return res.status(404).json({ message: "Siswa not found" });
		}

		return res.json(updatedStudent);
	} catch (error) {
		const parsedError = getStudentErrorResponse(error, "Failed to update student profile");
		console.error("Update student profile error:", error);
		return res.status(parsedError.status).json({ message: parsedError.message });
	}
};

export const uploadSertifikatMeStudent = async (req, res) => {
	try {
		const studentId = ensureStudentAccess(res, req.user);
		if (!studentId) return;

		if (!req.file) {
			return res.status(400).json({ message: "File sertifikat wajib diunggah" });
		}

		const currentStudent = await getStudentAuthById(studentId);
		if (!currentStudent) {
			return res.status(404).json({ message: "Siswa not found" });
		}

		const sertifikatPath = `/uploads/sertifikat/${req.file.filename}`;

		const updatedStudent = await updateStudentById(studentId, {
			nisn: currentStudent.nisn,
			nama: currentStudent.nama,
			tempat_lahir: currentStudent.tempat_lahir,
			tanggal_lahir: currentStudent.tanggal_lahir,
			alamat: currentStudent.alamat,
			nomor_hp: currentStudent.nomor_hp,
			email: currentStudent.email,
			password: currentStudent.password,
			asal_sekolah: currentStudent.asal_sekolah,
			tahun_lulus: currentStudent.tahun_lulus,
			no_ijazah: currentStudent.no_ijazah,
			nilai_rata_rata: currentStudent.nilai_rata_rata,
			ortu: currentStudent.ortu,
			pekerjaan_ortu: currentStudent.pekerjaan_ortu,
			foto_siswa: currentStudent.foto_siswa,
			sertifikat: sertifikatPath,
			file_ijazah: currentStudent.file_ijazah,
		});

		return res.json({
			message: "Sertifikat berhasil diunggah",
			data: updatedStudent,
		});
	} catch (error) {
		const parsedError = getStudentErrorResponse(error, "Failed to upload student certificate");
		console.error("Upload student certificate error:", error);
		return res.status(parsedError.status).json({ message: parsedError.message });
	}
};

export const removeMeStudent = async (req, res) => {
	try {
		const studentId = ensureStudentAccess(res, req.user);
		if (!studentId) return;

		const deletedStudent = await deleteStudentAccountWithRelatedDataById(studentId);
		if (!deletedStudent) {
			return res.status(404).json({ message: "Siswa not found" });
		}

		return res.json({ message: "Akun siswa berhasil dihapus" });
	} catch (error) {
		const parsedError = getStudentErrorResponse(error, "Failed to delete student profile");
		console.error("Delete student profile error:", error);
		return res.status(parsedError.status).json({ message: parsedError.message });
	}
};

export const indexStudents = async (req, res) => {
	try {
		if (!ensureAdminAccess(res, req.user)) return;

		const search = String(req.query.search || "").trim();
		const students = await getStudents(search);
		return res.json(students);
	} catch (error) {
		const parsedError = getStudentErrorResponse(error, "Failed to get students");
		console.error("Get students error:", error);
		return res.status(parsedError.status).json({ message: parsedError.message });
	}
};

export const showStudent = async (req, res) => {
	try {
		const targetStudentId = Number(req.params.id);
		if (!Number.isFinite(targetStudentId)) {
			return res.status(400).json({ message: "ID siswa tidak valid" });
		}

		if (hasAdminRole(req.user)) {
			const student = await getStudentById(targetStudentId);
			if (!student) {
				return res.status(404).json({ message: "Siswa not found" });
			}

			return res.json(formatStudentWithScore(student));
		}

		const studentId = ensureStudentAccess(res, req.user);
		if (!studentId) return;

		if (Number(studentId) !== targetStudentId) {
			return res.status(403).json({ message: "Forbidden: hanya bisa melihat data diri sendiri" });
		}

		const student = await getStudentById(targetStudentId);
		if (!student) {
			return res.status(404).json({ message: "Siswa not found" });
		}

		return res.json(formatStudentWithScore(student));
	} catch (error) {
		const parsedError = getStudentErrorResponse(error, "Failed to fetch student detail");
		console.error("Get student detail error:", error);
		return res.status(parsedError.status).json({ message: parsedError.message });
	}
};

export const exportStudentsExcel = async (req, res) => {
	try {
		if (!ensureAdminAccess(res, req.user)) return;

		const search = String(req.query.search || "").trim();
		const students = await getStudents(search);
		const rows = students.map((item) => ({
			id_siswa: item.id_siswa,
			nisn: item.nisn,
			nama: item.nama,
			tempat_lahir: item.tempat_lahir,
			tanggal_lahir: item.tanggal_lahir,
			alamat: item.alamat,
			nomor_hp: item.nomor_hp,
			email: item.email,
			asal_sekolah: item.asal_sekolah,
			tahun_lulus: item.tahun_lulus,
			no_ijazah: item.no_ijazah,
			nilai_rata_rata: item.nilai_rata_rata,
			ortu: item.ortu,
			pekerjaan_ortu: item.pekerjaan_ortu,
			foto_siswa: item.foto_siswa,
			sertifikat: item.sertifikat,
			file_ijazah: item.file_ijazah,
		}));

		return sendExcel(res, rows, {
			sheetName: "Siswa",
			filePrefix: "data-siswa",
			fallbackMessage: "Data siswa kosong",
		});
	} catch (error) {
		const parsedError = getStudentErrorResponse(error, "Failed to export students");
		console.error("Export students error:", error);
		return res.status(parsedError.status).json({ message: parsedError.message });
	}
};

export const register = registerStudent;
export const login = loginStudent;
export const me = meStudent;
export const updateMe = updateMeStudent;
export const removeMe = removeMeStudent;
export const uploadMeCertificate = uploadSertifikatMeStudent;