"use client";

/** 等寬數字顯示；缺值顯示「—」。 */
export default function Num({
  value,
  decimals = 1,
  className = "",
}: {
  value: number | null;
  decimals?: number;
  className?: string;
}) {
  return (
    <span className={`num ${className}`}>
      {value === null ? "—" : value.toFixed(decimals)}
    </span>
  );
}
