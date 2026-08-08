type BlueprintFrameProps = {
  children: React.ReactNode;
};

export default function BlueprintFrame({ children }: BlueprintFrameProps) {
  return (
    <div className="min-h-screen p-4 sm:p-3 lg:p-4">
      <div className="relative min-h-[calc(100vh-32px)] overflow-hidden sm:min-h-[calc(100vh-24px)] lg:min-h-[calc(100vh-32px)] w-full border-[2.5px] border-white/75">
        {children}
      </div>
    </div>
  );
}