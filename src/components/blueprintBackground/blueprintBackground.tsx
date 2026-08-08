type BlueprintBackgroundProps = {
  children: React.ReactNode;
};

export default function BlueprintBackground({ children }: BlueprintBackgroundProps) {
  return (
    <main className="relative min-h-screen xl:h-screen w-full overflow-x-hidden overflow-y-auto xl:overflow-hidden bg-[#003062] bg-[linear-gradient(rgba(255,255,255,0.04)_1px,transparent_1px)] bg-[size:30px_30px] text-white">
      <div
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(255,255,255,0.04)_1px,transparent_1px)] bg-[size:30px_30px] "
      />
      <div className="relative z-10 min-h-full w-full">{children}</div>
    </main>
  );
}




// animate-[pulse-lines_9s_ease-in-out_infinite]