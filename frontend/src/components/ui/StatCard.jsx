import React from 'react';

const StatCard = ({ title, value, icon, color = '#4f46e5', trend, trendLabel, subtitle }) => {
  return (
    <div className="stat-card">
      <div className="stat-card-header">
        <div>
          <p className="stat-card-title">{title}</p>
          <h2 className="stat-card-value">{value ?? '—'}</h2>
          {subtitle && <p className="stat-card-subtitle">{subtitle}</p>}
        </div>
        <div className="stat-card-icon" style={{ background: `${color}22`, color }}>
          {icon}
        </div>
      </div>
      {trend !== undefined && (
        <div className={`stat-card-trend ${trend >= 0 ? 'positive' : 'negative'}`}>
          {trend >= 0 ? '↑' : '↓'} {Math.abs(trend)}% {trendLabel}
        </div>
      )}
    </div>
  );
};

export default StatCard;
