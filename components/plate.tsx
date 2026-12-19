/** Кыргызский номерной знак: код региона слева, номер справа. */
export function Plate({ region, className = "" }: { region?: string; className?: string }) {
  return (
    <span
      className={`inline-flex items-stretch rounded-[0.16em] border-[0.05em] border-[#14171d] bg-[#f6f6f3] font-plate leading-none font-bold text-[#14171d] shadow-[0_0_0_0.04em_#f6f6f3] ${className}`}
    >
      {region && (
        <span className="flex flex-col items-center justify-center border-r-[0.05em] border-[#14171d] px-[0.16em]">
          <span className="text-[0.5em]">{region}</span>
          <span className="mt-[0.12em] text-[0.26em]">KG</span>
        </span>
      )}
      <span className="px-[0.18em] py-[0.1em] tracking-[0.03em]">777</span>
    </span>
  );
}
