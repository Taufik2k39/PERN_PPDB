import jwt from "jsonwebtoken";
import pool from "../config/db.js";
import {
	createUserAdmin,
	countUserAdmins,
	getUserAdminByEmail,
	getUserAdminById,
	getUserAdminAuthById,
	updateUserAdminById,
	deleteUserAdminById,
} from "../models/userAdminModel.js";
import { hashPassword, comparePassword } from "../utils/hash.js";

const JWT_SECRET = process.env.JWT_SECRET || "secretkey";

const getAdminErrorResponse = (error, fallbackMessage) => {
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
			status: 400,
			message: "Email atau username sudah digunakan.",
		};
	}

	return {
		status: 500,
		message: fallbackMessage,
	};
};

const isAdmin = (user) => user?.role === "administrator" || user?.role === "admin";

const getAdminIdFromToken = (user) => user?.id_admin ?? user?.id ?? null;

export const registerAdmin = async (req, res) => {
	try {
		const { nama_admin, username, email, password, foto_admin, role } = req.body;
		const uploadedPhotoPath = req.file ? `/uploads/foto/${req.file.filename}` : null;
		const token = req.headers.authorization?.split(" ")[1];
		let requester = req.user;
		const totalAdmins = await countUserAdmins();
		const bootstrapMode = totalAdmins === 0;

		if (!bootstrapMode && !requester && token) {
			try {
				requester = jwt.verify(token, JWT_SECRET);
			} catch {
				requester = null;
			}
		}

		if (!bootstrapMode && !isAdmin(requester)) {
			return res.status(403).json({ message: "Forbidden: hanya admin" });
		}

		if (!nama_admin || !username || !email || !password) {
			return res.status(400).json({
				message: "Nama admin, username, email, dan password wajib diisi",
			});
		}

		const existingAdmin = await getUserAdminByEmail(email);
		if (existingAdmin) {
			return res.status(400).json({ message: "Email already exists" });
		}

		const passwordHash = await hashPassword(password);
		const admin = await createUserAdmin({
			nama_admin,
			username,
			email,
			password: passwordHash,
			foto_admin: uploadedPhotoPath || foto_admin || null,
			role: bootstrapMode ? "administrator" : (isAdmin(requester) ? role || "administrator" : "administrator"),
		});

		return res.status(201).json(admin);
	} catch (error) {
		const parsedError = getAdminErrorResponse(error, "Failed to register admin");
		console.error("Register admin error:", error);
		return res.status(parsedError.status).json({ message: parsedError.message });
	}
};

export const loginAdmin = async (req, res) => {
	try {
		const { email, password } = req.body;

		if (!email || !password) {
			return res.status(400).json({ message: "Email dan password wajib diisi" });
		}

		const admin = await getUserAdminByEmail(email);
		if (!admin) {
			return res.status(400).json({ message: "Invalid credentials" });
		}

		const isMatch = await comparePassword(password, admin.password);
		if (!isMatch) {
			return res.status(400).json({ message: "Invalid credentials" });
		}

		const token = jwt.sign(
			{
				id_admin: admin.id_admin,
				email: admin.email,
				role: admin.role || "administrator",
			},
			JWT_SECRET,
			{ expiresIn: "1h" }
		);

		return res.json({ token });
	} catch (error) {
		const parsedError = getAdminErrorResponse(error, "Failed to login admin");
		console.error("Login admin error:", error);
		return res.status(parsedError.status).json({ message: parsedError.message });
	}
};

export const meAdmin = async (req, res) => {
	try {
		if (!isAdmin(req.user)) {
			return res.status(403).json({ message: "Forbidden: hanya admin" });
		}

		const adminId = getAdminIdFromToken(req.user);
		if (!adminId) {
			return res.status(401).json({ message: "Unauthorized" });
		}

		const admin = await getUserAdminById(adminId);
		if (!admin) {
			return res.status(404).json({ message: "Admin not found" });
		}

		return res.json(admin);
	} catch (error) {
		const parsedError = getAdminErrorResponse(error, "Failed to fetch admin profile");
		console.error("Get admin profile error:", error);
		return res.status(parsedError.status).json({ message: parsedError.message });
	}
};

export const updateMeAdmin = async (req, res) => {
	try {
		if (!isAdmin(req.user)) {
			return res.status(403).json({ message: "Forbidden: hanya admin" });
		}

		const adminId = getAdminIdFromToken(req.user);
		if (!adminId) {
			return res.status(401).json({ message: "Unauthorized" });
		}

		const currentAdmin = await getUserAdminAuthById(adminId);
		if (!currentAdmin) {
			return res.status(404).json({ message: "Admin not found" });
		}

		const { nama_admin, username, email, password, foto_admin, role } = req.body;
		const targetEmail = email || currentAdmin.email;
		const uploadedPhotoPath = req.file ? `/uploads/foto/${req.file.filename}` : null;

		const existingByEmail = await getUserAdminByEmail(targetEmail);
		if (existingByEmail && Number(existingByEmail.id_admin) !== Number(adminId)) {
			return res.status(400).json({ message: "Email already exists" });
		}

		const passwordHash = password ? await hashPassword(password) : currentAdmin.password;

		const updatedAdmin = await updateUserAdminById(adminId, {
			nama_admin: nama_admin || currentAdmin.nama_admin,
			username: username || currentAdmin.username,
			email: targetEmail,
			password: passwordHash,
			foto_admin: uploadedPhotoPath || foto_admin || currentAdmin.foto_admin,
			role: role || currentAdmin.role || "administrator",
		});

		if (!updatedAdmin) {
			return res.status(404).json({ message: "Admin not found" });
		}

		return res.json(updatedAdmin);
	} catch (error) {
		const parsedError = getAdminErrorResponse(error, "Failed to update admin profile");
		console.error("Update admin profile error:", error);
		return res.status(parsedError.status).json({ message: parsedError.message });
	}
};

export const removeMeAdmin = async (req, res) => {
	try {
		if (!isAdmin(req.user)) {
			return res.status(403).json({ message: "Forbidden: hanya admin" });
		}

		const adminId = getAdminIdFromToken(req.user);
		if (!adminId) {
			return res.status(401).json({ message: "Unauthorized" });
		}

		const deletedAdmin = await deleteUserAdminById(adminId);
		if (!deletedAdmin) {
			return res.status(404).json({ message: "Admin not found" });
		}

		return res.json({ message: "Akun admin berhasil dihapus" });
	} catch (error) {
		const parsedError = getAdminErrorResponse(error, "Failed to delete admin profile");
		console.error("Delete admin profile error:", error);
		return res.status(parsedError.status).json({ message: parsedError.message });
	}
};

export const showAdmin = async (req, res) => {
	try {
		if (!isAdmin(req.user)) {
			return res.status(403).json({ message: "Forbidden: hanya admin" });
		}

		const { id } = req.params;

		if (!id) {
			return res.status(400).json({ message: "ID admin wajib diisi" });
		}

		const admin = await getUserAdminById(id);
		if (!admin) {
			return res.status(404).json({ message: "Admin not found" });
		}

		return res.json(admin);
	} catch (error) {
		const parsedError = getAdminErrorResponse(error, "Failed to fetch admin");
		console.error("Get admin error:", error);
		return res.status(parsedError.status).json({ message: parsedError.message });
	}
};

export const editAdmin = async (req, res) => {
	try {
		if (!isAdmin(req.user)) {
			return res.status(403).json({ message: "Forbidden: hanya admin" });
		}

		const { id } = req.params;

		if (!id) {
			return res.status(400).json({ message: "ID admin wajib diisi" });
		}

		const targetAdmin = await getUserAdminAuthById(id);
		if (!targetAdmin) {
			return res.status(404).json({ message: "Admin not found" });
		}

		const { nama_admin, username, email, password, foto_admin, role } = req.body;
		const targetEmail = email || targetAdmin.email;
		const uploadedPhotoPath = req.file ? `/uploads/foto/${req.file.filename}` : null;

		const existingByEmail = await getUserAdminByEmail(targetEmail);
		if (existingByEmail && Number(existingByEmail.id_admin) !== Number(id)) {
			return res.status(400).json({ message: "Email already exists" });
		}

		const passwordHash = password ? await hashPassword(password) : targetAdmin.password;

		const updatedAdmin = await updateUserAdminById(id, {
			nama_admin: nama_admin || targetAdmin.nama_admin,
			username: username || targetAdmin.username,
			email: targetEmail,
			password: passwordHash,
			foto_admin: uploadedPhotoPath || foto_admin || targetAdmin.foto_admin,
			role: role || targetAdmin.role || "administrator",
		});

		if (!updatedAdmin) {
			return res.status(404).json({ message: "Admin not found" });
		}

		return res.json(updatedAdmin);
	} catch (error) {
		const parsedError = getAdminErrorResponse(error, "Failed to update admin");
		console.error("Update admin error:", error);
		return res.status(parsedError.status).json({ message: parsedError.message });
	}
};

export const register = registerAdmin;
export const login = loginAdmin;
export const me = meAdmin;
export const updateMe = updateMeAdmin;
export const removeMe = removeMeAdmin;
export const show = showAdmin;
export const edit = editAdmin;
