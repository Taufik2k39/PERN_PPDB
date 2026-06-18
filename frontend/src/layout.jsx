import Navbar from './Navbar'
import { Outlet } from 'react-router-dom'
import Sidebar from './Sidebar'
function Layout() {
  return (
    <div className="min-h-screen w-full bg-linear-to-br from-indigo-400 via-blue-400 to-sky-400 text-stone-900
     dark:from-cyan-600 dark:via-sky-600 dark:to-blue-600 dark:text-white">
      <Sidebar />
      <Navbar />
      <main className="min-h-screen px-4 pb-24 pt-32 md:pb-8 md:pl-64 md:pr-8 md:pt-20 lg:pr-10">
        <section className="mx-auto w-full max-w-7xl rounded-3xl border border-white/40 bg-white/45 p-4 shadow-sm backdrop-blur-sm dark:border-white/10 dark:bg-slate-900/35 md:p-6 lg:p-8">
          <Outlet />
        </section>
      </main>
    </div>
  )
}
export default Layout