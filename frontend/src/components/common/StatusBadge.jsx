const StatusBadge = ({ label, variant = 'neutral' }) => {
  const allowed = ['positive', 'negative', 'neutral', 'warning'];
  const safeVariant = allowed.includes(variant) ? variant : 'neutral';

  return <span className={`badge badge-${safeVariant}`}>{label}</span>;
};

export default StatusBadge;
