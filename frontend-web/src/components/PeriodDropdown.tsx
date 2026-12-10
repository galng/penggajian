import { useState, useRef, useEffect } from 'react';

const MONTHS = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];

interface Props {
  month: number;
  year: number;
  onMonthChange: (month: number) => void;
  onYearChange: (year: number) => void;
  years?: number[];
  compact?: boolean;
}

export default function PeriodDropdown({ month, year, onMonthChange, onYearChange, years, compact }: Props) {
  const [showMonth, setShowMonth] = useState(false);
  const [showYear, setShowYear] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);

  const currentYear = new Date().getFullYear();
  const yearList = years && years.length > 0
    ? years
    : Array.from({ length: currentYear + 10 - (Math.min(currentYear - 30, year - 5)) + 1 }, (_, i) => Math.min(currentYear - 30, year - 5) + i);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setShowMonth(false);
        setShowYear(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const prevPeriod = () => {
    if (month === 0) {
      onMonthChange(11);
      onYearChange(year - 1);
    } else {
      onMonthChange(month - 1);
    }
  };

  const nextPeriod = () => {
    if (month === 11) {
      onMonthChange(0);
      onYearChange(year + 1);
    } else {
      onMonthChange(month + 1);
    }
  };

  return (
    <div className="period-dropdown" ref={ref}>
      <button
        type="button"
        className="period-nav-btn"
        onClick={prevPeriod}
        aria-label="Bulan sebelumnya"
        title="Bulan sebelumnya"
      >
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="15 18 9 12 15 6" />
        </svg>
      </button>

      <div className="period-dropdown-main">
        <button
          type="button"
          className={`dropdown-trigger ${compact ? 'period-trigger-sm' : ''} ${showMonth ? 'is-open' : ''}`}
          onClick={() => { setShowMonth(!showMonth); setShowYear(false); }}
        >
          <span className="period-trigger-label">{MONTHS[month]}</span>
          <svg className={`dropdown-chevron ${showMonth ? 'rotate' : ''}`} viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </button>
        {showMonth && (
          <div className="dropdown-menu period-menu">
            {MONTHS.map((m, i) => (
              <div
                key={i}
                className={`dropdown-item period-item ${i === month ? 'active' : ''}`}
                onClick={() => { onMonthChange(i); setShowMonth(false); }}
              >
                {i === month && <span className="period-check">✓</span>}
                {m}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="period-dropdown-main">
        <button
          type="button"
          className={`dropdown-trigger ${compact ? 'period-trigger-sm' : ''} ${showYear ? 'is-open' : ''}`}
          onClick={() => { setShowYear(!showYear); setShowMonth(false); }}
        >
          <span className="period-trigger-label">{year}</span>
          <svg className={`dropdown-chevron ${showYear ? 'rotate' : ''}`} viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </button>
        {showYear && (
          <div className="dropdown-menu period-menu period-menu-years">
            {yearList.map(yr => (
              <div
                key={yr}
                className={`dropdown-item period-item ${yr === year ? 'active' : ''}`}
                onClick={() => { onYearChange(yr); setShowYear(false); }}
              >
                {yr === year && <span className="period-check">✓</span>}
                {yr}
              </div>
            ))}
          </div>
        )}
      </div>

      <button
        type="button"
        className="period-nav-btn"
        onClick={nextPeriod}
        aria-label="Bulan berikutnya"
        title="Bulan berikutnya"
      >
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="9 18 15 12 9 6" />
        </svg>
      </button>
    </div>
  );
}
