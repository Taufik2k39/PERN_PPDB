import pool from "../config/db.js";

export const createSekolah = async (sekolah) => {
    const { NPSN, nama_sekolah, alamat, kepala_sekolah } = sekolah;
    const result = await pool.query(
        'INSERT INTO Sekolah (npsn, nama_sekolah, alamat, kepala_sekolah) VALUES ($1, $2, $3, $4) RETURNING id_sekolah, npsn, nama_sekolah, alamat, kepala_sekolah',
        [NPSN, nama_sekolah, alamat, kepala_sekolah]
    );
    // Standardize response ke uppercase NPSN untuk consistency frontend
    const { npsn, ...rest } = result.rows[0];
    return { ...rest, NPSN: npsn };
}

export const getSekolahs = async () => {
    const result = await pool.query(
        'SELECT id_sekolah, npsn, nama_sekolah, alamat, kepala_sekolah FROM Sekolah'
    );
    // Standardize response ke uppercase NPSN untuk consistency frontend
    return result.rows.map(row => {
        const { npsn, ...rest } = row;
        return { ...rest, NPSN: npsn };
    });
}

export const getSekolahById = async (id_sekolah) => {
    const result = await pool.query(
        'SELECT id_sekolah, npsn, nama_sekolah, alamat, kepala_sekolah FROM Sekolah WHERE id_sekolah = $1',
        [id_sekolah]
    );
    const row = result.rows[0];
    if (!row) return undefined;
    // Standardize response ke uppercase NPSN untuk consistency frontend
    const { npsn, ...rest } = row;
    return { ...rest, NPSN: npsn };
}

export const updateSekolahById = async (id_sekolah, sekolah) => {
    const { NPSN, nama_sekolah, alamat, kepala_sekolah } = sekolah;
    const result = await pool.query(
        'UPDATE Sekolah SET npsn = $1, nama_sekolah = $2, alamat = $3, kepala_sekolah = $4 WHERE id_sekolah = $5 RETURNING id_sekolah, npsn, nama_sekolah, alamat, kepala_sekolah',
        [NPSN, nama_sekolah, alamat, kepala_sekolah, id_sekolah]
    );
    // Standardize response ke uppercase NPSN untuk consistency frontend
    const { npsn, ...rest } = result.rows[0];
    return { ...rest, NPSN: npsn };
}

export const deleteSekolahById = async (id_sekolah) => {
    const result = await pool.query(
        'DELETE FROM Sekolah WHERE id_sekolah = $1 RETURNING id_sekolah',
        [id_sekolah]
    );
    return result.rows[0];
}

export const getSekolahsWithStats = async () => {
    /* Get total schools */
    const totalResult = await pool.query(
        "SELECT COUNT(*) as total FROM Sekolah"
    );
    const total_sekolah = parseInt(totalResult.rows[0].total);

    /* Get schools with complete data (kepala_sekolah IS NOT NULL) */
    const activeResult = await pool.query(
        "SELECT COUNT(*) as active FROM Sekolah WHERE kepala_sekolah IS NOT NULL"
    );
    const kepala_sekolah_aktif = parseInt(activeResult.rows[0].active);

    /* Get schools with incomplete data (kepala_sekolah IS NULL) */
    const incompleteResult = await pool.query(
        "SELECT COUNT(*) as incomplete FROM Sekolah WHERE kepala_sekolah IS NULL"
    );
    const belum_lengkap = parseInt(incompleteResult.rows[0].incomplete);

    /* Get all schools data */
    const schools = await getSekolahs();

    return {
        stats: {
            total_sekolah,
            kepala_sekolah_aktif,
            belum_lengkap
        },
        sekolah: schools
    };
}