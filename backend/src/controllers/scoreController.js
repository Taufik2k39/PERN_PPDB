import {
	createScore,
	getScores,
	getScoreById,
	updateScoreById,
	deleteScoreById,
} from "../models/scoreModel.js";
import { sendExcel } from "../utils/excel.js";

const getScoreErrorResponse = (error) => {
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
			message: "Schema nilai ujian belum siap.",
		};
	}

	return {
		status: 500,
		message: "Internal server error",
	};
};

const isAdmin = (user) => user?.role === "administrator" || user?.role === "admin";
const isStudent = (user) => user?.role === "siswa";
const getStudentIdFromToken = (user) => user?.id_siswa ?? user?.id ?? null;

const toNumber = (value) => Number(value ?? 0);

const calculateAverage = (matematika, bahasa_indonesia, bahasa_inggris, kejuruan) => {
	const total =
		toNumber(matematika) +
		toNumber(bahasa_indonesia) +
		toNumber(bahasa_inggris) +
		toNumber(kejuruan);
	return Number((total / 4).toFixed(2));
};

export const createSkor = async (req, res) => {
	try {
		if (!isStudent(req.user)) {
			return res.status(403).json({ message: "Forbidden: hanya siswa" });
		}

		const { id_nilai, matematika, bahasa_indonesia, bahasa_inggris, kejuruan, ipa_s, rata_rata } = req.body;
		const nilaiKejuruan = kejuruan ?? ipa_s; 
		const id_siswa = getStudentIdFromToken(req.user);

		const requiredValues = [matematika, bahasa_indonesia, bahasa_inggris, nilaiKejuruan];
		if (!id_siswa || requiredValues.some((value) => value === undefined || value === null)) {
			return res.status(400).json({ message: "Semua nilai ujian wajib diisi" });
		}

		const score = await createScore({
			id_nilai,
			id_siswa,
			matematika,
			bahasa_indonesia,
			bahasa_inggris,
			kejuruan: nilaiKejuruan,
			rata_rata:
				rata_rata !== undefined && rata_rata !== null
					? Number(rata_rata)
					: calculateAverage(matematika, bahasa_indonesia, bahasa_inggris, nilaiKejuruan),
		});

		return res.status(201).json(score);
	} catch (error) {
		console.error("Create score error:", error);
		const parsedError = getScoreErrorResponse(error);
		return res.status(parsedError.status).json({ message: parsedError.message });
	}
};

export const indexSkor = async (req, res) => {
	try {
		const scores = await getScores();

		// Helper untuk menghitung statistik
		const calculateStats = (data) => {
			if (data.length === 0) {
				return {
					totalData: 0,
					rataRataUmum: 0,
					nilaiTertinggi: 0,
				};
			}

			const totalData = data.length;
			const rataRataUmum = Number(
				(data.reduce((sum, item) => sum + Number(item.rata_rata), 0) / totalData).toFixed(2)
			);
			const nilaiTertinggi = Math.max(...data.map((item) => Number(item.rata_rata)));

			return {
				totalData,
				rataRataUmum,
				nilaiTertinggi,
			};
		};

		if (isAdmin(req.user)) {
			const stats = calculateStats(scores);
			return res.json({
				statistics: stats,
				items: scores,
			});
		}

		if (isStudent(req.user)) {
			const studentId = getStudentIdFromToken(req.user);
			const ownScores = scores.filter((item) => Number(item.id_siswa) === Number(studentId));
			const stats = calculateStats(ownScores);
			return res.json({
				statistics: stats,
				items: ownScores,
			});
		}

		return res.status(403).json({ message: "Forbidden" });
	} catch (error) {
		console.error("Get scores error:", error);
		const parsedError = getScoreErrorResponse(error);
		return res.status(parsedError.status).json({ message: parsedError.message });
	}
};

export const showSkor = async (req, res) => {
	try {
		const score = await getScoreById(req.params.id);
		if (!score) {
			return res.status(404).json({ message: "Score not found" });
		}

		if (isAdmin(req.user)) {
			return res.json(score);
		}

		if (isStudent(req.user)) {
			const studentId = getStudentIdFromToken(req.user);
			if (Number(score.id_siswa) !== Number(studentId)) {
				return res.status(403).json({ message: "Forbidden: bukan data nilai Anda" });
			}

			return res.json(score);
		}

		return res.status(403).json({ message: "Forbidden" });
	} catch (error) {
		console.error("Get score detail error:", error);
		const parsedError = getScoreErrorResponse(error);
		return res.status(parsedError.status).json({ message: parsedError.message });
	}
};

export const editSkor = async (req, res) => {
	try {
		if (!isStudent(req.user)) {
			return res.status(403).json({ message: "Forbidden: hanya siswa" });
		}

		const score = await getScoreById(req.params.id);
		if (!score) {
			return res.status(404).json({ message: "Score not found" });
		}

		const studentId = getStudentIdFromToken(req.user);
		if (Number(score.id_siswa) !== Number(studentId)) {
			return res.status(403).json({ message: "Forbidden: bukan data nilai Anda" });
		}

		const { matematika, bahasa_indonesia, bahasa_inggris, kejuruan, ipa_s, rata_rata } = req.body;
		const nextMatematika = matematika ?? score.matematika;
		const nextBahasaIndonesia = bahasa_indonesia ?? score.bahasa_indonesia;
		const nextBahasaInggris = bahasa_inggris ?? score.bahasa_inggris;
		const nextKejuruan = kejuruan ?? ipa_s ?? score.kejuruan; // terima alias ipa_s

		const updated = await updateScoreById(req.params.id, {
			id_siswa: score.id_siswa,
			matematika: nextMatematika,
			bahasa_indonesia: nextBahasaIndonesia,
			bahasa_inggris: nextBahasaInggris,
			kejuruan: nextKejuruan,
			rata_rata:
				rata_rata !== undefined && rata_rata !== null
					? Number(rata_rata)
					: calculateAverage(nextMatematika, nextBahasaIndonesia, nextBahasaInggris, nextKejuruan),
		});

		return res.json(updated);
	} catch (error) {
		console.error("Update score error:", error);
		const parsedError = getScoreErrorResponse(error);
		return res.status(parsedError.status).json({ message: parsedError.message });
	}
};

export const removeSkor = async (req, res) => {
	try {
		if (!isStudent(req.user)) {
			return res.status(403).json({ message: "Forbidden: hanya siswa" });
		}

		const score = await getScoreById(req.params.id);
		if (!score) {
			return res.status(404).json({ message: "Score not found" });
		}

		const studentId = getStudentIdFromToken(req.user);
		if (Number(score.id_siswa) !== Number(studentId)) {
			return res.status(403).json({ message: "Forbidden: bukan data nilai Anda" });
		}

		await deleteScoreById(req.params.id);
		return res.json({ message: "Score deleted" });
	} catch (error) {
		console.error("Delete score error:", error);
		const parsedError = getScoreErrorResponse(error);
		return res.status(parsedError.status).json({ message: parsedError.message });
	}
};

export const exportScoresExcel = async (req, res) => {
	try {
		if (!isAdmin(req.user)) {
			return res.status(403).json({ message: "Forbidden: hanya admin" });
		}

		const scores = await getScores();
		const rows = scores.map((item) => ({
			id_nilai: item.id_nilai,
			id_siswa: item.id_siswa,
			nisn: item.nisn,
			nama: item.nama,
			tempat_lahir: item.tempat_lahir,
			tanggal_lahir: item.tanggal_lahir,
			alamat: item.alamat,
			matematika: item.matematika,
			bahasa_indonesia: item.bahasa_indonesia,
			bahasa_inggris: item.bahasa_inggris,
			kejuruan: item.kejuruan,
			rata_rata: item.rata_rata,
		}));

		return sendExcel(res, rows, {
			sheetName: "Nilai Ujian",
			filePrefix: "data-nilai",
			fallbackMessage: "Data nilai kosong",
		});
	} catch (error) {
		console.error("Export nilai error:", error);
		const parsedError = getScoreErrorResponse(error);
		return res.status(parsedError.status).json({ message: parsedError.message });
	}
};