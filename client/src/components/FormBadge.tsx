import { formLabel } from "../utils/form";
import { getElo } from "../utils/simulation";

interface FormBadgeProps {
  teamId: string;
  fallbackElo: number;
  showLabel?: boolean;
}

export function FormBadge({ teamId, fallbackElo, showLabel = true }: FormBadgeProps) {
  const baseElo = getElo(teamId, fallbackElo);
  const { label, icon, color } = formLabel(teamId, baseElo);

  return (
    <span
      className={`inline-flex items-center gap-1 text-xs font-semibold ${color}`}
      title={`Recent form: ${label}`}
    >
      <span>{icon}</span>
      {showLabel && <span>{label}</span>}
    </span>
  );
}
