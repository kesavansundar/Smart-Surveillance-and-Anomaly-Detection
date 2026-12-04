export default function StatCard({ label, value, meta, icon: Icon, tone = "cyan" }) {
  return (
    <div className="card stat-card">
      <div className="stat-card-top">
        <span className="stat-label">{label}</span>
        {Icon && (
          <div className={`stat-icon ${tone}`}>
            <Icon size={19} />
          </div>
        )}
      </div>
      <div className="stat-value">{value}</div>
      {meta && <div className="stat-meta">{meta}</div>}
    </div>
  );
}
