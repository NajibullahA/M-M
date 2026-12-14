export function HeroBurger({ label }: { label: string }) {
  return (
    <figure
      role="img"
      aria-label={label}
      className="relative mx-auto aspect-square w-full max-w-md"
    >
      <div className="bg-orange/20 absolute inset-[8%] rotate-3 rounded-[38%_45%_40%_45%]" />
      <div className="bg-sun absolute top-[15%] right-[4%] size-16 rounded-full sm:size-20" />
      <div className="border-ember/25 absolute bottom-[14%] left-[3%] size-12 rotate-12 rounded-2xl border-4" />

      <div className="bg-orange absolute inset-x-[13%] top-[25%] h-[20%] rounded-[999px_999px_30px_30px] shadow-[inset_0_-10px_0_rgba(177,79,20,0.22)]">
        <span className="bg-cream absolute top-[28%] left-[25%] size-2 rotate-12 rounded-full" />
        <span className="bg-cream absolute top-[18%] left-[48%] h-2 w-3 -rotate-12 rounded-full" />
        <span className="bg-cream absolute top-[35%] right-[22%] size-2 rotate-45 rounded-full" />
      </div>
      <div className="bg-leaf absolute inset-x-[10%] top-[45%] h-[7%] -rotate-2 rounded-full shadow-[0_6px_0_#49752f]" />
      <div className="absolute inset-x-[14%] top-[50%] h-[12%] rounded-[30px] bg-[#6f3324] shadow-[inset_0_-8px_0_rgba(47,20,14,0.25)]" />
      <div className="bg-sun absolute top-[59%] right-[13%] left-[13%] h-[9%] [clip-path:polygon(0_0,100%_0,84%_100%,50%_45%,16%_100%)]" />
      <div className="bg-orange absolute inset-x-[13%] top-[66%] h-[14%] rounded-[25px_25px_80px_80px] shadow-[inset_0_8px_0_rgba(255,255,255,0.15),0_12px_0_rgba(34,30,27,0.12)]" />
    </figure>
  );
}
