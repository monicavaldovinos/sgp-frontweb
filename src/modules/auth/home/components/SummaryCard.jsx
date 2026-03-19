export default function SummaryCard({
  icon,
  title,
  value,
  variant = "default",
}) {
  return (
    <div className={`summary-card ${variant}`}>
      <div className="summary-icon">{icon}</div>

      <div className="summary-info">
        <span className="summary-title">{title}</span>
      </div>

      <div className="summary-value">{value}</div>
    </div>
  );
}