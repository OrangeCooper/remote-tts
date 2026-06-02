interface SliderProps {
  label: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (value: number) => void;
}

export function Slider({ label, min, max, step, value, onChange }: SliderProps) {
  return (
    <label className="grid gap-2 rounded-[20px] bg-white/[0.07] px-4 py-3 text-sm text-white/82">
      <span className="flex items-center justify-between gap-4">
        <span>{label}</span>
        <span className="tabular-nums text-white/60">{value.toFixed(step < 1 ? 1 : 0)}</span>
      </span>
      <input
        className="accent-cyan-200"
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </label>
  );
}
