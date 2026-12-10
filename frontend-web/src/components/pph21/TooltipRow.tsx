import React, { useState } from 'react';
import { formatRupiah } from '../../utils/format';

interface TooltipRowProps {
  label: string;
  value: number;
  tooltip?: string;
  sumber?: string;
  total?: boolean;
  zeroLabel?: string;
  color?: 'green' | 'blue' | 'orange' | 'red' | 'default';
}

const COLOR_MAP: Record<string, { label: string; value: string; bg: string }> = {
  green: { label: 'var(--success)', value: 'var(--success)', bg: '#E8F5E9' },
  blue: { label: 'var(--primary)', value: 'var(--primary-dark)', bg: '#E3F2FD' },
  orange: { label: '#E65100', value: '#E65100', bg: '#FFF3E0' },
  red: { label: '#D32F2F', value: '#D32F2F', bg: '#FFEBEE' },
  default: { label: 'var(--gray-700)', value: 'var(--gray-900)', bg: 'transparent' },
};

export default function TooltipRow({ label, value, tooltip, sumber, total, zeroLabel, color = 'default' }: TooltipRowProps) {
  const [showTip, setShowTip] = useState(false);
  const c = COLOR_MAP[color] || COLOR_MAP.default;

  const isZero = value === 0;
  const zeroBadge = isZero ? (zeroLabel || 'Tidak Ada') : null;

  return (
    <div
      className={`pph21-row ${total ? 'pph21-total' : ''}`}
      style={{
        borderLeft: total ? `3px solid ${c.value}` : 'none',
        paddingLeft: total ? 8 : 0,
        background: total ? c.bg : 'transparent',
        borderRadius: total ? 4 : 0,
        position: 'relative',
      }}
    >
      <span className="pph21-label" style={{ color: c.label, display: 'flex', alignItems: 'center', gap: 6 }}>
        {label}
        {tooltip && (
          <span
            style={{ cursor: 'pointer', fontSize: 10, color: 'var(--gray-400)', position: 'relative' }}
            onMouseEnter={() => setShowTip(true)}
            onMouseLeave={() => setShowTip(false)}
            onClick={() => setShowTip(!showTip)}
          >
            ⓘ
            {showTip && (
              <span style={{
                position: 'absolute', bottom: '100%', left: 0, zIndex: 100,
                background: '#333', color: '#fff', padding: '6px 10px', borderRadius: 6,
                fontSize: 11, maxWidth: 280, whiteSpace: 'normal',
                fontWeight: 400, boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
              }}>
                <strong style={{ display: 'block', marginBottom: 2 }}>Formula:</strong>
                {tooltip}
                {sumber && <><br /><strong>Sumber:</strong> {sumber}</>}
              </span>
            )}
          </span>
        )}
      </span>
      <span className="pph21-value" style={{ color: c.value }}>
        {zeroBadge ? (
          <span style={{
            fontSize: 10, padding: '1px 6px', borderRadius: 10,
            background: '#f0f0f0', color: '#999', fontWeight: 400,
          }}>
            {zeroBadge}
          </span>
        ) : formatRupiah(value)}
      </span>
    </div>
  );
}
