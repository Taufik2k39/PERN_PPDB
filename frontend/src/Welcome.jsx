import { Card, CardDescription, CardHeader, CardTitle, CardContent} from '@/components/ui/card';
import { Link } from 'react-router-dom';
import { User, Users } from 'lucide-react';

export default function Welcome() {
    return (
        <div className="min-h-screen flex items-center justify-center bg-linear-to-br from-indigo-400 via-blue-400 to-sky-400 dark:from-cyan-600 dark:via-sky-600 dark:to-blue-600">
            <Card className="w-full max-w-md p-6 bg-white rounded-lg shadow-md">
                <CardHeader>
                    <CardTitle className="text-2xl font-bold text-center">Selamat Datang di Sistem Pendaftaran Sekolah</CardTitle>
                    <CardDescription className="text-center text-gray-600 mt-2">Silakan pilih jenis akun untuk masuk</CardDescription>
                </CardHeader>
                <CardContent className="mt-6">
                    <div className="flex flex-col space-y-4">
                        <Link to="/students/login" className="w-full px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 text-center">
                            <User className="inline mr-2" />
                            Login sebagai Siswa
                        </Link>
                        <Link to="/admin/login" className="w-full px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 text-center">
                            <Users className="inline mr-2" />
                            Login sebagai Admin
                        </Link>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}