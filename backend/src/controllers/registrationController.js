import {
	createReg,
	indexReg,
	indexRegByStudentId,
	showReg,
	editReg,
	removeReg,
	confirmReg,
	acceptReg,
	rejectReg,
} from "../models/registrationModel.js";
import { getFirstAvailableJurusan, getFirstJurusan } from "../models/jurusanModel.js";
import { sendExcel } from "../utils/excel.js";
import { generateAcceptanceLetter, generateRejectionLetter } from "../utils/pdf.js";

const isAdmin = (user) => user?.role === "administrator" || user?.role === "admin";
const isStudent = (user) => user?.role === "siswa";
const getStudentIdFromToken = (user) => user?.id_siswa ?? user?.id ?? null;
const getValidRegistrationId = (rawId) => {
	const parsed = Number(rawId);
	if (!Number.isInteger(parsed) || parsed <= 0) {
		return null;
	}
	return parsed;
};

const getRegistrationErrorResponse = (error) => {
	const dbConnectionErrors = ["ECONNREFUSED", "ENOTFOUND", "28P01", "3D000"];

	if (dbConnectionErrors.includes(error?.code)) {
		return {
			status: 503,
			message: "Database tidak tersedia. Periksa konfigurasi backend DB.",
		};
	}

	if (error?.code === "42P01") {
		return {
			status: 500,
			message: "Schema pendaftaran belum siap.",
		};
	}

	if (error?.code === "REGISTRATION_EXISTS") {
		return {
			status: 409,
			message: error.message,
		};
	}

	if (["23502", "23503", "22P02"].includes(error?.code)) {
		return {
			status: 400,
			message: "Data pendaftaran tidak valid.",
		};
	}

	return {
		status: 500,
		message: "Internal server error",
	};
};

export const createRegistration = async (req, res) => {
	try {
		if (!isStudent(req.user)) {
			return res.status(403).json({ message: "Forbidden: hanya siswa" });
		}

		const studentId = getStudentIdFromToken(req.user);
		if (!studentId) {
			return res.status(401).json({ message: "Unauthorized" });
		}

		const { biaya_pendaftaran, bukti_pembayaran } = req.body;

		const existingRegistrations = await indexRegByStudentId(studentId);
		const activeRegistration = existingRegistrations.find((item) => {
			const status = String(item?.status || "").toLowerCase();
			return ["pending", "menunggu konfirmasi", "diterima"].includes(status);
		});

		if (activeRegistration) {
			return res.status(200).json({
				message: "Pendaftaran sudah tersedia",
				data: activeRegistration,
			});
		}

		const selectedJurusan = (await getFirstAvailableJurusan()) || (await getFirstJurusan());
		if (!selectedJurusan) {
			return res.status(200).json({
				message: "Pendaftaran belum dapat diproses karena jurusan belum tersedia. Silakan hubungi admin.",
				data: null,
			});
		}

		const registrationData = await createReg({
			id_siswa: studentId,
			id_jurusan: Number(selectedJurusan.id_jurusan),
			biaya_pendaftaran:
				biaya_pendaftaran !== undefined && biaya_pendaftaran !== null
					? Number(biaya_pendaftaran)
					: 150000,
			bukti_pembayaran: bukti_pembayaran || null,
			tombol_submit: true,
		});

		if (!registrationData) {
			return res.status(200).json({
				message: "Pendaftaran belum dapat diproses. Pastikan data siswa dan jurusan sudah lengkap.",
				data: null,
			});
		}

		return res.status(200).json({
			message: "Pendaftaran berhasil disubmit",
			data: registrationData,
		});
	} catch (error) {
		if (error?.code === "REGISTRATION_EXISTS") {
			const studentId = getStudentIdFromToken(req.user);
			const registrations = studentId ? await indexRegByStudentId(studentId) : [];
			return res.status(200).json({
				message: "Pendaftaran sudah tersedia",
				data: registrations[0] || null,
			});
		}

		console.error("Create registration error:", error);
		const parsedError = getRegistrationErrorResponse(error);
		if (parsedError.status === 400) {
			return res.status(200).json({
				message: parsedError.message || "Pendaftaran belum dapat diproses saat ini.",
				data: null,
			});
		}

		return res.status(parsedError.status).json({ message: parsedError.message });
	}
};

export const indexRegistration = async (req, res) => {
	try {
		if (isAdmin(req.user)) {
			const registrations = await indexReg(req.query?.search || "");
			return res.json(registrations);
		}

		if (isStudent(req.user)) {
			const studentId = getStudentIdFromToken(req.user);
			if (!studentId) {
				return res.status(401).json({ message: "Unauthorized" });
			}

			const registrations = await indexRegByStudentId(studentId);
			return res.json(registrations);
		}

		return res.status(403).json({ message: "Forbidden" });
	} catch (error) {
		console.error("Get registrations error:", error);
		const parsedError = getRegistrationErrorResponse(error);
		return res.status(parsedError.status).json({ message: parsedError.message });
	}
};

export const showRegistration = async (req, res) => {
	try {
		if (!isAdmin(req.user) && !isStudent(req.user)) {
			return res.status(403).json({ message: "Forbidden" });
		}

		const registrationId = getValidRegistrationId(req.params.id);
		if (!registrationId) {
			return res.status(400).json({ message: "ID pendaftaran tidak valid" });
		}

		const registration = await showReg(registrationId);
		if (!registration) {
			return res.status(404).json({ message: "Registration not found" });
		}

		if (isStudent(req.user)) {
			const studentId = getStudentIdFromToken(req.user);
			if (!studentId) {
				return res.status(401).json({ message: "Unauthorized" });
			}

			if (Number(registration.id_siswa) !== Number(studentId)) {
				return res.status(403).json({ message: "Forbidden: bukan pendaftaran Anda" });
			}
		}

		return res.json(registration);
	} catch (error) {
		console.error("Get registration error:", error);
		const parsedError = getRegistrationErrorResponse(error);
		return res.status(parsedError.status).json({ message: parsedError.message });
	}
};

export const editRegistration = async (req, res) => {
	try {
		if (!isStudent(req.user)) {
			return res.status(403).json({ message: "Forbidden: hanya siswa yang bisa update pendaftaran" });
		}

		const registrationId = getValidRegistrationId(req.params.id);
		if (!registrationId) {
			return res.status(400).json({ message: "ID pendaftaran tidak valid" });
		}

		const registration = await showReg(registrationId);
		if (!registration) {
			return res.status(404).json({ message: "Registration not found" });
		}

		if (Number(registration.id_siswa) !== Number(getStudentIdFromToken(req.user))) {
			return res.status(403).json({ message: "Forbidden: hanya siswa pemilik pendaftaran" });
		}

		const nama_sekolah = String(req.body?.nama_sekolah || "").trim();
		const nama_jurusan = String(req.body?.nama_jurusan || "").trim();

		if (!nama_sekolah || !nama_jurusan) {
			return res.status(400).json({ message: "nama_sekolah dan nama_jurusan wajib diisi" });
		}

		const updatedRegistration = await editReg(registrationId, nama_sekolah, nama_jurusan);
		return res.json(updatedRegistration);
	} catch (error) {
		console.error("Edit registration error:", error);
		const parsedError = getRegistrationErrorResponse(error);
		return res.status(parsedError.status).json({ message: parsedError.message });
	}
}

export const removeRegistration = async (req, res) => {
	try {
		if (!isAdmin(req.user)) {
			return res.status(403).json({ message: "Forbidden: hanya admin" });
		}

		const registrationId = getValidRegistrationId(req.params.id);
		if (!registrationId) {
			return res.status(400).json({ message: "ID pendaftaran tidak valid" });
		}

		const registration = await showReg(registrationId);
		if (!registration) {
			return res.status(404).json({ message: "Registration not found" });
		}
		await removeReg(registrationId);
		return res.json({ message: "Registration successfully deleted" });
	} catch (error) {
		console.error("Delete registration error:", error);
		const parsedError = getRegistrationErrorResponse(error);
		return res.status(parsedError.status).json({ message: parsedError.message });
	}
};


export const confirmRegistration = async (req, res) => {
	try {
		if (!isStudent(req.user)) {
			return res.status(403).json({ message: "Forbidden: hanya siswa" });
		}

		const registrationId = getValidRegistrationId(req.params.id);
		if (!registrationId) {
			return res.status(400).json({ message: "ID pendaftaran tidak valid" });
		}

		const registration = await showReg(registrationId);
		if (!registration) {
			return res.status(404).json({ message: "Registration not found" });
		}

		if (Number(registration.id_siswa) !== Number(getStudentIdFromToken(req.user))) {
			return res.status(403).json({ message: "Forbidden: bukan pendaftaran Anda" });
		}

		const confirmed = await confirmReg(registrationId);
		return res.json({ message: "Registration confirmed", data: confirmed });
	} catch (error) {
		console.error("Confirm registration error:", error);
		const parsedError = getRegistrationErrorResponse(error);
		return res.status(parsedError.status).json({ message: parsedError.message });
	}

}

export const acceptRegistration = async (req, res) => {
	try {
		if (!isAdmin(req.user)) {
			return res.status(403).json({ message: "Forbidden: hanya admin" });
		}

		const registrationId = getValidRegistrationId(req.params.id);
		if (!registrationId) {
			return res.status(400).json({ message: "ID pendaftaran tidak valid" });
		}

		const registration = await showReg(registrationId);
		if (!registration) {
			return res.status(404).json({ message: "Registration not found" });
		}
		await acceptReg(registrationId);
		return res.json({ message: "Registration accepted" });
	} catch (error) {
		console.error("Accept registration error:", error);
		const parsedError = getRegistrationErrorResponse(error);
		return res.status(parsedError.status).json({ message: parsedError.message });
	}
};

export const rejectRegistration = async (req, res) => {
	try {
		if (!isAdmin(req.user)) {
			return res.status(403).json({ message: "Forbidden: hanya admin" });
		}

		const registrationId = getValidRegistrationId(req.params.id);
		if (!registrationId) {
			return res.status(400).json({ message: "ID pendaftaran tidak valid" });
		}

		const registration = await showReg(registrationId);
		if (!registration) {
			return res.status(404).json({ message: "Registration not found" });
		}
		await rejectReg(registrationId);
		return res.json({ message: "Registration rejected" });
	} catch (error) {
		console.error("Reject registration error:", error);
		const parsedError = getRegistrationErrorResponse(error);
		return res.status(parsedError.status).json({ message: parsedError.message });
	}
};

export const exportRegistrationsExcel = async (req, res) => {
	try {
		if (!isAdmin(req.user)) {
			return res.status(403).json({ message: "Forbidden: hanya admin" });
		}

		const registrations = await indexReg(req.query?.search || "");
		const rows = registrations.map((item) => ({
			id_pendaftaran: item.id_pendaftaran,
			id_siswa: item.id_siswa,
			id_jurusan: item.id_jurusan,
			nama_siswa: item.nama_siswa,
			asal_sekolah: item.asal_sekolah,
			nama_sekolah: item.nama_sekolah,
			nama_jurusan: item.nama_jurusan,
			tanggal_daftar: item.tanggal_daftar,
			status: item.status,
		}));

		return sendExcel(res, rows, {
			sheetName: "Pendaftaran",
			filePrefix: "data-pendaftaran",
			fallbackMessage: "Data pendaftaran kosong",
		});
	} catch (error) {
		console.error("Export registration error:", error);
		const parsedError = getRegistrationErrorResponse(error);
		return res.status(parsedError.status).json({ message: parsedError.message });
	}
};

export const downloadLetter = async (req, res) => {
	try {
		if (!isAdmin(req.user) && !isStudent(req.user)) {
			return res.status(403).json({ message: "Forbidden" });
		}

		const registrationId = getValidRegistrationId(req.params.id);
		if (!registrationId) {
			return res.status(400).json({ message: "ID pendaftaran tidak valid" });
		}

		const registration = await showReg(registrationId);
		if (!registration) {
			return res.status(404).json({ message: "Registration not found" });
		}

		if (isStudent(req.user)) {
			const studentId = getStudentIdFromToken(req.user);
			if (!studentId) {
				return res.status(401).json({ message: "Unauthorized" });
			}

			if (Number(registration.id_siswa) !== Number(studentId)) {
				return res.status(403).json({ message: "Forbidden: bukan pendaftaran Anda" });
			}
		}

		// Check if registration has been processed (accepted or rejected)
		const status = String(registration.status || "").trim().toLowerCase();
		if (!["diterima", "ditolak"].includes(status)) {
			return res.status(400).json({ message: "Surat hanya dapat diunduh setelah pendaftaran diproses" });
		}

		// Prepare registration data for PDF
		const registrationData = {
			id_pendaftaran: registration.id_pendaftaran,
			nama: registration.nama_siswa,
			nisn: registration.nisn,
			asal_sekolah: registration.asal_sekolah,
			nama_sekolah: registration.nama_sekolah,
			nama_jurusan: registration.nama_jurusan,
			tanggal_daftar: registration.tanggal_daftar,
		};

		let pdfBuffer;
		let letterType;

		if (status === "diterima") {
			pdfBuffer = await generateAcceptanceLetter(registrationData);
			letterType = "penerimaan";
		} else {
			pdfBuffer = await generateRejectionLetter(registrationData);
			letterType = "penolakan";
		}

		// Set response headers
		res.setHeader("Content-Type", "application/pdf");
		res.setHeader(
			"Content-Disposition",
			`attachment; filename="Surat_${letterType}_${registration.id_pendaftaran}.pdf"`
		);
		res.setHeader("Content-Length", pdfBuffer.length);

		return res.end(pdfBuffer);
	} catch (error) {
		console.error("Download letter error:", error);
		const parsedError = getRegistrationErrorResponse(error);
		return res.status(parsedError.status).json({ message: parsedError.message });
	}
};