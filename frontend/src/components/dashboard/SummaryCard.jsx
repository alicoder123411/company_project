const SummaryCard = ({ title, value, subtitle, icon: Icon, valueClassName = '' }) => {
  return (
    <div className="card kpi-card">
      <div className="kpi-label">
        <span>{title}</span>
        {Icon && <Icon size={16} />}
      </div>
      <div className={`kpi-value ${valueClassName}`}>{value}</div>
      {subtitle && <div className="kpi-meta">{subtitle}</div>}
    </div>
  );
};

export default SummaryCard;
