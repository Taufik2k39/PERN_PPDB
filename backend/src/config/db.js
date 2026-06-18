import "dotenv/config";
import pg from "pg";

const { Pool } = pg;

const databaseUrl = process.env.DATABASE_URL;

const pool = databaseUrl  
? new Pool({
      connectionString: databaseUrl,
})
: new Pool({
    user: process.env.DB_USER || "postgres",
    host: process.env.DB_HOST || "localhost",
    database: process.env.DB_NAME || "DB_PPDB",
    password: process.env.DB_PASSWORD || "",
    port: Number(process.env.DB_PORT) || 5432,
});

const syncLegacySchema = async () => {
   await pool.query(`
   ALTER TABLE IF EXISTS Siswa
     ADD COLUMN IF NOT EXISTS nama VARCHAR(100),
     ADD COLUMN IF NOT EXISTS tempat_lahir VARCHAR(100),
     ADD COLUMN IF NOT EXISTS tanggal_lahir DATE,
     ADD COLUMN IF NOT EXISTS alamat TEXT,
     ADD COLUMN IF NOT EXISTS nomor_hp VARCHAR(15),
     ADD COLUMN IF NOT EXISTS email VARCHAR(100),
     ADD COLUMN IF NOT EXISTS password VARCHAR(255),
     ADD COLUMN IF NOT EXISTS asal_sekolah VARCHAR(100),
       ADD COLUMN IF NOT EXISTS tahun_lulus INT,
       ADD COLUMN IF NOT EXISTS no_ijazah VARCHAR(50),
       ADD COLUMN IF NOT EXISTS nilai_rata_rata NUMERIC(5,2),
       ADD COLUMN IF NOT EXISTS ortu VARCHAR(100),
       ADD COLUMN IF NOT EXISTS pekerjaan_ortu VARCHAR(100),
     ADD COLUMN IF NOT EXISTS foto_siswa TEXT,
     ADD COLUMN IF NOT EXISTS sertifikat TEXT,
     ADD COLUMN IF NOT EXISTS file_ijazah TEXT,
     ADD COLUMN IF NOT EXISTS is_verified BOOLEAN DEFAULT FALSE,
     ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
     ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW();
   `);

   await pool.query(`
   UPDATE Siswa
   SET is_verified = FALSE
   WHERE is_verified IS NULL;
   `);

    await pool.query(`
    ALTER TABLE IF EXISTS Pendaftaran
          ADD COLUMN IF NOT EXISTS nama VARCHAR(100),
          ADD COLUMN IF NOT EXISTS asal_sekolah VARCHAR(100),
          ADD COLUMN IF NOT EXISTS nilai_rata_rata NUMERIC(5,2),
          ADD COLUMN IF NOT EXISTS matematika NUMERIC(5,2),
          ADD COLUMN IF NOT EXISTS bahasa_indonesia NUMERIC(5,2),
          ADD COLUMN IF NOT EXISTS bahasa_inggris NUMERIC(5,2),
          ADD COLUMN IF NOT EXISTS kejuruan NUMERIC(5,2),
          ADD COLUMN IF NOT EXISTS nama_sekolah VARCHAR(100),
          ADD COLUMN IF NOT EXISTS nama_jurusan VARCHAR(100),
          ADD COLUMN IF NOT EXISTS biaya_pendaftaran NUMERIC(10,2) DEFAULT 0,
          ADD COLUMN IF NOT EXISTS bukti_pembayaran TEXT,
          ADD COLUMN IF NOT EXISTS tombol_submit BOOLEAN DEFAULT FALSE,
          ADD COLUMN IF NOT EXISTS tombol_konfirmasi BOOLEAN DEFAULT FALSE,
       ADD COLUMN IF NOT EXISTS tombol_simpan BOOLEAN DEFAULT FALSE,
       ADD COLUMN IF NOT EXISTS status VARCHAR(50),
       ALTER COLUMN status SET DEFAULT 'pending';
    `);
};

export const initializeDatabase = async () => {
    await pool.query(`
    CREATE TABLE IF NOT EXISTS User_Admin (
      id_admin SERIAL PRIMARY KEY,
      nama_admin VARCHAR(100) NOT NULL,
      username VARCHAR(50) UNIQUE NOT NULL,
      email VARCHAR(100) UNIQUE NOT NULL,
      password VARCHAR(255) NOT NULL,
      foto_admin TEXT,
      role VARCHAR(50),
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW()
      );
   `);

   await pool.query(`
    CREATE TABLE IF NOT EXISTS Siswa (
      id_siswa SERIAL PRIMARY KEY,
      nisn VARCHAR(20) UNIQUE NOT NULL,
      nama VARCHAR(100) NOT NULL,
      tempat_lahir VARCHAR(100),
      tanggal_lahir DATE,
      alamat TEXT,
      nomor_hp VARCHAR(15),
      email VARCHAR(100),
      password VARCHAR(255) NOT NULL,
      asal_sekolah VARCHAR(100),
      tahun_lulus INT,
      no_ijazah VARCHAR(50),
      nilai_rata_rata NUMERIC(5,2),
      ortu VARCHAR(100),
      pekerjaan_ortu VARCHAR(100),
      foto_siswa TEXT,
      sertifikat TEXT,
      file_ijazah TEXT,
      is_verified BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW()
      );
   `);
   
   await pool.query(`
    CREATE TABLE IF NOT EXISTS Sekolah (
      id_sekolah SERIAL PRIMARY KEY,
      NPSN BIGINT UNIQUE NOT NULL,
      nama_sekolah VARCHAR(100) NOT NULL,
      alamat TEXT,
      kepala_sekolah VARCHAR(100),
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW()
      );
   `);

    // Ensure existing column (if any) is converted to BIGINT to avoid int32 overflow
    await pool.query(`
     ALTER TABLE IF EXISTS Sekolah
      ALTER COLUMN NPSN TYPE BIGINT USING NPSN::bigint;
    `);

   await pool.query(`
    CREATE TABLE IF NOT EXISTS Jurusan (
      id_jurusan SERIAL PRIMARY KEY,
      id_sekolah INT NOT NULL,
      nama_jurusan VARCHAR(100) NOT NULL,
      kuota INT,
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW(),
      CONSTRAINT fk_jurusan_sekolah FOREIGN KEY (id_sekolah)
      REFERENCES Sekolah (id_sekolah) ON DELETE CASCADE
      );
   `);
   
   await pool.query(`
    CREATE TABLE IF NOT EXISTS Nilai_Ujian (
       id_nilai SERIAL PRIMARY KEY,
       id_siswa INT UNIQUE NOT NULL,
       matematika NUMERIC(5,2),
       bahasa_indonesia NUMERIC(5,2),
       bahasa_inggris NUMERIC(5,2),
       kejuruan NUMERIC(5,2),
       rata_rata NUMERIC(5,2),
       created_at TIMESTAMP DEFAULT NOW(),
       updated_at TIMESTAMP DEFAULT NOW(),
       CONSTRAINT fk_nilai_siswa FOREIGN KEY (id_siswa)
       REFERENCES Siswa (id_siswa) ON DELETE CASCADE
      );
   `);

   await pool.query(`
    CREATE TABLE IF NOT EXISTS Pendaftaran (
      id_pendaftaran SERIAL PRIMARY KEY,
      id_siswa INT NOT NULL,
      id_jurusan INT NOT NULL,
      nama VARCHAR(100) NOT NULL,
      asal_sekolah VARCHAR(100) NOT NULL,
      nilai_rata_rata NUMERIC(5,2),
      matematika NUMERIC(5,2),
      bahasa_indonesia NUMERIC(5,2),
      bahasa_inggris NUMERIC(5,2),
      kejuruan NUMERIC(5,2),
      nama_sekolah VARCHAR(100) NOT NULL,
      nama_jurusan VARCHAR(100) NOT NULL,
      biaya_pendaftaran NUMERIC(10,2) DEFAULT 0,
      bukti_pembayaran TEXT,
      tanggal_daftar DATE NOT NULL,
      tombol_submit BOOLEAN DEFAULT FALSE,
      tombol_konfirmasi BOOLEAN DEFAULT FALSE,
      status VARCHAR(50) DEFAULT 'pending',
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW(),
      CONSTRAINT fk_pendaftaran_siswa FOREIGN KEY (id_siswa)
      REFERENCES Siswa (id_siswa) ON DELETE CASCADE,
      CONSTRAINT fk_pendaftaran_jurusan FOREIGN KEY (id_jurusan)
      REFERENCES Jurusan (id_jurusan) ON DELETE CASCADE
      );
   `);

   await pool.query(`
    CREATE TABLE IF NOT EXISTS Student_OTP (
      id_otp SERIAL PRIMARY KEY,
      id_siswa INT UNIQUE NOT NULL,
      otp_code VARCHAR(6),
      expires_at TIMESTAMP,
      attempts INT DEFAULT 0,
      request_window_start TIMESTAMP,
      request_count INT DEFAULT 0,
      blocked_until TIMESTAMP,
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW(),
      CONSTRAINT fk_student_otp_siswa FOREIGN KEY (id_siswa)
      REFERENCES Siswa (id_siswa) ON DELETE CASCADE
    );
   `);

   await syncLegacySchema();
};

export default pool;

