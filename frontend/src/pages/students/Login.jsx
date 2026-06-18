"use client"

import { useState } from "react"
import { useNavigate, Link } from "react-router-dom"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { studentApi } from "@/services/api"

export default function Login() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [formData, setFormData] = useState({
    nisn: "",
    password: "",
  })

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError("")

    const normalizedNisn = formData.nisn.trim()

    if (!normalizedNisn || !formData.password) {
      setError("NISN dan Password wajib diisi")
      return
    }

    setLoading(true)
    try {
      const response = await studentApi.login({
        nisn: normalizedNisn,
        password: formData.password,
      })

      if (response?.token) {
        // Token sudah disimpan oleh studentApi.login
        navigate("/students/me")
      }
    } catch (err) {
      if (err?.response?.data?.requires_verification) {
        navigate("/students/verify", {
          state: {
            nisn: normalizedNisn,
          },
        })
        return
      }

      const message = err.response?.data?.message || err.message || "Gagal login"
      setError(message)
      console.error("Login error:", err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className=" bg-linear-to-br from-indigo-400 via-blue-400 to-sky-400 min-h-screen flex items-center justify-center font-sans dark:from-cyan-600 dark:via-sky-600 dark:to-blue-600">
      <Card className="w-full max-w-md shadow-md">
        <CardHeader>
          <CardTitle className="text-2xl text-center text-blue-600">Login Siswa</CardTitle>
        </CardHeader>
        <CardContent>
          {error && (
            <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
              {error}
            </div>
          )}
          <form className="space-y-4" onSubmit={handleSubmit}>
            {/* Input NISN */}
            <div>
              <Label htmlFor="nisn">NISN</Label>
              <Input 
                id="nisn" 
                name="nisn"
                placeholder="Masukkan NISN" 
                value={formData.nisn}
                onChange={handleChange}
                required
              />
            </div>

            {/* Input Password */}
            <div>
              <Label htmlFor="password">Password</Label>
              <Input 
                id="password" 
                name="password"
                type="password" 
                placeholder="Masukkan Password" 
                value={formData.password}
                onChange={handleChange}
                required
              />
            </div>

            {/* Tombol Login */}
            <Button 
              type="submit" 
              className="w-full bg-blue-500 hover:bg-blue-600 text-white"
              disabled={loading}
            >
              {loading ? "Loading..." : "Login"}
            </Button>
          </form>

          {/* Link ke Signup */}
          <div className="mt-4 text-center text-sm text-slate-600">
            Belum punya akun?{" "}
            <Link to="/students/signup" className="text-blue-600 hover:underline font-semibold">
              Daftar di sini
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
