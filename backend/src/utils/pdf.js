import PDFDocument from 'pdfkit';
import { Readable } from 'stream';

const formatDate = (date) => {
  const d = new Date(date);
  const months = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 
                   'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
};

export const generateAcceptanceLetter = (registrationData) => {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ size: 'A4', margin: 40 });
      const chunks = [];

      doc.on('data', chunk => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      // Header
      doc.fontSize(16).font('Helvetica-Bold').text('SURAT PENERIMAAN', { align: 'center' });
      doc.fontSize(12).font('Helvetica').text('Penerimaan Peserta Didik Baru (PPDB)', { align: 'center' });
      doc.moveDown(0.5);

      // Horizontal line
      doc.moveTo(40, doc.y).lineTo(555, doc.y).stroke();
      doc.moveDown(1);

      // Body
      doc.fontSize(11);
      doc.text(`Nomor Pendaftaran: ${registrationData.id_pendaftaran}`, { align: 'left' });
      doc.text(`Tanggal: ${formatDate(registrationData.tanggal_daftar || new Date())}`, { align: 'left' });
      doc.moveDown(1);

      doc.font('Helvetica-Bold').text('Kepada Yth.:', { align: 'left' });
      doc.font('Helvetica').text(`${registrationData.nama}`, { align: 'left' });
      doc.text(`NISN: ${registrationData.nisn || '-'}`, { align: 'left' });
      doc.text(`Asal Sekolah: ${registrationData.asal_sekolah || '-'}`, { align: 'left' });
      doc.moveDown(1);

      // Main content
      doc.font('Helvetica').fontSize(11).text(
        'Dengan hormat,',
        { align: 'left' }
      );
      doc.moveDown(0.5);

      doc.text(
        'Kami yang bertanda tangan di bawah ini, berdasarkan hasil seleksi Penerimaan Peserta Didik Baru (PPDB), dengan senang hati menyatakan bahwa:',
        { align: 'left', width: 480, continued: false }
      );
      doc.moveDown(0.5);

      doc.font('Helvetica-Bold').text(
        `${registrationData.nama.toUpperCase()}`,
        { align: 'center' }
      );
      doc.font('Helvetica').text(
        `NISN: ${registrationData.nisn || '-'}`,
        { align: 'center' }
      );
      doc.moveDown(1);

      doc.text(
        'Dinyatakan DITERIMA sebagai siswa baru pada:',
        { align: 'center', width: 480 }
      );
      doc.moveDown(0.5);

      doc.font('Helvetica-Bold').fontSize(12).text(
        `${registrationData.nama_sekolah || 'Sekolah'}`,
        { align: 'center' }
      );
      doc.fontSize(11).font('Helvetica').text(
        `Program: ${registrationData.nama_jurusan || 'Program'}`,
        { align: 'center' }
      );
      doc.moveDown(1);

      doc.text(
        'Untuk daftar ulang dan melengkapi berkas administrasi, silakan datang ke sekolah sesuai jadwal yang telah ditentukan.',
        { align: 'left', width: 480 }
      );
      doc.moveDown(2);

      doc.text('Demikian surat penerimaan ini dibuat untuk digunakan sebagaimana mestinya.', { align: 'left' });
      doc.moveDown(2);

      // Signature section
      doc.fontSize(11).text('Hormat kami,', { align: 'left' });
      doc.moveDown(3);
      doc.text('_______________________', { align: 'left' });
      doc.text('Kepala Sekolah', { align: 'left' });

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
};

export const generateRejectionLetter = (registrationData) => {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ size: 'A4', margin: 40 });
      const chunks = [];

      doc.on('data', chunk => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      // Header
      doc.fontSize(16).font('Helvetica-Bold').text('SURAT PEMBERITAHUAN', { align: 'center' });
      doc.fontSize(12).font('Helvetica').text('Penerimaan Peserta Didik Baru (PPDB)', { align: 'center' });
      doc.moveDown(0.5);

      // Horizontal line
      doc.moveTo(40, doc.y).lineTo(555, doc.y).stroke();
      doc.moveDown(1);

      // Body
      doc.fontSize(11);
      doc.text(`Nomor Pendaftaran: ${registrationData.id_pendaftaran}`, { align: 'left' });
      doc.text(`Tanggal: ${formatDate(registrationData.tanggal_daftar || new Date())}`, { align: 'left' });
      doc.moveDown(1);

      doc.font('Helvetica-Bold').text('Kepada Yth.:', { align: 'left' });
      doc.font('Helvetica').text(`${registrationData.nama}`, { align: 'left' });
      doc.text(`NISN: ${registrationData.nisn || '-'}`, { align: 'left' });
      doc.text(`Asal Sekolah: ${registrationData.asal_sekolah || '-'}`, { align: 'left' });
      doc.moveDown(1);

      // Main content
      doc.font('Helvetica').fontSize(11).text(
        'Dengan hormat,',
        { align: 'left' }
      );
      doc.moveDown(0.5);

      doc.text(
        'Kami yang bertanda tangan di bawah ini, berdasarkan hasil seleksi Penerimaan Peserta Didik Baru (PPDB), dengan hormat menyampaikan bahwa:',
        { align: 'left', width: 480, continued: false }
      );
      doc.moveDown(0.5);

      doc.font('Helvetica-Bold').text(
        `${registrationData.nama.toUpperCase()}`,
        { align: 'center' }
      );
      doc.font('Helvetica').text(
        `NISN: ${registrationData.nisn || '-'}`,
        { align: 'center' }
      );
      doc.moveDown(1);

      doc.text(
        'Pada kesempatan ini, TIDAK DAPAT DITERIMA sebagai siswa baru pada:',
        { align: 'center', width: 480 }
      );
      doc.moveDown(0.5);

      doc.font('Helvetica-Bold').fontSize(12).text(
        `${registrationData.nama_sekolah || 'Sekolah'}`,
        { align: 'center' }
      );
      doc.fontSize(11).font('Helvetica').text(
        `Program: ${registrationData.nama_jurusan || 'Program'}`,
        { align: 'center' }
      );
      doc.moveDown(1.5);

      doc.text(
        'Kami mengucapkan terima kasih atas minat dan partisipasi Anda dalam program PPDB kami. Kami harap Anda dapat mempertimbangkan kesempatan lain yang tersedia.',
        { align: 'left', width: 480 }
      );
      doc.moveDown(2);

      doc.text('Kami mohon maaf atas ketidaktersediaan tempat pada saat ini.', { align: 'left' });
      doc.moveDown(2);

      doc.text('Demikian surat pemberitahuan ini dibuat untuk digunakan sebagaimana mestinya.', { align: 'left' });
      doc.moveDown(2);

      // Signature section
      doc.fontSize(11).text('Hormat kami,', { align: 'left' });
      doc.moveDown(3);
      doc.text('_______________________', { align: 'left' });
      doc.text('Kepala Sekolah', { align: 'left' });

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
};
