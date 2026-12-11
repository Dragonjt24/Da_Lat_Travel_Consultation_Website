type LocationCardProps = {
    key: string
    name: string
    image: string
    address: string
    rating: number
  description?: string
  priceMin?: number | string | null
  openingTime?: string | null
}

function LocationCard({
  name,
  image,
  address,
  rating,
  description,
  priceMin,
  openingTime,
}: LocationCardProps) {
  return (
    <article className="overflow-hidden rounded-2xl border bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg">

      <img
        src={image}
        alt={name}
        className="h-56 w-full object-cover"
        onError={(event) => { event.currentTarget.onerror = null; event.currentTarget.src = "/images/location-placeholder.svg" }}
      />

      <div className="p-5">

        <div className="mb-2 flex items-start justify-between gap-3">
          <h3 className="text-lg font-semibold">
            {name}
          </h3>

          <span className="text-sm text-yellow-500">
            ★ {rating}
          </span>
        </div>

        <p className="text-sm text-gray-500">
          {address}
        </p>
        {description && <p className="mt-3 line-clamp-3 text-sm leading-6 text-slate-600">{description}</p>}
        {(priceMin != null || openingTime) && <div className="mt-4 flex flex-wrap gap-2 text-xs font-medium text-emerald-800">{priceMin != null && <span className="rounded-full bg-emerald-50 px-3 py-1">Từ {Number(priceMin).toLocaleString("vi-VN")}₫</span>}{openingTime && <span className="rounded-full bg-slate-100 px-3 py-1">Mở cửa {openingTime.slice(0,5)}</span>}</div>}

      </div>

    </article>
  )
}

export default LocationCard
