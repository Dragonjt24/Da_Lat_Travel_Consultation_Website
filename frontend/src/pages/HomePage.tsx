import { useEffect, useState } from "react"
import { getLocations } from "../services/locationService"
import type { Location } from "../types/location"
import LocationCard from '../components/tourism/LocationCard'
import { Link } from "react-router-dom"

function HomePage() {
  const [locations, setLocations] = useState<Location[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let isActive = true

    async function loadLocations() {
      try {
        setIsLoading(true)
        setError(null)
        const data = await getLocations()

        if (isActive) {
          setLocations(data)
        }
      } catch (err) {
        if (isActive) {
          setError(
            err instanceof Error
              ? err.message
              : "Đã xảy ra lỗi khi tải dữ liệu",
          )
        }
      } finally {
        if (isActive) {
          setIsLoading(false)
        }
      }
    }

    void loadLocations()

    return () => {
      isActive = false
    }
  }, [])

  return (
    <div>
      <section className="relative isolate overflow-hidden bg-[#173f35] text-white">
        <img src="/images/location-placeholder.svg" alt="" className="absolute inset-0 -z-20 h-full w-full object-cover opacity-30" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#102d27]/95 via-[#153c32]/80 to-transparent" />
        <div className="mx-auto max-w-7xl px-6 py-20 md:py-28">
          <span className="inline-flex rounded-full border border-white/30 bg-white/10 px-4 py-2 text-sm">Cẩm nang du lịch Đà Lạt</span>
          <h1 className="mt-6 max-w-2xl text-5xl font-bold leading-tight text-white md:text-7xl">Chạm vào nhịp sống cao nguyên</h1>
          <p className="mt-5 max-w-xl text-lg leading-8 text-white/80">Khám phá những góc Đà Lạt nên thơ, tìm điểm đến hợp gu và lên kế hoạch cho chuyến đi của riêng bạn.</p>
          <div className="mt-8 flex flex-wrap gap-3"><Link to="/locations" className="rounded-full bg-[#f1c879] px-6 py-3 font-semibold text-emerald-950 hover:bg-[#ffdc9e]">Khám phá địa điểm</Link><Link to="/ai" className="rounded-full border border-white/40 px-6 py-3 font-semibold text-white hover:bg-white/10">Lên lịch cùng AI</Link></div>
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-5 py-16 md:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm font-bold uppercase tracking-[.18em] text-emerald-700">Từ cơ sở dữ liệu</p><h2 className="mt-2 text-3xl font-bold">Địa điểm nổi bật tại Đà Lạt</h2></div><Link className="font-semibold text-emerald-800 hover:underline" to="/locations">Xem tất cả →</Link></div>

  {isLoading ? (
    <p className="text-gray-500">
      Đang tải danh sách địa điểm...
    </p>
  ) : error ? (
    <div className="rounded-lg bg-red-50 p-4 text-red-700">
      <p>{error}</p>
      <button
        type="button"
        className="mt-2 underline"
        onClick={() => window.location.reload()}
      >
        Thử tải lại trang
      </button>
    </div>
  ) : locations.length === 0 ? (
    <p className="text-gray-500">
      Chưa có địa điểm nào được công khai.
    </p>
  ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {locations.map((location) => (
              <LocationCard
                key={location.id}
                name={location.name}
                address={location.address}
                image={location.image_url || "/images/location-placeholder.svg"}
                description={location.description}
                priceMin={location.price_min}
                openingTime={location.opening_time}
                rating={0}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

export default HomePage
