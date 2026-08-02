type BlueprintBackgroundProps = {
  children: React.ReactNode;
};

export default function BlueprintBackground({ children }: BlueprintBackgroundProps) {
  return (
    <main className="h-screen w-full overflow-hidden bg-[#003062] bg-[linear-gradient(rgba(255,255,255,0.04)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.04)_1px,transparent_1px)] bg-[size:30px_30px] text-white">
      {children}
    </main>
  );
}