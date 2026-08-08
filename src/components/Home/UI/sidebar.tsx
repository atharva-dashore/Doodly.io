import { raleway } from "@/lib/fonts";
import { House, PlusSquare, LogIn, Settings, Info, CircleQuestionMark, X } from "lucide-react";
import Image from "next/image";
import { motion } from "framer-motion";

type SidebarProps = {
  isOpen?: boolean;
  onClose?: () => void;
  onAboutClick?: () => void;
  onHowToPlayClick?: () => void;
};

export default function Sidebar({ isOpen = false, onClose, onAboutClick, onHowToPlayClick }: SidebarProps) {
  const menu = [
    { icon: House, label: "HOME", active: true },
    { icon: Settings, label: "SETTINGS" },
    { icon: Info, label: "ABOUT", onClick: onAboutClick },
    { icon: CircleQuestionMark, label: "How to Play", onClick: onHowToPlayClick },
  ];

  const handleItemClick = (onClick?: () => void) => {
    onClick?.();
    onClose?.();
  };

  const card = (
    <div className="relative w-[265px] h-[450px] overflow border border-[#d8ccb5] bg-[#f4efe5] shadow-[0_14px_28px_rgba(0,0,0,0.18)]">

      <div className="absolute -top-10 -left-8"><Image src="/blue_tape.png" alt="Skribbl" width={100} height={100} priority /></div>

      <div className="absolute inset-0 bg-[repeating-linear-gradient(to_bottom,transparent_0px,transparent_27px,rgba(170,160,145,.28)_28px)]" />

      <div className="absolute left-[26px] top-0 h-full w-[2px] bg-[#e08a8a]" />

      <div className="relative gap-6 z-10 flex h-full flex-col justify-center">
        {menu.map((item) => {
          const Icon = item.icon;

          return (
            <button
              key={item.label}
              onClick={() => handleItemClick(item.onClick)}
              className={`group flex h-[71px] items-center gap-6 px-9 transition-all ${item.active ? "text-[#153e71]" : "text-[#16457e]/90 hover:bg-blue-300/30 duration-400"}`}
            >
              <Icon size={30} strokeWidth={2} className="transition-transform group-hover:translate-x-px" />
              <span className={`text-[17px] font-semibold tracking-[0.05em] transition-transform group-hover:translate-x-0.5`}>{item.label}</span>
            </button>
          );
        })}
      </div>

    </div>
  );

  return (
    <>
      {/* Desktop: static sidebar, always visible */}
      <motion.aside
        initial={{ opacity: 0, y: -8, rotate: -1, scale: 0.9 }}
        animate={{ opacity: 1, y: 0, rotate: 0, scale: 0.9 }}
        transition={{ duration: 0.5, delay: 0.1, ease: "easeOut" }}
        className="relative hidden xl:flex flex-col items-center h-165 justify-start mt-25"
      >
        {card}
      </motion.aside>

      {/* Mobile / tablet: slide-in drawer */}
      <div
        className={`fixed inset-0 z-[60] xl:hidden transition-opacity duration-300 ${isOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"}`}
        aria-hidden={!isOpen}
      >
        <div className="absolute inset-0 bg-black/50" onClick={onClose} />

        <aside
          className={`absolute left-0 top-0 flex h-full flex-col items-center justify-center pl-4 pr-10 transition-transform duration-300 ease-out ${isOpen ? "translate-x-0" : "-translate-x-full"}`}
        >
          <button
            onClick={onClose}
            aria-label="Close menu"
            className="absolute right-2 top-6 flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
          >
            <X size={20} />
          </button>
          {card}
        </aside>
      </div>
    </>
  );
}
