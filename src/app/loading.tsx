export default function Loading() {
  return (
    <main className="flex flex-1 items-center justify-center px-6 py-24">
      <div className="w-full max-w-3xl border-t border-white/[0.14] pt-5">
        <div className="skeleton h-3 w-24" />
        <div className="skeleton mt-5 h-12 w-3/4" />
        <div className="skeleton mt-4 h-4 w-2/3 opacity-70" />
        <div className="mt-12 grid gap-3 sm:grid-cols-3">
          {[0, 1, 2].map((item) => <div key={item} className="surface h-32 p-5" />)}
        </div>
      </div>
    </main>
  );
}
