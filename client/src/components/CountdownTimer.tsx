import { useCountdown } from "../hooks/useCountdown";

function TimeBlock({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex flex-col items-center">
      <div className="bg-navy text-white text-3xl sm:text-5xl font-heading font-bold w-16 sm:w-20 h-16 sm:h-20 flex items-center justify-center rounded-lg shadow-md">
        {String(value).padStart(2, "0")}
      </div>
      <span className="text-xs sm:text-sm text-slate mt-1.5 uppercase tracking-wider font-medium">
        {label}
      </span>
    </div>
  );
}

export function CountdownTimer() {
  const { days, hours, minutes, seconds, total } = useCountdown();

  if (total <= 0) {
    return (
      <div className="text-center">
        <p className="text-2xl font-heading font-bold text-gold">
          The tournament has begun!
        </p>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center gap-3 sm:gap-5">
      <TimeBlock value={days} label="Days" />
      <span className="text-3xl sm:text-5xl font-bold text-navy/30 -mt-6">:</span>
      <TimeBlock value={hours} label="Hours" />
      <span className="text-3xl sm:text-5xl font-bold text-navy/30 -mt-6">:</span>
      <TimeBlock value={minutes} label="Min" />
      <span className="text-3xl sm:text-5xl font-bold text-navy/30 -mt-6">:</span>
      <TimeBlock value={seconds} label="Sec" />
    </div>
  );
}
