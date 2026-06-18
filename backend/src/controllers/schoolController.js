import {
	createSekolah,
	getSekolahs,
	getSekolahById,
	updateSekolahById,
	deleteSekolahById,
	getSekolahsWithStats,
} from "../models/schoolModel.js";
import { getJurusanBySchoolId } from "../models/jurusanModel.js";
import { sendExcel } from "../utils/excel.js";

const getSchoolErrorResponse = (error) => {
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
			message: "Schema sekolah belum siap.",
		};
	}

	if (error?.code === "22P02") {
		return {
			status: 400,
			message: "Format nilai tidak valid.",
		};
	}

	if (error?.code === "23502") {
		return {
			status: 400,
			message: "Data wajib belum lengkap.",
		};
	}

	if (error?.code === "23505") {
		return {
			status: 400,
			message: "NPSN sudah terdaftar. Gunakan NPSN lain.",
		};
	}

	return {
		status: 500,
		message: "Internal server error",
	};
};

const isAdmin = (user) => user?.role === "administrator" || user?.role === "admin";

const parsePositiveId = (value) => {
	const parsed = Number(value);
	if (!Number.isInteger(parsed) || parsed <= 0) {
		return null;
	}
	return parsed;
};

const parsePositiveInteger = (value) => {
	const parsed = Number(value);
	if (!Number.isInteger(parsed) || parsed <= 0) {
		return null;
	}

	// prevent values that exceed JS safe integer range
	if (parsed > Number.MAX_SAFE_INTEGER) {
		return null;
	}
	return parsed;
};

export const createSchool = async (req, res) => {
	try {
		if (!isAdmin(req.user)) {
			return res.status(403).json({ message: "Forbidden: hanya admin" });
		}

		const { id_sekolah, NPSN, nama_sekolah, alamat, kepala_sekolah } = req.body;

		if (!nama_sekolah) {
			return res.status(400).json({ message: "Nama sekolah wajib diisi" });
		}

		const parsedNpsn = parsePositiveInteger(NPSN);
		if (!parsedNpsn) {
			return res.status(400).json({ message: "NPSN wajib diisi dengan angka positif yang valid" });
		}

		const sekolah = await createSekolah({
			id_sekolah,
			NPSN: parsedNpsn,
			nama_sekolah,
			alamat,
			kepala_sekolah,
		});
		return res.status(201).json(sekolah);
	} catch (error) {
		console.error("Create sekolah error:", error);
		const parsedError = getSchoolErrorResponse(error);
		return res.status(parsedError.status).json({ message: parsedError.message });
	}
};

export const indexSchools = async (req, res) => {
	try {
		if (!isAdmin(req.user) && req.user?.role !== "siswa") {
			return res.status(403).json({ message: "Forbidden: hanya admin atau siswa" });
		}

		const schools = await getSekolahs();
		return res.json(schools);
	} catch (error) {
		console.error("Get sekolah error:", error);
		const parsedError = getSchoolErrorResponse(error);
		return res.status(parsedError.status).json({ message: parsedError.message });
	}
};

export const showSchool = async (req, res) => {
	try {
		if (!isAdmin(req.user) && req.user?.role !== "siswa") {
			return res.status(403).json({ message: "Forbidden: hanya admin atau siswa" });
		}

		const schoolId = parsePositiveId(req.params.id);
		if (!schoolId) {
			return res.status(200).json({ message: "ID sekolah tidak valid", sekolah: null, jurusan: [] });
		}

		const sekolah = await getSekolahById(schoolId);
		if (!sekolah) {
			return res.status(404).json({ message: "Sekolah not found" });
		}

		const jurusan = await getJurusanBySchoolId(schoolId);

		return res.json({
			...sekolah,
			jurusan,
		});
	} catch (error) {
		console.error("Get sekolah detail error:", error);
		const parsedError = getSchoolErrorResponse(error);
		return res.status(parsedError.status).json({ message: parsedError.message });
	}
};

export const editSchool = async (req, res) => {
	try {
		if (!isAdmin(req.user)) {
			return res.status(403).json({ message: "Forbidden: hanya admin" });
		}

		const schoolId = parsePositiveId(req.params.id);
		if (!schoolId) {
			return res.status(200).json({ message: "ID sekolah tidak valid", sekolah: null });
		}

		const current = await getSekolahById(schoolId);
		if (!current) {
			return res.status(404).json({ message: "Sekolah not found" });
		}

		const { NPSN, nama_sekolah, alamat, kepala_sekolah } = req.body;

		// Use NPSN if provided, otherwise keep current value (NPSN is now standardized to uppercase)
		let parsedNpsn = current.NPSN;
		if (typeof NPSN !== "undefined") {
			const validNpsn = parsePositiveInteger(NPSN);
			if (!validNpsn) {
				return res.status(400).json({ message: "NPSN wajib diisi dengan angka positif yang valid" });
			}
			parsedNpsn = validNpsn;
		}

		const sekolah = await updateSekolahById(schoolId, {
			NPSN: parsedNpsn,
			nama_sekolah: nama_sekolah || current.nama_sekolah,
			alamat: alamat || current.alamat,
			kepala_sekolah: kepala_sekolah || current.kepala_sekolah,
		});

		return res.json(sekolah);
	} catch (error) {
		console.error("Update sekolah error:", error);
		const parsedError = getSchoolErrorResponse(error);
		return res.status(parsedError.status).json({ message: parsedError.message });
	}
};

export const removeSchool = async (req, res) => {
	try {
		if (!isAdmin(req.user)) {
			return res.status(403).json({ message: "Forbidden: hanya admin" });
		}

		const schoolId = parsePositiveId(req.params.id);
		if (!schoolId) {
			return res.status(200).json({ message: "ID sekolah tidak valid", deleted: false });
		}

		const deleted = await deleteSekolahById(schoolId);
		if (!deleted) {
			return res.status(404).json({ message: "Sekolah not found" });
		}

		return res.json({ message: "Sekolah deleted" });
	} catch (error) {
		console.error("Delete sekolah error:", error);
		const parsedError = getSchoolErrorResponse(error);
		return res.status(parsedError.status).json({ message: parsedError.message });
	}
};

export const indexSchoolsWithStats = async (req, res) => {
	try {
		if (!isAdmin(req.user)) {
			return res.status(403).json({ message: "Forbidden: hanya admin" });
		}

		const data = await getSekolahsWithStats();
		return res.json(data);
	} catch (error) {
		console.error("Get sekolah with stats error:", error);
		const parsedError = getSchoolErrorResponse(error);
		return res.status(parsedError.status).json({ message: parsedError.message });
	}
};

export const exportSchoolsExcel = async (req, res) => {
	try {
		if (!isAdmin(req.user)) {
			return res.status(403).json({ message: "Forbidden: hanya admin" });
		}

		const schools = await getSekolahs();
		const rows = schools.map((item) => ({
			id_sekolah: item.id_sekolah,
			NPSN: item.NPSN,
			nama_sekolah: item.nama_sekolah,
			alamat: item.alamat,
			kepala_sekolah: item.kepala_sekolah,
		}));

		return sendExcel(res, rows, {
			sheetName: "Sekolah",
			filePrefix: "data-sekolah",
			fallbackMessage: "Data sekolah kosong",
		});
	} catch (error) {
		console.error("Export sekolah error:", error);
		const parsedError = getSchoolErrorResponse(error);
		return res.status(parsedError.status).json({ message: parsedError.message });
	}
};