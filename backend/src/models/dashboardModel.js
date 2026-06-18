import pool from "../config/db.js";

export const getDashboardSummary = async () => {
	const result = await pool.query(
		`SELECT
			COUNT(*)::int AS total_registrations,
			COUNT(*) FILTER (WHERE LOWER(TRIM(status)) = 'diterima')::int AS accepted_registrations,
			COUNT(*) FILTER (WHERE LOWER(TRIM(status)) = 'ditolak')::int AS rejected_registrations,
			COUNT(*) FILTER (
				WHERE LOWER(TRIM(status)) NOT IN ('diterima', 'ditolak')
			)::int AS pending_registrations,
			COALESCE(ROUND(AVG(nilai_rata_rata)::numeric, 2), 0) AS overall_average_score,
			COALESCE(
				ROUND(
					(
						COUNT(*) FILTER (WHERE LOWER(TRIM(status)) = 'diterima')::numeric
						/ NULLIF(COUNT(*), 0)
					) * 100,
					2
				),
				0
			) AS acceptance_rate
		FROM Pendaftaran`
	);

	return result.rows[0];
};

export const getRegistrationsByOrigin = async () => {
	const result = await pool.query(
		`SELECT
			COALESCE(NULLIF(TRIM(s.asal_sekolah), ''), 'Tidak Diketahui') AS origin,
			COUNT(*)::int AS registration_count
		FROM Pendaftaran p
		JOIN Siswa s ON p.id_siswa = s.id_siswa
		GROUP BY 1
		ORDER BY registration_count DESC, origin ASC
		LIMIT 6`
	);

	return result.rows;
};
export const getRegistrationsBySchool = async () => {
	const result = await pool.query(
		`SELECT
			COALESCE(NULLIF(TRIM(p.nama_sekolah), ''), sc.nama_sekolah, 'Belum dipilih') AS name,
			COUNT(*)::int AS registration_count
		FROM Pendaftaran p
		LEFT JOIN Jurusan j ON j.id_jurusan = p.id_jurusan
		LEFT JOIN Sekolah sc ON sc.id_sekolah = j.id_sekolah
		GROUP BY 1
		ORDER BY registration_count DESC, name ASC
		LIMIT 6`
	);

	return result.rows;
};

export const getRegistrationsByPathway = async () => {
	const result = await pool.query(
		`SELECT
			COALESCE(NULLIF(TRIM(p.nama_jurusan), ''), j.nama_jurusan, 'Belum dipilih') AS name,
			COUNT(*)::int AS registration_count
		FROM Pendaftaran p
		LEFT JOIN Jurusan j ON j.id_jurusan = p.id_jurusan
		GROUP BY 1
		ORDER BY registration_count DESC, name ASC
		LIMIT 6`
	);

	return result.rows;
};

export const getAverageScoresBreakdown = async () => {
	const result = await pool.query(
		`SELECT *
		FROM (
			VALUES
				('Matematika', COALESCE((SELECT ROUND(AVG(matematika)::numeric, 2) FROM Nilai_Ujian), 0)),
				('Bahasa Indonesia', COALESCE((SELECT ROUND(AVG(bahasa_indonesia)::numeric, 2) FROM Nilai_Ujian), 0)),
				('Bahasa Inggris', COALESCE((SELECT ROUND(AVG(bahasa_inggris)::numeric, 2) FROM Nilai_Ujian), 0)),
				('Kejuruan', COALESCE((SELECT ROUND(AVG(kejuruan)::numeric, 2) FROM Nilai_Ujian), 0)),
				('Rata-rata Umum', COALESCE((SELECT ROUND(AVG(rata_rata)::numeric, 2) FROM Nilai_Ujian), 0))
		) AS score_breakdown(label, value)
		ORDER BY value DESC, label ASC`
	);

	return result.rows.map((row) => ({
		label: row.label,
		value: Number(row.value || 0),
	}));
};

export const getAcceptanceTrend = async () => {
	const result = await pool.query(
		`SELECT
			DATE_TRUNC('month', tanggal_daftar)::date AS period,
			COUNT(*)::int AS total_count,
			COUNT(*) FILTER (WHERE LOWER(TRIM(status)) = 'diterima')::int AS accepted_count,
			COUNT(*) FILTER (WHERE LOWER(TRIM(status)) = 'ditolak')::int AS rejected_count,
			COUNT(*) FILTER (
				WHERE LOWER(TRIM(status)) NOT IN ('diterima', 'ditolak')
			)::int AS pending_count,
			COALESCE(
				ROUND(
					(
						COUNT(*) FILTER (WHERE LOWER(TRIM(status)) = 'diterima')::numeric
						/ NULLIF(COUNT(*), 0)
					) * 100,
					2
				),
				0
			) AS acceptance_rate
		FROM Pendaftaran
		GROUP BY DATE_TRUNC('month', tanggal_daftar)
		ORDER BY DATE_TRUNC('month', tanggal_daftar) DESC
		LIMIT 6`
	);

	return result.rows
		.reverse()
		.map((row) => ({
			period: row.period,
			totalCount: Number(row.total_count || 0),
			acceptedCount: Number(row.accepted_count || 0),
			rejectedCount: Number(row.rejected_count || 0),
			pendingCount: Number(row.pending_count || 0),
			acceptanceRate: Number(row.acceptance_rate || 0),
		}));
};