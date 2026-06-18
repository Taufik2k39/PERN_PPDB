import pool from "../config/db.js";

export const createReg = async (registration) => {
    const {
        id_siswa,
        id_jurusan,
        biaya_pendaftaran = 150000,
        bukti_pembayaran = null,
        tombol_submit = true,
    } = registration;

    const hasExistingRegistration = await pool.query(
        `SELECT id_pendaftaran
         FROM Pendaftaran
         WHERE id_siswa = $1
         AND status IN ('pending', 'Menunggu Konfirmasi', 'Diterima')
         LIMIT 1`,
        [id_siswa]
    );

    if (hasExistingRegistration.rows[0]) {
        const error = new Error("Siswa sudah memiliki pendaftaran aktif");
        error.code = "REGISTRATION_EXISTS";
        throw error;
    }

    const result = await pool.query(
        `INSERT INTO Pendaftaran (
            id_siswa,
            id_jurusan,
            nama,
            asal_sekolah,
            nilai_rata_rata,
            matematika,
            bahasa_indonesia,
            bahasa_inggris,
            kejuruan,
            nama_sekolah,
            nama_jurusan,
            biaya_pendaftaran,
            bukti_pembayaran,
            tanggal_daftar,
            tombol_submit,
            status
        )
        SELECT
            s.id_siswa,
            j.id_jurusan,
            COALESCE(NULLIF(TRIM(s.nama), ''), 'Siswa'),
            COALESCE(NULLIF(TRIM(s.asal_sekolah), ''), '-'),
            s.nilai_rata_rata,
            n.matematika,
            n.bahasa_indonesia,
            n.bahasa_inggris,
            n.kejuruan,
            sc.nama_sekolah,
            j.nama_jurusan,
            $3,
            $4,
            CURRENT_DATE,
            $5,
            'Menunggu Konfirmasi'
        FROM Siswa s
        JOIN Jurusan j ON j.id_jurusan = $2
        JOIN Sekolah sc ON sc.id_sekolah = j.id_sekolah
        LEFT JOIN Nilai_Ujian n ON n.id_siswa = s.id_siswa
        WHERE s.id_siswa = $1
        RETURNING id_pendaftaran, id_siswa, id_jurusan, nama, asal_sekolah, nilai_rata_rata, matematika, bahasa_indonesia, bahasa_inggris, kejuruan, nama_sekolah, nama_jurusan, biaya_pendaftaran, bukti_pembayaran, tanggal_daftar, tombol_submit, tombol_konfirmasi, status`,
        [id_siswa, id_jurusan, biaya_pendaftaran, bukti_pembayaran, tombol_submit]
    );

    return result.rows[0] || null;
}

export const indexReg = async (search = "") => {
    const keyword = String(search || "").trim();

    if (!keyword) {
        const result = await pool.query(
            `SELECT p.id_pendaftaran, p.id_siswa, p.id_jurusan, s.nama AS nama_siswa, s.asal_sekolah, COALESCE(p.nama_jurusan, j.nama_jurusan) AS nama_jurusan, COALESCE(p.nama_sekolah, sc.nama_sekolah) AS nama_sekolah, p.tanggal_daftar, p.status
             FROM Pendaftaran p
             JOIN Siswa s ON p.id_siswa = s.id_siswa
             JOIN Jurusan j ON p.id_jurusan = j.id_jurusan
             JOIN Sekolah sc ON j.id_sekolah = sc.id_sekolah`
        );
        return result.rows;
    }

    const like = `%${keyword}%`;
    const result = await pool.query(
        `SELECT p.id_pendaftaran, p.id_siswa, p.id_jurusan, s.nama AS nama_siswa, s.asal_sekolah, COALESCE(p.nama_jurusan, j.nama_jurusan) AS nama_jurusan, COALESCE(p.nama_sekolah, sc.nama_sekolah) AS nama_sekolah, p.tanggal_daftar, p.status
         FROM Pendaftaran p
         JOIN Siswa s ON p.id_siswa = s.id_siswa
         JOIN Jurusan j ON p.id_jurusan = j.id_jurusan
         JOIN Sekolah sc ON j.id_sekolah = sc.id_sekolah
         WHERE s.nama ILIKE $1
            OR COALESCE(p.nama_sekolah, sc.nama_sekolah) ILIKE $1
            OR COALESCE(p.nama_jurusan, j.nama_jurusan) ILIKE $1`,
        [like]
    );
    return result.rows;
}

export const indexRegByStudentId = async (id_siswa) => {
    const result = await pool.query(
        `SELECT p.id_pendaftaran, p.id_siswa, p.id_jurusan, s.nama AS nama_siswa, s.asal_sekolah, COALESCE(p.nama_jurusan, j.nama_jurusan) AS nama_jurusan, COALESCE(p.nama_sekolah, sc.nama_sekolah) AS nama_sekolah, p.tanggal_daftar, p.status
         FROM Pendaftaran p
         JOIN Siswa s ON p.id_siswa = s.id_siswa
         JOIN Jurusan j ON p.id_jurusan = j.id_jurusan
         JOIN Sekolah sc ON j.id_sekolah = sc.id_sekolah
         WHERE p.id_siswa = $1
         ORDER BY p.id_pendaftaran DESC`,
        [id_siswa]
    );

    return result.rows;
}

export const showReg = async (id_pendaftaran) => {
    const result = await pool.query(
        `SELECT p.id_pendaftaran, p.id_siswa, p.id_jurusan, s.nama AS nama_siswa, s.nisn, s.asal_sekolah, s.nilai_rata_rata, n.matematika, n.bahasa_indonesia, n.bahasa_inggris, n.kejuruan, COALESCE(p.nama_sekolah, sc.nama_sekolah) AS nama_sekolah, COALESCE(p.nama_jurusan, j.nama_jurusan) AS nama_jurusan, p.tanggal_daftar, p.status
         FROM Pendaftaran p
         JOIN Siswa s ON p.id_siswa = s.id_siswa
         LEFT JOIN Nilai_Ujian n ON s.id_siswa = n.id_siswa
         JOIN Jurusan j ON p.id_jurusan = j.id_jurusan
         JOIN Sekolah sc ON j.id_sekolah = sc.id_sekolah
         WHERE p.id_pendaftaran = $1`,
        [id_pendaftaran]
    );
    return result.rows[0];
}

export const editReg = async (id_pendaftaran, nama_sekolah, nama_jurusan) => {
    const result = await pool.query(
        'UPDATE Pendaftaran SET nama_sekolah = $1, nama_jurusan = $2, updated_at = NOW() WHERE id_pendaftaran = $3 RETURNING id_pendaftaran, id_siswa, id_jurusan, nama_sekolah, nama_jurusan',
        [nama_sekolah, nama_jurusan, id_pendaftaran]
    );
    return result.rows[0];
}

export const removeReg = async (id_pendaftaran) => {
    const result = await pool.query(
        "DELETE FROM Pendaftaran WHERE id_pendaftaran = $1 RETURNING id_pendaftaran",
        [id_pendaftaran]
    );
    return result.rows[0];
}

export const confirmReg = async (id_pendaftaran) => {
    const result = await pool.query(
        "UPDATE Pendaftaran SET tombol_konfirmasi = TRUE, updated_at = NOW() WHERE id_pendaftaran = $1 RETURNING id_pendaftaran, id_siswa, id_jurusan, tombol_submit, tombol_konfirmasi, status",
        [id_pendaftaran]
    );
    return result.rows[0];
}

export const acceptReg = async (id_pendaftaran) => {
    const result = await pool.query(
        "UPDATE Pendaftaran SET status = 'Diterima', updated_at = NOW() WHERE id_pendaftaran = $1 RETURNING id_pendaftaran, id_siswa, id_jurusan, status",
        [id_pendaftaran]
    );
    return result.rows[0];
}

export const rejectReg = async (id_pendaftaran) => {
    const result = await pool.query(
        "UPDATE Pendaftaran SET status = 'Ditolak', updated_at = NOW() WHERE id_pendaftaran = $1 RETURNING id_pendaftaran, id_siswa, id_jurusan, status",
        [id_pendaftaran]
    );
    return result.rows[0];
}

