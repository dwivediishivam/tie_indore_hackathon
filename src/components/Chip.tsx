const TONES = {
  LIVE: "bg-[#1b7f4b]", SIMULATED: "bg-[#b26a00]", EXPORT: "bg-[#1f5fad]", ROADMAP: "bg-[#747775]",
} as const;

export const Chip = ({ kind }: { kind: keyof typeof TONES }) => (
  <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold tracking-wide text-white ${TONES[kind]}`}>{kind}</span>
);
