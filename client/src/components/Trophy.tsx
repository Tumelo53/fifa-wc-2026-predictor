export function Trophy() {
  return (
    <div className="animate-float relative w-32 h-40 mx-auto">
      {/* Trophy cup */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-20 h-16 bg-gold rounded-b-[40%] border-4 border-gold-dark" />
      {/* Left handle */}
      <div className="absolute top-2 left-1 w-6 h-10 border-4 border-gold-dark rounded-l-full border-r-0" />
      {/* Right handle */}
      <div className="absolute top-2 right-1 w-6 h-10 border-4 border-gold-dark rounded-r-full border-l-0" />
      {/* Stem */}
      <div className="absolute top-16 left-1/2 -translate-x-1/2 w-4 h-10 bg-gold-dark" />
      {/* Base */}
      <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-20 h-5 bg-gold rounded-t-md border-2 border-gold-dark" />
      {/* Glow */}
      <div className="absolute -inset-4 bg-gold/10 rounded-full blur-2xl animate-pulse-glow" />
    </div>
  );
}
