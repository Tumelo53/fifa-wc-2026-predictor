interface TeamFlagProps {
  flagUrl: string;
  name: string;
  size?: "sm" | "md" | "lg";
}

const sizes = {
  sm: "w-6 h-4",
  md: "w-8 h-6",
  lg: "w-12 h-8",
};

export function TeamFlag({ flagUrl, name, size = "md" }: TeamFlagProps) {
  return (
    <img
      src={flagUrl}
      alt={`${name} flag`}
      className={`${sizes[size]} object-cover rounded-sm shadow-sm`}
      loading="lazy"
    />
  );
}
