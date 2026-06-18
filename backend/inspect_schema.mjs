import pool from "./src/config/db.js";

(async () => {
  try {
    const result = await pool.query(
      `SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'Sekolah' ORDER BY ordinal_position`
    );
    
    console.log("Sekolah table columns:");
    console.log(JSON.stringify(result.rows, null, 2));
    
    // Juga test query lowercase
    console.log("\n\nTesting dengan lowercase 'npsn':");
    const result2 = await pool.query(
      `SELECT "id_sekolah", "npsn", "nama_sekolah", "alamat", "kepala_sekolah" FROM Sekolah LIMIT 1`
    );
    console.log(JSON.stringify(result2.rows, null, 2));
    
  } catch (err) {
    console.error("Error:", err.message);
  } finally {
    process.exit(0);
  }
})();
