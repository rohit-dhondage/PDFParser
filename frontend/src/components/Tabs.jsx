import { useRef } from 'react';
import './Tabs.css';

export function Tabs({
  tabs,
  activeId,
  onChange,
  fullWidth = false,
  ariaLabel = 'Tabs',
  className = '',
}) {
  const listRef = useRef(null);

  const handleKeyDown = (event, index) => {
    let nextIndex = -1;
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length;
    if (event.key === 'ArrowLeft')
      nextIndex = (index - 1 + tabs.length) % tabs.length;
    if (event.key === 'Home') nextIndex = 0;
    if (event.key === 'End') nextIndex = tabs.length - 1;

    if (nextIndex !== -1) {
      event.preventDefault();
      const target = tabs[nextIndex];
      onChange(target.id);
      const buttons = listRef.current?.querySelectorAll('[role="tab"]');
      buttons?.[nextIndex]?.focus();
    }
  };

  return (
    <div
      ref={listRef}
      className={`ipdf-tabs ${fullWidth ? 'ipdf-tabs--full' : ''} ${className}`.trim()}
      role="tablist"
      aria-label={ariaLabel}
    >
      {tabs.map((tab, index) => {
        const isActive = tab.id === activeId;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={`tab-${tab.id}`}
            aria-selected={isActive}
            tabIndex={isActive ? 0 : -1}
            className={`ipdf-tabs__tab ${isActive ? 'ipdf-tabs__tab--active' : ''}`.trim()}
            onClick={() => onChange(tab.id)}
            onKeyDown={(e) => handleKeyDown(e, index)}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export default Tabs;
