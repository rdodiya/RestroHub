import { Sun, Moon } from 'lucide-react';

/**
 * Dark / Light mode toggle for the restaurant's public website template.
 * This is separate from the admin panel theme.
 */
const WebsiteModeToggle = ({ mode, onModeChange }) => {
  const isWebsiteDark = mode === 'dark';

  return (
    <div className="overflow-hidden rounded-2xl border px-4 py-4 sm:px-6 sm:py-5 border-line bg-raised">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-sm font-semibold sm:text-base text-fg">Website Display Mode</h3>
          <p className="text-xs sm:text-sm text-fg-3">
            Choose how your restaurant website appears to customers
          </p>
        </div>

        {/* Toggle pill */}
        <div className="inline-flex rounded-xl border p-1 border-line bg-surface">
          <button
            onClick={() => onModeChange('light')}
            className={`
              flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors
              ${!isWebsiteDark ? 'bg-raised text-fg shadow-sm' : 'text-fg-3 hover:text-fg-2'}
            `}
            aria-pressed={!isWebsiteDark}
          >
            <Sun className="h-4 w-4" />
            Light
          </button>
          <button
            onClick={() => onModeChange('dark')}
            className={`
              flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors
              ${isWebsiteDark ? 'bg-raised text-fg shadow-sm' : 'text-fg-3 hover:text-fg-2'}
            `}
            aria-pressed={isWebsiteDark}
          >
            <Moon className="h-4 w-4" />
            Dark
          </button>
        </div>
      </div>
    </div>
  );
};

export default WebsiteModeToggle;
