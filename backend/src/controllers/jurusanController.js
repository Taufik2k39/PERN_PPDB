import {
	createJurusan,
	getJurusan,
	getJurusanById,
	updateJurusanById,
	deleteJurusanById,
} from "../models/jurusanModel.js";
import { getSekolahById } from "../models/schoolModel.js";
import { sendExcel } from "../utils/excel.js";

const getJurusanErrorResponse = (error) => {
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
			message: "Schema jurusan belum siap.",
		};
	}

	if (error?.code === "23503") {
		return {
			status: 400,
			message: "ID sekolah tidak valid atau tidak ditemukan.",
		};
	}

	if (error?.code === "22P02") {
		return {
			status: 400,
			message: "Format ID tidak valid.",
		};
	}

	if (error?.code === "23502") {
		return {
			status: 400,
			message: "Data wajib belum lengkap.",
		};
	}

	return {
		status: 500,
		message: "Internal server error",
	};
};

const isAdmin = (user) => user?.role === "administrator" || user?.role === "admin";

export const createPathway = async (req, res) => {
	try {
		if (!isAdmin(req.user)) {
			return res.status(403).json({ message: "Forbidden: hanya admin" });
		}

		const { id_jurusan, id_sekolah, nama_jurusan, kuota } = req.body;
		const parsedSchoolId = Number(id_sekolah);
		const normalizedNamaJurusan = typeof nama_jurusan === "string" ? nama_jurusan.trim() : "";

		if (!Number.isInteger(parsedSchoolId) || parsedSchoolId <= 0 || !normalizedNamaJurusan) {
			return res.status(400).json({ message: "ID sekolah dan nama jurusan wajib diisi" });
		}

		const school = await getSekolahById(parsedSchoolId);
		if (!school) {
			return res.status(400).json({ message: "ID sekolah tidak ditemukan" });
		}

		const parsedKuota = kuota === undefined || kuota === null || kuota === "" ? null : Number(kuota);
		if (parsedKuota !== null && Number.isNaN(parsedKuota)) {
			return res.status(400).json({ message: "Kuota harus berupa angka" });
		}

		const jurusan = await createJurusan({
			id_jurusan,
			id_sekolah: parsedSchoolId,
			nama_jurusan: normalizedNamaJurusan,
			kuota: parsedKuota,
		});
		return res.status(201).json(jurusan);
	} catch (error) {
		console.error("Create jurusan error:", error);
		const parsedError = getJurusanErrorResponse(error);
		return res.status(parsedError.status).json({ message: parsedError.message });
	}
};

export const indexPathway = async (req, res) => {
	try {
		if (!isAdmin(req.user)) {
			return res.status(403).json({ message: "Forbidden: hanya admin" });
		}

		const list = await getJurusan();
		return res.json(list);
	} catch (error) {
		console.error("Get jurusan error:", error);
		const parsedError = getJurusanErrorResponse(error);
		return res.status(parsedError.status).json({ message: parsedError.message });
	}
};

export const showPathway = async (req, res) => {
	try {
		if (!isAdmin(req.user)) {
			return res.status(403).json({ message: "Forbidden: hanya admin" });
		}

		const jurusan = await getJurusanById(req.params.id);
		if (!jurusan) {
			return res.status(404).json({ message: "Jurusan not found" });
		}

		return res.json(jurusan);
	} catch (error) {
		console.error("Get jurusan detail error:", error);
		const parsedError = getJurusanErrorResponse(error);
		return res.status(parsedError.status).json({ message: parsedError.message });
	}
};

export const editPathway = async (req, res) => {
	try {
		if (!isAdmin(req.user)) {
			return res.status(403).json({ message: "Forbidden: hanya admin" });
		}

		const pathwayId = Number(req.params.id);
		if (!Number.isInteger(pathwayId) || pathwayId <= 0) {
			return res.status(400).json({ message: "ID jurusan tidak valid" });
		}

		const current = await getJurusanById(pathwayId);
		if (!current) {
			return res.status(404).json({ message: "Jurusan not found" });
		}

		const { id_sekolah, nama_jurusan, kuota } = req.body;
		const resolvedSchoolId =
			id_sekolah === undefined || id_sekolah === null || id_sekolah === ""
				? current.id_sekolah
				: Number(id_sekolah);

		if (!Number.isInteger(resolvedSchoolId) || resolvedSchoolId <= 0) {
			return res.status(400).json({ message: "ID sekolah tidak valid" });
		}

		const school = await getSekolahById(resolvedSchoolId);
		if (!school) {
			return res.status(400).json({ message: "ID sekolah tidak ditemukan" });
		}

		const normalizedNamaJurusan =
			typeof nama_jurusan === "string" && nama_jurusan.trim()
				? nama_jurusan.trim()
				: current.nama_jurusan;
		const parsedKuota = kuota === undefined || kuota === null || kuota === "" ? current.kuota : Number(kuota);
		if (Number.isNaN(parsedKuota)) {
			return res.status(400).json({ message: "Kuota harus berupa angka" });
		}

		const jurusan = await updateJurusanById(pathwayId, {
			id_sekolah: resolvedSchoolId,
			nama_jurusan: normalizedNamaJurusan,
			kuota: parsedKuota,
		});

		return res.json(jurusan);
	} catch (error) {
		console.error("Update jurusan error:", error);
		const parsedError = getJurusanErrorResponse(error);
		return res.status(parsedError.status).json({ message: parsedError.message });
	}
};

export const removePathway = async (req, res) => {
	try {
		if (!isAdmin(req.user)) {
			return res.status(403).json({ message: "Forbidden: hanya admin" });
		}

		const deleted = await deleteJurusanById(req.params.id);
		if (!deleted) {
			return res.status(404).json({ message: "Jurusan not found" });
		}

		return res.json({ message: "Jurusan deleted" });
	} catch (error) {
		console.error("Delete jurusan error:", error);
		const parsedError = getJurusanErrorResponse(error);
		return res.status(parsedError.status).json({ message: parsedError.message });
	}
};

export const exportPathwaysExcel = async (req, res) => {
	try {
		if (!isAdmin(req.user)) {
			return res.status(403).json({ message: "Forbidden: hanya admin" });
		}

		const list = await getJurusan();
		const rows = list.map((item) => ({
			id_jurusan: item.id_jurusan,
			id_sekolah: item.id_sekolah,
			nama_jurusan: item.nama_jurusan,
			kuota: item.kuota,
		}));

		return sendExcel(res, rows, {
			sheetName: "Jurusan",
			filePrefix: "data-jurusan",
			fallbackMessage: "Data jurusan kosong",
		});
	} catch (error) {
		console.error("Export jurusan error:", error);
		const parsedError = getJurusanErrorResponse(error);
		return res.status(parsedError.status).json({ message: parsedError.message });
	}
};