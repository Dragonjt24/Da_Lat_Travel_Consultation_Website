export function formatVnd(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return 'Liên hệ';
  }
  const num = Number(value);
  if (num === 0) return 'Miễn phí';
  return `${new Intl.NumberFormat('vi-VN').format(num)} đ`;
}

export function formatPriceRange(min?: number | null, max?: number | null): string {
  if ((min === null || min === undefined) && (max === null || max === undefined)) {
    return 'Miễn phí tham khảo';
  }
  const minVal = min ?? 0;
  const maxVal = max ?? minVal;
  if (minVal === 0 && maxVal === 0) return 'Miễn phí';
  if (minVal === 0 && maxVal > 0) return `0 – ${formatVnd(maxVal)}`;
  if (minVal === maxVal) return formatVnd(minVal);
  return `${new Intl.NumberFormat('vi-VN').format(minVal)} – ${formatVnd(maxVal)}`;
}

export function formatTimeShort(value?: string | null): string {
  if (!value) return '--:--';
  return value.slice(0, 5);
}

export function formatDateVi(value?: string | null): string {
  if (!value) return '';
  const dt = new Date(value);
  if (Number.isNaN(dt.getTime())) return value;
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(dt);
}
