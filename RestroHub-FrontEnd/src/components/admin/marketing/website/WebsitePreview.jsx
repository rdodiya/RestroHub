/**
 * WebsitePreview.jsx
 * Path: src/components/admin/marketing/website/WebsitePreview.jsx
 */

import { Eye, ExternalLink, Monitor, Smartphone, Tablet, RefreshCw } from 'lucide-react';
import { useState, useCallback, useRef } from 'react';
import { useSiteData } from '../../../../context/SiteContext';
import { useBranch } from '@context/BranchContext';

const SITE_ORIGIN = window.location.origin;

const getPreviewUrl = (slug, branch) => {
  if (!slug || !branch) return '';
  return `${SITE_ORIGIN}/Restrohub/${slug}/${branch}?preview=1`;
};

const WebsitePreview = () => {
  const [device, setDevice] = useState('desktop');
  const [reloadKey, setReloadKey] = useState(0);
  const { slug, siteData } = useSiteData();
  const iframeRef = useRef(null);

  const templateName = siteData?.templateKey || 'Modern';
  const themeName = siteData?.theme?.name || siteData?.theme?.themeKey || 'Custom';
  const isSiteDark = siteData?.theme?.isDarkMode ?? false;

  const devices = [
    { id: 'desktop', icon: Monitor, label: 'Desktop' },
    { id: 'tablet', icon: Tablet, label: 'Tablet' },
    { id: 'mobile', icon: Smartphone, label: 'Mobile' },
  ];

  const previewWidths = {
    desktop: 'w-full',
    tablet: 'w-3/4 mx-auto',
    mobile: 'w-[375px] mx-auto',
  };

  const previewHeights = {
    desktop: 'h-[540px]',
    tablet: 'h-[620px]',
    mobile: 'h-[720px]',
  };

  const { effectiveBranchId } = useBranch();
  const previewUrl = getPreviewUrl(slug, effectiveBranchId);

  const handleReload = useCallback(() => setReloadKey((k) => k + 1), []);

  return (
    <div className="overflow-hidden rounded-2xl border shadow-sm border-line bg-raised">
      {/* ── Header ──────────────────────────────────────────────────────── */}
      <div className="flex flex-col gap-3 border-b px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 border-line bg-surface">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent-soft text-accent-ink">
            <Eye className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-base font-bold text-fg">Live Customer Website Preview</h3>
            <p className="text-xs text-fg-3">
              Test how your live menu renders across desktop, tablet, and mobile devices
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Device Toggle */}
          <div className="inline-flex rounded-xl border p-1 border-line bg-surface-2">
            {devices.map((d) => {
              const Icon = d.icon;
              const isActive = device === d.id;
              return (
                <button
                  key={d.id}
                  onClick={() => setDevice(d.id)}
                  className={`
                    inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5
                    text-xs font-semibold transition-colors
                    ${isActive ? 'bg-raised text-accent-ink shadow-sm' : 'text-fg-2 hover:text-fg'}
                  `}
                  title={d.label}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{d.label}</span>
                </button>
              );
            })}
          </div>

          {/* Reload */}
          <button
            onClick={handleReload}
            className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors border-line bg-raised text-fg-2 hover:bg-surface-2 shadow-sm"
            title="Reload preview"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Reload</span>
          </button>

          {/* Open in New Tab */}
          <a
            href={previewUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors border-accent-line bg-accent-soft text-accent-ink hover:bg-accent-line/40 shadow-sm"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Open Live Site</span>
          </a>
        </div>
      </div>

      {/* ── Info badges ─────────────────────────────────────────────────── */}
      <div className="flex flex-wrap items-center justify-center gap-2.5 border-b px-4 py-2.5 border-line bg-surface">
        <span className="rounded-lg px-2.5 py-1 text-xs font-medium bg-accent-soft text-accent-ink border border-accent-line">
          Template: {templateName}
        </span>
        <span className="rounded-lg px-2.5 py-1 text-xs font-medium bg-surface-2 text-fg-2 border border-line">
          Theme: {themeName}
        </span>
        <span
          className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
            isSiteDark
              ? 'bg-surface-2 text-fg-2 border border-line'
              : 'bg-warn-bg text-warn border border-warn/30'
          }`}
        >
          {isSiteDark ? '🌙 Dark Mode' : '☀️ Light Mode'}
        </span>
        <span className="rounded-lg px-2.5 py-1 text-xs font-medium uppercase tracking-wider bg-surface-2 text-fg-2 border border-line">
          Viewport: {device}
        </span>
      </div>

      {/* ── Preview iframe container ─────────────────────────────────────── */}
      <div className="px-4 py-6 sm:px-6 sm:py-8 bg-surface-2">
        <div className={previewWidths[device]}>
          {/* Browser chrome bar */}
          <div className="flex items-center gap-2 rounded-t-xl border border-b-0 px-4 py-2.5 border-line bg-surface-2">
            <span className="h-3 w-3 rounded-full bg-line-strong" />
            <span className="h-3 w-3 rounded-full bg-line-strong" />
            <span className="h-3 w-3 rounded-full bg-line-strong" />
            <div className="ml-2 flex-1 rounded-lg px-3 py-1 text-xs font-mono truncate border border-line bg-raised text-fg-3 shadow-inner">
              {previewUrl}
            </div>
          </div>

          {/* Iframe */}
          <div
            className={`${previewHeights[device]} w-full overflow-hidden rounded-b-xl border shadow-lg border-line bg-raised`}
          >
            {previewUrl ? (
              <iframe
                key={reloadKey}
                ref={iframeRef}
                src={previewUrl}
                title="Restaurant website preview"
                className="h-full w-full border-none"
                style={{ transformOrigin: 'top left' }}
                sandbox="allow-scripts allow-same-origin allow-forms"
              />
            ) : (
              <p className="flex h-full items-center justify-center text-sm text-fg-3">
                Save your website details to see a preview.
              </p>
            )}
          </div>
        </div>

        <p className="mt-3 text-center text-xs text-fg-3">
          Theme changes take effect immediately in the preview. Click <strong>Reload</strong> if
          iframe caching delays updates.
        </p>
      </div>
    </div>
  );
};

export default WebsitePreview;
