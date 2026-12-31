import { Layout, Palette, Image as ImageIcon, Check } from 'lucide-react';

const QRStyleSelector = ({ selectedStyle, onStyleChange, qrColor, onColorChange }) => {
  const styles = [
    {
      id: 'minimal',
      name: 'Minimal',
      desc: 'Clean and simple QR code',
      icon: '⬜',
    },
    {
      id: 'branded',
      name: 'Branded',
      desc: 'With restaurant logo',
      icon: '🏷️',
    },
    {
      id: 'decorative',
      name: 'Decorative',
      desc: 'With borders and patterns',
      icon: '🎨',
    },
  ];

  return (
    <div
      className="
        overflow-hidden rounded-2xl border border-line bg-raised
      "
    >
      {/* ============================= */}
      {/* HEADER                        */}
      {/* ============================= */}
      <div className="border-b border-line px-4 py-4 sm:px-6 sm:py-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-soft">
            <Layout className="h-5 w-5 text-accent-ink" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-fg sm:text-base">QR Style</h3>
            <p className="text-xs text-fg-3 sm:text-sm">Choose your QR code style</p>
          </div>
        </div>
      </div>

      {/* ============================= */}
      {/* BODY                          */}
      {/* ============================= */}
      <div className="px-4 py-4 sm:px-6 sm:py-5">
        {/* Style Cards */}
        <div className="space-y-3">
          {styles.map((style) => {
            const isSelected = selectedStyle === style.id;
            return (
              <button
                key={style.id}
                onClick={() => onStyleChange(style.id)}
                className={`
                  w-full rounded-xl border-2 p-3 text-left transition-colors
                  sm:p-4
                  ${
                    isSelected
                      ? 'border-accent-line bg-accent-soft'
                      : 'border-line hover:border-line-strong hover:bg-surface-2'
                  }
                `}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-lg">{style.icon}</span>
                    <div>
                      <h4
                        className={`text-sm font-medium ${
                          isSelected ? 'text-accent-ink' : 'text-fg'
                        }`}
                      >
                        {style.name}
                      </h4>
                      <p className="text-xs text-fg-3">{style.desc}</p>
                    </div>
                  </div>

                  {isSelected && (
                    <span
                      className="
                        inline-flex h-5 w-5 items-center justify-center
                        rounded-full bg-accent-soft
                      "
                    >
                      <Check className="h-3 w-3 text-accent-ink" />
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Color Picker */}
        <div className="mt-5 border-t border-line pt-5 sm:mt-6 sm:pt-6">
          <div className="mb-3 flex items-center gap-2.5">
            <Palette className="h-4 w-4 text-accent" />
            <span className="text-sm font-medium text-fg">QR Color</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="relative">
              <input
                type="color"
                value={qrColor}
                onChange={(e) => onColorChange(e.target.value)}
                className="
                  h-10 w-10 cursor-pointer rounded-lg border border-line
                  bg-transparent sm:h-12 sm:w-12
                "
              />
            </div>
            <input
              type="text"
              value={qrColor}
              onChange={(e) => onColorChange(e.target.value)}
              className="
                w-28 rounded-lg border border-line bg-raised
                px-3 py-2 text-sm uppercase text-fg
                placeholder:text-fg-3 outline-none
                focus:border-accent focus:ring-2 focus:ring-accent/20
                transition-colors
              "
            />
            {/* Quick Colors */}
            <div className="hidden items-center gap-1.5 sm:flex">
              {/* theme-allow: qr-color */}
              {['#000000', '#1e40af', '#064e3b', '#7c2d12', '#4c1d95'].map((color) => (
                <button
                  key={color}
                  onClick={() => onColorChange(color)}
                  className={`
                      h-7 w-7 rounded-lg border-2 transition-colors
                      ${
                        qrColor === color ? 'border-accent' : 'border-line hover:border-line-strong'
                      }
                    `}
                  style={{ backgroundColor: color }}
                  title={color}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Logo Upload */}
        <div className="mt-5 border-t border-line pt-5 sm:mt-6 sm:pt-6">
          <div className="mb-3 flex items-center gap-2.5">
            <ImageIcon className="h-4 w-4 text-accent" />
            <span className="text-sm font-medium text-fg">Center Logo</span>
            <span className="rounded bg-surface-2 px-1.5 py-0.5 text-xs text-fg-3">Optional</span>
          </div>
          <div
            className="
              cursor-pointer rounded-xl border-2 border-dashed border-line
              p-5 text-center transition-colors
              hover:border-accent-line hover:bg-accent-soft
              sm:p-6
            "
          >
            <ImageIcon className="mx-auto mb-2 h-8 w-8 text-fg-3" />
            <p className="text-sm text-fg-2">Click to upload logo</p>
            <p className="mt-1 text-xs text-fg-3">PNG, SVG up to 2MB</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default QRStyleSelector;
