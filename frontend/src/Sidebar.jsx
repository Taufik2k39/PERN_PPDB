import ResponsiveNavLink from "@/components/ResponsiveNavLink"
import { Card } from "@/components/ui/card"
import { matchPath, useLocation, useNavigate } from "react-router-dom"
import { clearAuthToken, getAuthRole, registrationApi, studentApi } from "@/services/api"
import { Calendar } from "@/components/ui/calendar"
import { useTheme } from "@/composable/useTheme"
import {
  ClipboardCheck,
  FileText,
  GraduationCap,
  Layers,
  LogOut,
  MoonStar,
  School,
  Sun,
  User,
  Users,
} from "lucide-react"
import { useEffect, useMemo, useState } from "react"

const menuCardClassName = "border-white/20 bg-white/15 p-0 text-black rounded-full aspect-square h-11 w-11 md:h-auto md:w-auto md:aspect-auto md:rounded-xl md:p-2"
const menuItemClassName = "flex h-full w-full items-center justify-center gap-2 rounded-full text-center text-xs font-semibold text-black transition-colors hover:bg-white/20 md:rounded-md md:px-3 md:py-2 md:justify-start md:text-left md:text-sm dark:text-white"
const menuActionClassName = menuItemClassName

const adminMenus = [
  { label: "Index PPDB", to: "/registrations", icon: FileText },
  { label: "Sekolah", to: "/schools", icon: School },
  { label: "Jurusan", to: "/pathways", icon: Layers },
  { label: "Nilai", to: "/scores", icon: GraduationCap },
  { label: "Siswa", to: "/students", icon: Users },
]

function Sidebar() {
  const navigate = useNavigate()
  const location = useLocation()
  const { theme, toggleTheme } = useTheme()
  const role = getAuthRole()
  const isAdmin = role === "admin" || role === "administrator"
  const isStudent = role === "siswa"
  const [studentRegistrationPath, setStudentRegistrationPath] = useState("/students/me")
  const [studentHasRegistration, setStudentHasRegistration] = useState(false)
  const [studentNotice, setStudentNotice] = useState("")

  const registrationIdFromCurrentRoute = useMemo(() => {
    const match = matchPath("/registrations/:id", location.pathname)
    return match?.params?.id || ""
  }, [location.pathname])

  useEffect(() => {
    const loadStudentRegistrationPath = async () => {
      if (!isStudent) {
        return
      }

      setStudentNotice("")

      if (registrationIdFromCurrentRoute) {
        setStudentRegistrationPath(`/registrations/${registrationIdFromCurrentRoute}`)
        setStudentHasRegistration(true)
        return
      }

      try {
        const [registrations, student] = await Promise.all([
          registrationApi.index(),
          studentApi.me(),
        ])

        const registrationList = Array.isArray(registrations) ? registrations : []
        const ownRegistration = registrationList.find(
          (item) => Number(item?.id_siswa) === Number(student?.id_siswa)
        )

        if (ownRegistration?.id_pendaftaran) {
          setStudentRegistrationPath(`/registrations/${ownRegistration.id_pendaftaran}`)
          setStudentHasRegistration(true)
          return
        }

        setStudentRegistrationPath("/students/me")
        setStudentHasRegistration(false)
      } catch {
        setStudentRegistrationPath("/students/me")
        setStudentHasRegistration(false)
      }
    }

    loadStudentRegistrationPath()
  }, [isStudent, registrationIdFromCurrentRoute])

  const handleStudentRegistrationClick = () => {
    if (!studentHasRegistration) {
      setStudentNotice("Pendaftaran belum tersedia. Silakan lengkapi data nilai dan submit pendaftaran terlebih dahulu di Akun SiswaKu.")
      return
    }

    setStudentNotice("")
    navigate(studentRegistrationPath)
  }

  const handleLogout = () => {
    clearAuthToken()
    navigate(isStudent ? "/students/login" : "/admin/login")
  }

  const navGridClassName = isStudent
    ? "grid grid-cols-3 gap-2 md:grid-cols-1 md:gap-3 items-start"
    : "grid grid-cols-3 gap-2 md:grid-cols-1 md:gap-3 items-start"

  return (
    <aside className={`fixed bottom-0 inset-x-0 z-40 border-t border-white/35 
      bg-slate-200 px-2 py-2 text-black shadow-lg backdrop-blur 
      md:inset-y-0 md:left-0 md:w-64 md:border-r md:border-t-0 
      dark:border-white/10 dark:bg-slate-900 
      md:h-screen md:flex md:flex-col ${isStudent ? "md:justify-start" : "md:justify-between"} md:overflow-y-auto`}>
      
      {/* Header */}
      <div className="hidden items-center gap-2 mb-4 md:mb-6 md:flex">
        <ClipboardCheck className="h-6 w-6 text-black/80 md:h-8 md:w-8 dark:text-white" />
        <span className="hidden md:inline text-4xl font-bold tracking-wide bg-clip-text text-black dark:text-white">
          PPDB
        </span>
      </div>

      {/* Navigation */}
      <nav className={navGridClassName}>
        {isStudent && (
          <>
            {studentNotice && (
              <Card className="col-span-3 border-amber-300 bg-amber-50 p-2 text-xs text-amber-700 md:col-span-1 md:text-sm">
                {studentNotice}
              </Card>
            )}
            <Card className={menuCardClassName}>
              <ResponsiveNavLink
                to="/students/me"
                onClick={() => setStudentNotice("")}
                aria-label="Akun SiswaKu"
                className={menuItemClassName}
              >
                <User className="h-4 w-4 shrink-0" />
                <span className="hidden md:inline">Akun SiswaKu</span>
              </ResponsiveNavLink>
            </Card>
            <Card className={menuCardClassName}>
              <button
                type="button"
                onClick={handleStudentRegistrationClick}
                aria-label="Pendaftaran"
                className={menuActionClassName}
              >
                <FileText className="h-4 w-4 shrink-0" />
                <span className="hidden md:inline">Pendaftaran</span>
              </button>
            </Card>
          </>
        )}

        {isAdmin && (
          <>
            {adminMenus.map((menu) => (
              <Card key={menu.to} className={menuCardClassName}>
                <ResponsiveNavLink
                  to={menu.to}
                  aria-label={menu.label}
                  className={menuItemClassName}
                >
                  <menu.icon className="h-4 w-4 shrink-0" />
                  <span className="hidden md:inline">{menu.label}</span>
                </ResponsiveNavLink>
              </Card>
            ))}
          </>
        )}

        {/* Logout */}
        <Card className={`${menuCardClassName} dark:text-white`}>
          <button
            type="button"
            onClick={handleLogout}
            aria-label="Logout"
            className={menuActionClassName}
          >
            <LogOut className="h-4 w-4 shrink-0" />
            <span className="hidden md:inline">Logout</span>
          </button>
        </Card>

        {/* Theme Toggle */}
        {(isAdmin || isStudent) && (
          <Card className={`${menuCardClassName} dark:text-white`}>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Light Mode" : "Dark Mode"}
              className={menuActionClassName}
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4 shrink-0 md:hidden" />
              ) : (
                <MoonStar className="h-4 w-4 shrink-0 md:hidden" />
              )}
              <span className="hidden md:inline">{theme === "dark" ? "Light Mode" : "Dark Mode"}</span>
            </button>
          </Card>
        )}

        {/* Calendar melibatkan role admin dan siswa */}
        {(isAdmin || isStudent) && (
          <Card className="hidden border-white/20 bg-white/15 p-2 text-black dark:text-white md:mt-3 md:block">
            <Calendar className="w-full rounded-xl bg-white/10" />
          </Card>
        )}
      </nav>
    </aside>
  )
}

export default Sidebar
