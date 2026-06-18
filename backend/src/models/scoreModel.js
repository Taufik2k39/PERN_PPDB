import pool from "../config/db.js";
export const createScore = async (score) => {
    const { id_siswa, matematika, bahasa_indonesia, bahasa_inggris, kejuruan, rata_rata } = score;
    const result = await pool.query(
        "INSERT INTO Nilai_Ujian (id_siswa, matematika, bahasa_indonesia, bahasa_inggris, kejuruan, rata_rata) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id_nilai, id_siswa, matematika, bahasa_indonesia, bahasa_inggris, kejuruan, rata_rata",
        [id_siswa, matematika, bahasa_indonesia, bahasa_inggris, kejuruan, rata_rata]
    );
    return result.rows[0];
}
export const getScores = async () => {
    const result = await pool.query(
        `SELECT n.id_nilai, n.id_siswa, s.nisn, s.nama, s.tempat_lahir, s.tanggal_lahir, s.alamat,
        n.matematika, n.bahasa_indonesia, n.bahasa_inggris, n.kejuruan, n.rata_rata
        FROM Nilai_Ujian n
        JOIN Siswa s ON n.id_siswa = s.id_siswa`
    );
    return result.rows;
}
export const getScoreById = async (id_nilai) => {
    const result = await pool.query(
        "SELECT id_nilai, id_siswa, matematika, bahasa_indonesia, bahasa_inggris, kejuruan, rata_rata FROM Nilai_Ujian WHERE id_nilai = $1",
        [id_nilai]
    );
    return result.rows[0];
}
export const updateScoreById = async (id_nilai, score) => {
    const { id_siswa, matematika, bahasa_indonesia, bahasa_inggris, kejuruan, rata_rata } = score;
    const result = await pool.query(
        "UPDATE Nilai_Ujian SET id_siswa = $1, matematika = $2, bahasa_indonesia = $3, bahasa_inggris = $4, kejuruan = $5, rata_rata = $6 WHERE id_nilai = $7 RETURNING id_nilai, id_siswa, matematika, bahasa_indonesia, bahasa_inggris, kejuruan, rata_rata",
        [id_siswa, matematika, bahasa_indonesia, bahasa_inggris, kejuruan, rata_rata, id_nilai]
    );
    return result.rows[0];
}
export const deleteScoreById = async (id_nilai) => {
    const result = await pool.query(
        "DELETE FROM Nilai_Ujian WHERE id_nilai = $1 RETURNING id_nilai",
        [id_nilai]    
    );
    return result.rows[0];
}