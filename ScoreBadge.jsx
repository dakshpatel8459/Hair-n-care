import { getScoreTone } from '../utils/formatters';

export default function ScoreBadge({ score }) {
  const label =
    score === null || score === undefined ? 'Unclear Image' : `${score} / 100`;

  return (
    <span
      className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${getScoreTone(
        score
      )}`}
    >
      {label}
    </span>
  );
}
