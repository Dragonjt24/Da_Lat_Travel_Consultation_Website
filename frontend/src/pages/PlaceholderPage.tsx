import { Link } from 'react-router-dom';

type PlaceholderPageProps = {
  title: string;
  description: string;
};

export default function PlaceholderPage({ title, description }: PlaceholderPageProps) {
  return (
    <div className="mx-auto max-w-2xl px-4 py-20 text-center">
      <h1 className="font-display text-4xl font-bold text-[#1F4D3A]">{title}</h1>
      <p className="mt-3 text-sm leading-relaxed text-[#53645B]">{description}</p>
      <Link
        to="/"
        className="mt-6 inline-block rounded-xl bg-[#1F4D3A] px-6 py-3 text-sm font-semibold text-[#F8F5EF]"
      >
        Quay về trang chủ
      </Link>
    </div>
  );
}
