import { CONTENT_MAX, countChars } from "@/lib/types";

type Props = {
  value: string;
  onChange: (value: string) => void;
  label?: string;
};

export default function ContentField({
  value,
  onChange,
  label = "오늘 배운 것",
}: Props) {
  const length = countChars(value);
  return (
    <label className="flex flex-col gap-1">
      <span className="flex justify-between text-sm font-medium text-zinc-700">
        {label}
        <span className={length > CONTENT_MAX ? "text-red-600" : "text-zinc-400"}>
          {length}/{CONTENT_MAX}
        </span>
      </span>
      <textarea
        name="content"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        maxLength={CONTENT_MAX * 2}
        rows={3}
        placeholder="오늘 배운 것을 한 줄로 남겨 보세요"
        className="resize-none rounded-lg border border-zinc-300 px-3 py-2 text-base focus:border-zinc-900 focus:outline-none"
      />
    </label>
  );
}
