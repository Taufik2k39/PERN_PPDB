import pool from "../config/db.js";

export const createJurusan = async (jurusan) => {
    const { id_sekolah, nama_jurusan, kuota } = jurusan;
    const result = await pool.query(
        "INSERT INTO Jurusan (id_sekolah, nama_jurusan, kuota) VALUES ($1, $2, $3) RETURNING id_jurusan, id_sekolah, nama_jurusan, kuota",
        [id_sekolah, nama_jurusan, kuota]
    );
    return result.rows[0];
}

export const getJurusan = async () => {
    const result = await pool.query(
        "SELECT id_jurusan, id_sekolah, nama_jurusan, kuota FROM Jurusan"
    );
    return result.rows;
}

export const getFirstAvailableJurusan = async () => {
    const result = await pool.query(
        `SELECT id_jurusan, id_sekolah, nama_jurusan, kuota
         FROM Jurusan
         WHERE kuota > 0
         ORDER BY id_jurusan ASC
         LIMIT 1`
    );

    return result.rows[0] || null;
}

export const getFirstJurusan = async () => {
    const result = await pool.query(
        `SELECT id_jurusan, id_sekolah, nama_jurusan, kuota
         FROM Jurusan
         ORDER BY id_jurusan ASC
         LIMIT 1`
    );

    return result.rows[0] || null;
}

// get jurusan berdasarkan id sekolah dan jurusan tersedia
export const getJurusanBySchoolId = async (id_sekolah) => {
    const result = await pool.query(
        "SELECT id_jurusan, id_sekolah, nama_jurusan, kuota FROM Jurusan WHERE id_sekolah = $1 AND kuota > 0",
        [id_sekolah]
    );
    return result.rows;
}

export const getJurusanById = async (id_jurusan) => {
    const result = await pool.query(
        "SELECT id_jurusan, id_sekolah, nama_jurusan, kuota FROM Jurusan WHERE id_jurusan = $1",
        [id_jurusan]
    );
    return result.rows[0];
}

export const updateJurusanById = async (id_jurusan, jurusan) => {
    const { id_sekolah, nama_jurusan, kuota } = jurusan;
    const result = await pool.query(
        "UPDATE Jurusan SET id_sekolah = $1, nama_jurusan = $2, kuota = $3 WHERE id_jurusan = $4 RETURNING id_jurusan, id_sekolah, nama_jurusan, kuota",
        [id_sekolah, nama_jurusan, kuota, id_jurusan]
    );
    return result.rows[0];
}

export const deleteJurusanById = async (id_jurusan) => {
    const result = await pool.query(
        "DELETE FROM Jurusan WHERE id_jurusan = $1 RETURNING id_jurusan",
        [id_jurusan]
    );
    return result.rows[0];
}