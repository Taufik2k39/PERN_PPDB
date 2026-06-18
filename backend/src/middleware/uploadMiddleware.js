import fs from "fs";
import path from "path";
import multer from "multer";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const uploadsRootDir = path.resolve(__dirname, "../../uploads");
const uploadFolders = {
	sertifikat: "sertifikat",
	file_ijazah: "ijazah",
	foto_siswa: "foto",
	foto_admin_file: "foto",
};

const uploadDirectories = {
	sertifikat: path.join(uploadsRootDir, uploadFolders.sertifikat),
	file_ijazah: path.join(uploadsRootDir, uploadFolders.file_ijazah),
	foto_siswa: path.join(uploadsRootDir, uploadFolders.foto_siswa),
	foto_admin_file: path.join(uploadsRootDir, uploadFolders.foto_admin_file),
};

Object.values(uploadDirectories).forEach((dirPath) => {
	fs.mkdirSync(dirPath, { recursive: true });
});

const allowedMimeTypesByField = {
	sertifikat: ["application/pdf", "image/jpeg", "image/png"],
	file_ijazah: ["application/pdf", "image/jpeg", "image/png"],
	foto_siswa: ["image/jpeg", "image/png", "image/webp"],
	foto_admin_file: ["image/jpeg", "image/png", "image/webp"],
};

const storage = multer.diskStorage({
	destination: (_req, file, cb) => {
		const destinationDir = uploadDirectories[file.fieldname] || uploadDirectories.sertifikat;
		cb(null, destinationDir);
	},
	filename: (_req, file, cb) => {
		const ext = path.extname(file.originalname || "").toLowerCase();
		const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
		cb(null, `${file.fieldname}-${unique}${ext}`);
	},
});

const fileFilter = (_req, file, cb) => {
	const allowedMimeTypes = allowedMimeTypesByField[file.fieldname];

	if (!allowedMimeTypes) {
		return cb(new Error(`Field file tidak didukung: ${file.fieldname}`), false);
	}

	if (allowedMimeTypes.includes(file.mimetype)) {
		return cb(null, true);
	}

	if (file.fieldname === "foto_siswa" || file.fieldname === "foto_admin_file") {
		return cb(new Error("Format foto tidak didukung. Gunakan JPG/PNG/WEBP."), false);
	}

	return cb(new Error("Format dokumen tidak didukung. Gunakan PDF/JPG/PNG."), false);
};

export const uploadStudentDocuments = multer({
	storage,
	fileFilter,
	limits: {
		fileSize: 5 * 1024 * 1024,
	},
});

export const uploadStudentDocumentsFields = uploadStudentDocuments.fields([
	{ name: "sertifikat", maxCount: 1 },
	{ name: "file_ijazah", maxCount: 1 },
	{ name: "foto_siswa", maxCount: 1 },
]);

export const uploadSertifikat = uploadStudentDocuments;
export const uploadAdminPhoto = uploadStudentDocuments.single("foto_admin_file");
