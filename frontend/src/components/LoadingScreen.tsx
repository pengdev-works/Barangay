export function LoadingScreen({ message = 'Loading La Paz BMIS...' }: { message?: string }) {
  return (
    <div
      className="min-h-screen bg-gradient-to-br from-[#091a32] via-[#0f294a] to-[#163b6b] flex flex-col items-center justify-center p-6 text-center text-white"
      role="status"
      aria-live="polite"
    >
      <div className="animate-scale-in flex flex-col items-center max-w-sm w-full">
        <div className="relative flex items-center justify-center mb-6">
          <div className="w-28 h-28 rounded-full border-4 border-white/15 border-t-amber-400 animate-spin" />
          <img
            src="/lapaz-logo.jpg"
            alt="Municipality of La Paz, Abra Seal"
            className="w-22 h-22 rounded-full object-cover bg-white p-0.5 shadow-xl absolute"
          />
        </div>

        <p className="text-[11px] uppercase tracking-[0.2em] text-amber-300 font-semibold">
          Republic of the Philippines • Province of Abra
        </p>
        <h1 className="text-xl font-bold tracking-tight text-white mt-1">
          Municipality of La Paz
        </h1>
        <p className="text-xs text-blue-200 mt-0.5">
          Barangay Management &amp; Information System
        </p>

        <div className="w-48 h-1 bg-white/15 rounded-full overflow-hidden mt-6">
          <div className="w-20 h-full bg-amber-400 rounded-full animate-shimmer-bar" />
        </div>
        <p className="text-xs font-medium text-blue-100 mt-3">{message}</p>
      </div>
    </div>
  );
}
