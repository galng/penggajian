import React from 'react';

interface EmptyStateProps {
  title: string;
  description?: string;
  action?: React.ReactNode;
}

export default function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="empty-state-modern">
      <div className="empty-state-icon-wrap">
        <svg width="48" height="48" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="8" y="12" width="32" height="28" rx="3" stroke="#CBD5E1" strokeWidth="2" fill="none"/>
          <line x1="14" y1="20" x2="34" y2="20" stroke="#CBD5E1" strokeWidth="2" strokeLinecap="round"/>
          <line x1="14" y1="26" x2="30" y2="26" stroke="#CBD5E1" strokeWidth="2" strokeLinecap="round"/>
          <line x1="14" y1="32" x2="26" y2="32" stroke="#CBD5E1" strokeWidth="2" strokeLinecap="round"/>
        </svg>
      </div>
      <h4 className="empty-state-title">{title}</h4>
      {description && <p className="empty-state-desc">{description}</p>}
      {action && <div className="empty-state-action">{action}</div>}
    </div>
  );
}
