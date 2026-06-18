import React from "react"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"

export default function Aboutus() {
    return (
        <Card className="bg-slate-100 max-w-6xl min-h-screen flex flex-col gap-6 p-10 font-sans dark:bg-slate-950">
            <CardHeader>
                <CardTitle className="text-3xl font-bold text-center text-slate-800 dark:text-white">
                    Tentang PPDB
                </CardTitle>
            </CardHeader>
            <CardContent className="text-lg text-slate-700 dark:text-slate-300">
                <p className="mb-4">
                    PPDB (Penerimaan Peserta Didik Baru) adalah proses seleksi dan penerimaan siswa baru yang dilakukan oleh sekolah setiap tahunnya. Proses ini bertujuan untuk memastikan bahwa siswa yang diterima memiliki potensi dan kemampuan yang sesuai dengan standar pendidikan yang ditetapkan oleh sekolah.
                </p>
                <p className="mb-4">
                    Visi kami adalah menciptakan lingkungan belajar yang inklusif, inovatif, dan berorientasi pada pengembangan potensi siswa. Misi kami adalah memberikan pendidikan berkualitas tinggi, mendukung perkembangan karakter, dan mempersiapkan siswa untuk menghadapi tantangan masa depan dengan percaya diri.
                </p>
                <p className="mb-4">
                    Proses PPDB kami melibatkan beberapa tahap, termasuk pendaftaran online, seleksi administrasi, tes masuk, dan wawancara. Kami juga menyediakan berbagai informasi dan sumber daya untuk membantu calon siswa dan orang tua memahami proses ini dengan lebih baik.
                </p>
                <p className="mb-4">
                    Kami percaya bahwa setiap siswa memiliki potensi unik yang dapat dikembangkan melalui pendidikan yang tepat. Oleh karena itu, kami berkomitmen untuk memberikan kesempatan yang adil dan merata bagi semua calon siswa yang ingin bergabung dengan komunitas kami.
                </p>
                <p className="mb-4">
                    Untuk informasi lebih lanjut tentang PPDB, silakan nikmati halaman ini atau hubungi kami melalui kontak yang tersedia. Kami siap membantu Anda dalam proses pendaftaran dan menjawab pertanyaan yang mungkin Anda miliki.
                </p>
            </CardContent>
        </Card>
    )       
}