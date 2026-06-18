import pool from "../config/db.js";

export const createUserAdmin = async (userAdmin) => {
    const { nama_admin, username, email, password, foto_admin, role } = userAdmin;
    const result = await pool.query(
        "INSERT INTO User_Admin (nama_admin, username, email, password, foto_admin, role) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id_admin, nama_admin, username, email, foto_admin, role",
        [nama_admin, username, email, password, foto_admin, role]
    );
    return result.rows[0];
}

export const getUserAdminByEmail = async (email) => {
    const result = await pool.query(
        "SELECT * FROM User_Admin WHERE email = $1",
        [email]
    );
    return result.rows[0];
}

export const getUserAdminById = async (id_admin) => {
    const result = await pool.query(
        "SELECT id_admin, nama_admin, username, email, foto_admin, role FROM User_Admin WHERE id_admin = $1",
        [id_admin]
    );
    return result.rows[0];
}

export const getUserAdminAuthById = async (id_admin) => {
    const result = await pool.query(
        "SELECT id_admin, nama_admin, username, email, password, foto_admin, role FROM User_Admin WHERE id_admin = $1",
        [id_admin]
    );
    return result.rows[0];
}

export const updateUserAdminById = async (id_admin, userAdmin) => {
    const { nama_admin, username, email, password, foto_admin, role } = userAdmin;
    const result = await pool.query(
        "UPDATE User_Admin SET nama_admin = $1, username = $2, email = $3, password = $4, foto_admin = $5, role = $6, updated_at = NOW() WHERE id_admin = $7 RETURNING id_admin, nama_admin, username, email, foto_admin, role",
        [nama_admin, username, email, password, foto_admin, role, id_admin]
    );
    return result.rows[0];
}

export const deleteUserAdminById = async (id_admin) => {
    const result = await pool.query(
        "DELETE FROM User_Admin WHERE id_admin = $1 RETURNING id_admin",
        [id_admin]
    );
    return result.rows[0];
}

export const countUserAdmins = async () => {
    const result = await pool.query("SELECT COUNT(*)::int AS total FROM User_Admin");
    return result.rows[0]?.total ?? 0;
}

