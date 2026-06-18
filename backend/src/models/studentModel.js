import pool from "../config/db.js";

const tokenizeSearch = (search) =>
    String(search || "")
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);

const parseLabeledTerm = (token) => {
    const match = token.match(/^(sekolah|jurusan|nisn|asal\s*sekolah)\s*:\s*(.+)$/i);
    if (!match) {
        return null;
    }

    const label = match[1].toLowerCase().replace(/\s+/g, " ").trim();
    const value = String(match[2] || "").trim();
    if (!value) {
        return null;
    }

    if (label === "asal sekolah") {
        return { label: "asal_sekolah", value };
    }

    return { label, value };
};
// daftar siswa baru
export const createSiswa = async (siswa) => {
    const {
        nisn,
        nama,
        tempat_lahir,
        tanggal_lahir,
        alamat,
        nomor_hp,
        email,
        password,
        asal_sekolah,
        tahun_lulus,
        foto_siswa,
    } = siswa;
    const result = await pool.query(
        "INSERT INTO Siswa (nisn, nama, tempat_lahir, tanggal_lahir, alamat, nomor_hp, email, password, asal_sekolah, tahun_lulus, foto_siswa) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) RETURNING id_siswa, nisn, nama, tempat_lahir, tanggal_lahir, alamat, nomor_hp, email, asal_sekolah, tahun_lulus, foto_siswa, is_verified",
        [nisn, nama, tempat_lahir, tanggal_lahir, alamat, nomor_hp, email, password, asal_sekolah, tahun_lulus, foto_siswa]
    );
    return result.rows[0];
}
export const getStudents = async (search = "") => {
    const keyword = String(search || "").trim();

    if (!keyword) {
        const result = await pool.query(
            `SELECT s.id_siswa, s.nisn, s.nama, s.tempat_lahir, s.tanggal_lahir, s.alamat, s.nomor_hp, s.email,
                    s.asal_sekolah, s.tahun_lulus, s.no_ijazah, s.nilai_rata_rata, s.ortu, s.pekerjaan_ortu,
                    s.foto_siswa, s.sertifikat, s.file_ijazah, s.is_verified,
                    COALESCE(reg.nama_sekolah, sc.nama_sekolah) AS nama_sekolah,
                    COALESCE(reg.nama_jurusan, j.nama_jurusan) AS nama_jurusan
             FROM Siswa s
             LEFT JOIN LATERAL (
                SELECT p.id_jurusan, p.nama_sekolah, p.nama_jurusan
                FROM Pendaftaran p
                WHERE p.id_siswa = s.id_siswa
                ORDER BY p.created_at DESC, p.id_pendaftaran DESC
                LIMIT 1
             ) reg ON TRUE
             LEFT JOIN Jurusan j ON reg.id_jurusan = j.id_jurusan
             LEFT JOIN Sekolah sc ON j.id_sekolah = sc.id_sekolah
             ORDER BY s.nama ASC`
        );

        return result.rows;
    }

    const tokens = tokenizeSearch(keyword);
    const params = [];
    const conditions = [];

    tokens.forEach((token) => {
        const parsed = parseLabeledTerm(token);
        const value = parsed ? parsed.value : token;
        const like = `%${value}%`;
        params.push(like);
        const paramIndex = params.length;

        if (parsed?.label === "sekolah") {
            conditions.push(`COALESCE(reg.nama_sekolah, sc.nama_sekolah, '') ILIKE $${paramIndex}`);
            return;
        }

        if (parsed?.label === "jurusan") {
            conditions.push(`COALESCE(reg.nama_jurusan, j.nama_jurusan, '') ILIKE $${paramIndex}`);
            return;
        }

        if (parsed?.label === "nisn") {
            conditions.push(`s.nisn ILIKE $${paramIndex}`);
            return;
        }

        if (parsed?.label === "asal_sekolah") {
            conditions.push(`s.asal_sekolah ILIKE $${paramIndex}`);
            return;
        }

        conditions.push(`(
            s.nisn ILIKE $${paramIndex}
            OR s.asal_sekolah ILIKE $${paramIndex}
            OR COALESCE(reg.nama_sekolah, sc.nama_sekolah, '') ILIKE $${paramIndex}
            OR COALESCE(reg.nama_jurusan, j.nama_jurusan, '') ILIKE $${paramIndex}
        )`);
    });

    const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

    const result = await pool.query(
        `SELECT s.id_siswa, s.nisn, s.nama, s.tempat_lahir, s.tanggal_lahir, s.alamat, s.nomor_hp, s.email,
                s.asal_sekolah, s.tahun_lulus, s.no_ijazah, s.nilai_rata_rata, s.ortu, s.pekerjaan_ortu,
                s.foto_siswa, s.sertifikat, s.file_ijazah, s.is_verified,
                COALESCE(reg.nama_sekolah, sc.nama_sekolah) AS nama_sekolah,
                COALESCE(reg.nama_jurusan, j.nama_jurusan) AS nama_jurusan
         FROM Siswa s
         LEFT JOIN LATERAL (
            SELECT p.id_jurusan, p.nama_sekolah, p.nama_jurusan
            FROM Pendaftaran p
            WHERE p.id_siswa = s.id_siswa
            ORDER BY p.created_at DESC, p.id_pendaftaran DESC
            LIMIT 1
         ) reg ON TRUE
         LEFT JOIN Jurusan j ON reg.id_jurusan = j.id_jurusan
         LEFT JOIN Sekolah sc ON j.id_sekolah = sc.id_sekolah
         ${whereClause}
         ORDER BY s.nama ASC`,
        params
    );

    return result.rows;
}
export const getStudentById = async (id_siswa) => {
    const result = await pool.query(
        `SELECT s.id_siswa, s.nisn, s.nama, s.tempat_lahir, s.tanggal_lahir, s.alamat, s.nomor_hp, s.email,
        s.asal_sekolah, s.tahun_lulus, s.no_ijazah, s.nilai_rata_rata, s.is_verified,
        s.ortu, s.pekerjaan_ortu, s.foto_siswa, s.sertifikat, s.file_ijazah,
        n.id_nilai, n.matematika, n.bahasa_indonesia, n.bahasa_inggris, n.kejuruan, n.rata_rata
        FROM Siswa s
        LEFT JOIN Nilai_Ujian n ON s.id_siswa = n.id_siswa
        WHERE s.id_siswa = $1`,
        [id_siswa]
    );
    return result.rows[0];
}
export const getStudentAuthById = async (id_siswa) => {
    const result = await pool.query(
        "SELECT id_siswa, nisn, nama, tempat_lahir, tanggal_lahir, alamat, nomor_hp, email, password, asal_sekolah, tahun_lulus, no_ijazah, nilai_rata_rata, ortu, pekerjaan_ortu, foto_siswa, sertifikat, file_ijazah, is_verified FROM Siswa WHERE id_siswa = $1",
        [id_siswa]
    );
    return result.rows[0];
}
export const getStudentByNisn = async (nisn) => {
    const result = await pool.query(
        "SELECT id_siswa, nisn, nama, tempat_lahir, tanggal_lahir, alamat, nomor_hp, email, password, asal_sekolah, tahun_lulus, no_ijazah, nilai_rata_rata, ortu, pekerjaan_ortu, foto_siswa, sertifikat, file_ijazah, is_verified FROM Siswa WHERE nisn = $1",
        [nisn]
    );
    return result.rows[0];
}
// Search students by NISN or asal_sekolah (case-insensitive, partial match)
export const searchStudents = async (query) => {
    const q = `%${query.trim()}%`;
    const result = await pool.query(
        `SELECT id_siswa, nisn, nama, asal_sekolah, tahun_lulus, foto_siswa FROM Siswa
         WHERE nisn ILIKE $1 OR asal_sekolah ILIKE $1
         ORDER BY nama ASC LIMIT 20`,
        [q]
    );
    return result.rows;
}
export const updateStudentById = async (id_siswa, siswa) => {
    const {
        nisn,
        nama,
        tempat_lahir,
        tanggal_lahir,
        alamat,
        nomor_hp,
        email,
        password,
        asal_sekolah,
        tahun_lulus,
        no_ijazah,
        nilai_rata_rata,
        ortu,
        pekerjaan_ortu,
        foto_siswa,
        sertifikat,
        file_ijazah,
    } = siswa;
    const result = await pool.query(
        "UPDATE Siswa SET nisn = $1, nama = $2, tempat_lahir = $3, tanggal_lahir = $4, alamat = $5, nomor_hp = $6, email = $7, password = $8, asal_sekolah = $9, tahun_lulus = $10, no_ijazah = $11, nilai_rata_rata = $12, ortu = $13, pekerjaan_ortu = $14, foto_siswa = $15, sertifikat = $16, file_ijazah = $17, updated_at = NOW() WHERE id_siswa = $18 RETURNING id_siswa, nisn, nama, tempat_lahir, tanggal_lahir, alamat, nomor_hp, email, asal_sekolah, tahun_lulus, no_ijazah, nilai_rata_rata, ortu, pekerjaan_ortu, foto_siswa, sertifikat, file_ijazah, is_verified",
        [nisn, nama, tempat_lahir, tanggal_lahir, alamat, nomor_hp, email, password, asal_sekolah, tahun_lulus, no_ijazah, nilai_rata_rata, ortu, pekerjaan_ortu, foto_siswa, sertifikat, file_ijazah, id_siswa]
    );
    return result.rows[0];
}

export const deleteStudentAccountWithRelatedDataById = async (id_siswa) => {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        await client.query(
            "DELETE FROM Nilai_Ujian WHERE id_siswa = $1",
            [id_siswa]
        );

        const deletedStudentResult = await client.query(
            "DELETE FROM Siswa WHERE id_siswa = $1 RETURNING id_siswa",
            [id_siswa]
        );

        await client.query("COMMIT");
        return deletedStudentResult.rows[0];
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
}

export const getStudentOtpByStudentId = async (id_siswa) => {
    const result = await pool.query(
        "SELECT id_otp, id_siswa, otp_code, expires_at, attempts, request_window_start, request_count, blocked_until FROM Student_OTP WHERE id_siswa = $1",
        [id_siswa]
    );

    return result.rows[0] || null;
}

export const setStudentVerifiedById = async (id_siswa, isVerified = true) => {
    const result = await pool.query(
        "UPDATE Siswa SET is_verified = $1, updated_at = NOW() WHERE id_siswa = $2 RETURNING id_siswa, nisn, is_verified",
        [Boolean(isVerified), id_siswa]
    );

    return result.rows[0] || null;
}

export const upsertStudentOtpByStudentId = async (id_siswa, otpState) => {
    const {
        otp_code = null,
        expires_at = null,
        attempts = 0,
        request_window_start = null,
        request_count = 0,
        blocked_until = null,
    } = otpState;

    const result = await pool.query(
        `INSERT INTO Student_OTP (id_siswa, otp_code, expires_at, attempts, request_window_start, request_count, blocked_until)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (id_siswa)
         DO UPDATE SET
            otp_code = EXCLUDED.otp_code,
            expires_at = EXCLUDED.expires_at,
            attempts = EXCLUDED.attempts,
            request_window_start = EXCLUDED.request_window_start,
            request_count = EXCLUDED.request_count,
            blocked_until = EXCLUDED.blocked_until,
            updated_at = NOW()
         RETURNING id_otp, id_siswa, otp_code, expires_at, attempts, request_window_start, request_count, blocked_until`,
        [id_siswa, otp_code, expires_at, attempts, request_window_start, request_count, blocked_until]
    );

    return result.rows[0];
}

export const cleanupExpiredStudentOtpCodes = async () => {
    const result = await pool.query(
        `UPDATE Student_OTP
         SET otp_code = NULL,
             expires_at = NULL,
             attempts = 0,
             updated_at = NOW()
         WHERE otp_code IS NOT NULL
           AND expires_at IS NOT NULL
           AND expires_at < NOW()`
    );

    return result.rowCount || 0;
}

export const deleteStaleStudentOtpRecords = async (retentionDays = 30) => {
    const safeRetentionDays = Number.isFinite(Number(retentionDays))
        ? Number(retentionDays)
        : 30;

    const result = await pool.query(
        `DELETE FROM Student_OTP
         WHERE otp_code IS NULL
           AND (blocked_until IS NULL OR blocked_until < NOW())
           AND updated_at < NOW() - (($1::text || ' days')::interval)`,
        [safeRetentionDays]
    );

    return result.rowCount || 0;
}