import { formatDate, formatRelativeTime } from "@/utils/date";

type RelativeDateProps = {
  value?: string | null;
};

export default function RelativeDate({ value }: RelativeDateProps) {
  if (!value) {
    return <span className="muted">Not available</span>;
  }

  return (
    <div className="relative-date">
      <time dateTime={value}>{formatDate(value)}</time>

      <span className="muted relative-date-caption pl-1">
        ({formatRelativeTime(value)})
      </span>
    </div>
  );
}
