import "dotenv/config";

const BASE = "http://localhost:5000/api";
const ts = Date.now();
const results = [];

const req = async (label, method, path, body, token) => {
  const opts = {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  };
  try {
    const res = await fetch(`${BASE}${path}`, opts);
    let data;
    try { data = await res.json(); } catch { data = {}; }
    return { status: res.status, data };
  } catch (e) {
    return { status: 0, data: {}, networkError: e.message };
  }
};

const addResult = (ok, status, label, msg) => {
  results.push({ ok, status, label, msg });
};

const passIfStatus = async (label, method, path, expectedStatuses, body, token) => {
  const response = await req(label, method, path, body, token);

  if (response.networkError) {
    addResult("💥", "ERR", label, response.networkError);
    return response;
  }

  if (expectedStatuses.includes(response.status)) {
    addResult("✅", response.status, label, response.data?.message || JSON.stringify(response.data).slice(0, 80));
  } else {
    addResult("❌", response.status, label, response.data?.message || JSON.stringify(response.data).slice(0, 80));
  }

  return response;
};

const skip = (label, reason) => {
  addResult("⏭️", "SKIP", label, reason);
};

// ─────────────────────────────────────────────
(async () => {
  // Health
  await passIfStatus("GET /health", "GET", "/health", [200]);

  // ── ADMIN (bootstrap-aware) ──
  const adminPayload = {
    nama_admin: `Admin${ts}`,
    username: `admin${ts}`,
    email: `admin${ts}@test.com`,
    password: "pass123",
  };

  const registerAdminRes = await passIfStatus(
    "POST /admin/register/auth",
    "POST",
    "/admin/register/auth",
    [201, 403],
    adminPayload
  );

  let AT = null;
  if (registerAdminRes.status === 201) {
    const loginA = await passIfStatus(
      "POST /admin/login/auth (new)",
      "POST",
      "/admin/login/auth",
      [200],
      { email: adminPayload.email, password: adminPayload.password }
    );
    AT = loginA.data?.token || null;
  } else {
    const fallbackAdminEmail = process.env.TEST_ADMIN_EMAIL;
    const fallbackAdminPassword = process.env.TEST_ADMIN_PASSWORD;

    if (fallbackAdminEmail && fallbackAdminPassword) {
      const loginA = await passIfStatus(
        "POST /admin/login/auth (fallback env)",
        "POST",
        "/admin/login/auth",
        [200],
        { email: fallbackAdminEmail, password: fallbackAdminPassword }
      );
      AT = loginA.data?.token || null;
    } else {
      skip("Admin token setup", "Admin sudah ada. Isi TEST_ADMIN_EMAIL dan TEST_ADMIN_PASSWORD agar admin flow dites penuh.");
    }
  }

  if (AT) {
    await passIfStatus("GET /admin/me", "GET", "/admin/me", [200], null, AT);
    await passIfStatus("PUT /admin/me/update", "PUT", "/admin/me/update", [200], { nama_admin: `AdminUpd${ts}` }, AT);
  } else {
    skip("GET /admin/me", "Tidak ada admin token");
    skip("PUT /admin/me/update", "Tidak ada admin token");
  }

  // ── SISWA + OTP ──
  const siswaPayload = {
    nisn: `${ts}`.slice(-10),
    nama: `Siswa${ts}`,
    password: "pass123",
    email: `siswa${ts}@test.com`,
  };

  const regS = await passIfStatus("POST /students/signup/auth", "POST", "/students/signup/auth", [201], siswaPayload);
  const siswaId = regS.data?.student?.id_siswa;

  const otpRes = await passIfStatus(
    "POST /students/request-otp",
    "POST",
    "/students/request-otp",
    [200],
    { nisn: siswaPayload.nisn }
  );

  const otpDev = otpRes.data?.otp_dev;
  if (!otpDev) {
    skip("POST /students/verify-otp", "otp_dev tidak tersedia (kemungkinan mode production)");
    skip("POST /students/login/auth", "OTP tidak bisa diverifikasi tanpa otp_dev");
    skip("Student protected routes", "Tidak ada token siswa");
  }

  let ST = null;
  if (otpDev) {
    await passIfStatus(
      "POST /students/verify-otp",
      "POST",
      "/students/verify-otp",
      [200],
      { nisn: siswaPayload.nisn, otp: otpDev }
    );

    const loginS = await passIfStatus(
      "POST /students/login/auth",
      "POST",
      "/students/login/auth",
      [200],
      { nisn: siswaPayload.nisn, password: siswaPayload.password }
    );
    ST = loginS.data?.token || null;
  }

  if (ST) {
    await passIfStatus("GET /students/me", "GET", "/students/me", [200], null, ST);
    await passIfStatus("PUT /students/me/update", "PUT", "/students/me/update", [200], { nama: `SiswaUpd${ts}` }, ST);
  } else {
    skip("GET /students/me", "Tidak ada token siswa");
    skip("PUT /students/me/update", "Tidak ada token siswa");
  }

  if (AT) {
    await passIfStatus("GET /students (admin)", "GET", "/students", [200], null, AT);
    if (siswaId) {
      await passIfStatus("GET /students/:id (admin)", "GET", `/students/${siswaId}`, [200], null, AT);
    } else {
      skip("GET /students/:id (admin)", "id siswa tidak tersedia");
    }
  } else {
    skip("GET /students (admin)", "Tidak ada admin token");
    skip("GET /students/:id (admin)", "Tidak ada admin token");
  }

  // ── NILAI UJIAN ──
  let skorId = null;
  if (ST) {
    const skorR = await passIfStatus(
      "POST /scores/create",
      "POST",
      "/scores/create",
      [201],
      { matematika: 85, bahasa_indonesia: 90, bahasa_inggris: 88, kejuruan: 92 },
      ST
    );
    skorId = skorR.data?.id_nilai || null;

    await passIfStatus("GET /scores (siswa)", "GET", "/scores", [200], null, ST);

    if (skorId) {
      await passIfStatus("GET /scores/:id/edit (siswa)", "GET", `/scores/${skorId}/edit`, [200], null, ST);
      await passIfStatus("PUT /scores/:id/update (siswa)", "PUT", `/scores/${skorId}/update`, [200], { matematika: 95 }, ST);
    } else {
      skip("GET /scores/:id/edit (siswa)", "id_nilai tidak tersedia");
      skip("PUT /scores/:id/update (siswa)", "id_nilai tidak tersedia");
    }
  } else {
    skip("POST /scores/create", "Tidak ada token siswa");
    skip("GET /scores (siswa)", "Tidak ada token siswa");
    skip("GET /scores/:id/edit (siswa)", "Tidak ada token siswa");
    skip("PUT /scores/:id/update (siswa)", "Tidak ada token siswa");
  }

  if (AT) {
    await passIfStatus("GET /scores (admin)", "GET", "/scores", [200], null, AT);
  } else {
    skip("GET /scores (admin)", "Tidak ada admin token");
  }

  // ── SEKOLAH/JURUSAN/PENDAFTARAN ──
  let schoolId = null;
  let jurusanId = null;
  if (AT) {
    const schoolR = await passIfStatus(
      "POST /schools",
      "POST",
      "/schools",
      [201],
      { nama_sekolah: `SMAN${ts}`, alamat: "Jl. Test", kepala_sekolah: "Budi" },
      AT
    );
    schoolId = schoolR.data?.id_sekolah || null;

    await passIfStatus("GET /schools", "GET", "/schools", [200], null, AT);
    if (schoolId) {
      await passIfStatus("GET /schools/:id", "GET", `/schools/${schoolId}`, [200], null, AT);
      await passIfStatus(
        "PUT /schools/:id/update",
        "PUT",
        `/schools/${schoolId}/update`,
        [200],
        { nama_sekolah: `SMAN_Upd${ts}` },
        AT
      );

      const jurusanR = await passIfStatus(
        "POST /pathways",
        "POST",
        "/pathways",
        [201],
        { id_sekolah: schoolId, nama_jurusan: `IPA${ts}`, kuota: 30 },
        AT
      );
      jurusanId = jurusanR.data?.id_jurusan || null;
    } else {
      skip("GET /schools/:id", "id_sekolah tidak tersedia");
      skip("PUT /schools/:id/update", "id_sekolah tidak tersedia");
      skip("POST /pathways", "id_sekolah tidak tersedia");
    }

    await passIfStatus("GET /pathways", "GET", "/pathways", [200], null, AT);
    if (jurusanId) {
      await passIfStatus("GET /pathways/:id/edit", "GET", `/pathways/${jurusanId}/edit`, [200], null, AT);
      await passIfStatus(
        "PUT /pathways/:id/update",
        "PUT",
        `/pathways/${jurusanId}/update`,
        [200],
        { nama_jurusan: `IPS${ts}`, kuota: 25 },
        AT
      );
    } else {
      skip("GET /pathways/:id/edit", "id_jurusan tidak tersedia");
      skip("PUT /pathways/:id/update", "id_jurusan tidak tersedia");
    }
  } else {
    skip("POST /schools", "Tidak ada admin token");
    skip("GET /schools", "Tidak ada admin token");
    skip("GET /schools/:id", "Tidak ada admin token");
    skip("PUT /schools/:id/update", "Tidak ada admin token");
    skip("POST /pathways", "Tidak ada admin token");
    skip("GET /pathways", "Tidak ada admin token");
    skip("GET /pathways/:id/edit", "Tidak ada admin token");
    skip("PUT /pathways/:id/update", "Tidak ada admin token");
  }

  let regId = null;
  if (ST) {
    const regR = await passIfStatus(
      "POST /registrations/create",
      "POST",
      "/registrations/create",
      [200],
      { biaya_pendaftaran: 150000 },
      ST
    );

    regId = regR.data?.data?.id_pendaftaran || null;
    await passIfStatus("GET /registrations (siswa)", "GET", "/registrations", [200], null, ST);

    if (regId) {
      await passIfStatus(
        "PUT /registrations/:id (siswa)",
        "PUT",
        `/registrations/${regId}`,
        [200],
        { nama_sekolah: `SekolahPilihan${ts}`, nama_jurusan: `JurusanPilihan${ts}` },
        ST
      );
      await passIfStatus(
        "POST /registrations/:id/confirm (siswa)",
        "POST",
        `/registrations/${regId}/confirm`,
        [200],
        null,
        ST
      );
    } else {
      skip("PUT /registrations/:id (siswa)", "id_pendaftaran tidak tersedia");
      skip("POST /registrations/:id/confirm (siswa)", "id_pendaftaran tidak tersedia");
    }
  } else {
    skip("POST /registrations/create", "Tidak ada token siswa");
    skip("GET /registrations (siswa)", "Tidak ada token siswa");
    skip("PUT /registrations/:id (siswa)", "Tidak ada token siswa");
    skip("POST /registrations/:id/confirm (siswa)", "Tidak ada token siswa");
  }

  if (AT) {
    await passIfStatus("GET /registrations (admin)", "GET", "/registrations", [200], null, AT);

    if (regId) {
      await passIfStatus("GET /registrations/:id (admin)", "GET", `/registrations/${regId}`, [200], null, AT);
      await passIfStatus("POST /registrations/:id/accept", "POST", `/registrations/${regId}/accept`, [200], null, AT);
      await passIfStatus("DELETE /registrations/:id", "DELETE", `/registrations/${regId}`, [200], null, AT);
    } else {
      skip("GET /registrations/:id (admin)", "id_pendaftaran tidak tersedia");
      skip("POST /registrations/:id/accept", "id_pendaftaran tidak tersedia");
      skip("DELETE /registrations/:id", "id_pendaftaran tidak tersedia");
    }

    if (jurusanId) {
      await passIfStatus("DELETE /pathways/:id", "DELETE", `/pathways/${jurusanId}`, [200], null, AT);
    } else {
      skip("DELETE /pathways/:id", "id_jurusan tidak tersedia");
    }

    if (schoolId) {
      await passIfStatus("DELETE /schools/:id", "DELETE", `/schools/${schoolId}`, [200], null, AT);
    } else {
      skip("DELETE /schools/:id", "id_sekolah tidak tersedia");
    }
  } else {
    skip("GET /registrations (admin)", "Tidak ada admin token");
    skip("GET /registrations/:id (admin)", "Tidak ada admin token");
    skip("POST /registrations/:id/accept", "Tidak ada admin token");
    skip("DELETE /registrations/:id", "Tidak ada admin token");
    skip("DELETE /pathways/:id", "Tidak ada admin token");
    skip("DELETE /schools/:id", "Tidak ada admin token");
  }

  // ── CLEANUP SELF ──
  if (ST) {
    await passIfStatus("DELETE /students/me", "DELETE", "/students/me", [200], null, ST);
  } else {
    skip("DELETE /students/me", "Tidak ada token siswa");
  }

  if (registerAdminRes.status === 201 && AT) {
    await passIfStatus("DELETE /admin/me", "DELETE", "/admin/me", [200], null, AT);
  } else {
    skip("DELETE /admin/me", "Akun admin bukan hasil bootstrap test ini");
  }

  // ─── PRINT RESULTS ───
  const pad = (s, n) => String(s).padEnd(n);
  console.log("\n" + "─".repeat(80));
  console.log(pad("STATUS", 8) + pad("LABEL", 42) + "RESPONSE");
  console.log("─".repeat(80));
  for (const r of results) {
    console.log(`${r.ok} ${pad(r.status, 5)} ${pad(r.label, 42)} ${r.msg}`);
  }
  console.log("─".repeat(80));
  const pass = results.filter(r => r.ok === "✅").length;
  const fail = results.filter(r => r.ok === "❌" || r.ok === "💥").length;
  const skipped = results.filter(r => r.ok === "⏭️").length;
  console.log(`\n  TOTAL: ${results.length}  ✅ PASS: ${pass}  ⏭️ SKIP: ${skipped}  ❌/💥 FAIL: ${fail}\n`);
  process.exit(fail > 0 ? 1 : 0);
})();
