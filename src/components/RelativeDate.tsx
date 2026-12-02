import { formatDate, formatRelativeTime } from "@/utils/date";

type RelativeDateProps = {
  value?: string | null;
};

export default function RelativeDate({ value }: RelativeDateProps) {
  if (!value) {
    return <span className="text-[#536773]">Not available</span>;
  }

  return (
    <div>
      <time dateTime={value}>{formatDate(value)}</time>

      <span className="pl-1 text-[#536773]">({formatRelativeTime(value)})</span>
    </div>
  );
}
