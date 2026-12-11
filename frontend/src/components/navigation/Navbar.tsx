import { Link, NavLink, useNavigate } from "react-router-dom"

function Navbar() {
  return (
    <header className="sticky top-0 z-30 border-b border-emerald-950/5 bg-[#fbfaf6]/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 md:px-8">

        <Link to="/" className="flex items-center gap-2 text-xl font-bold tracking-tight text-emerald-950"><span className="grid size-9 place-items-center rounded-full bg-emerald-800 text-white">Đ</span>DaLat Travel</Link>

        <nav className="hidden items-center gap-8 md:flex">
          <NavLink to="/" className={({isActive})=>`text-sm font-medium transition hover:text-emerald-700 ${isActive?'text-emerald-800':''}`}>
            Trang chủ
          </NavLink>

          <NavLink to="/locations" className={({isActive})=>`text-sm font-medium transition hover:text-emerald-700 ${isActive?'text-emerald-800':''}`}>
            Địa điểm
          </NavLink>

          <NavLink to="/ai" className={({isActive})=>`text-sm font-medium transition hover:text-emerald-700 ${isActive?'text-emerald-800':''}`}>
            Tư vấn AI
          </NavLink>

          <NavLink to="/plans" className={({isActive})=>`text-sm font-medium transition hover:text-emerald-700 ${isActive?'text-emerald-800':''}`}>
            Về chúng tôi
          </NavLink>
        </nav>

        <AuthAction />

      </div>
    </header>
  )
}

function AuthAction() {
  const navigate = useNavigate()
  const signedIn = Boolean(localStorage.getItem("access_token"))
  return <button type="button" onClick={() => navigate(signedIn ? "/profile" : "/auth/login")} className="rounded-lg bg-green-700 px-5 py-2.5 font-medium text-white hover:bg-green-800">{signedIn ? "Tài khoản" : "Đăng nhập"}</button>
}

export default Navbar
