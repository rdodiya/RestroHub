import { useState, useEffect } from 'react';
import { Layout, Check, Smartphone, Monitor, Lock } from 'lucide-react';
import api from '@services/common/api';
import toast from 'react-hot-toast';

const TemplateSelector = ({ selectedTemplate, onTemplateChange }) => {
  const [isFreePlan, setIsFreePlan] = useState(false);

  useEffect(() => {
    const fetchSubscription = async () => {
      try {
        const resIdRes = await api.get('/secure/api/v1/users/fetchRestaurantId');
        if (resIdRes.data && resIdRes.data.restaurantId) {
          const subRes = await api.get(
            `/secure/api/v1/restaurant/${resIdRes.data.restaurantId}/subscription`
          );
          if (subRes.data && subRes.data.plan && subRes.data.plan.name) {
            setIsFreePlan(subRes.data.plan.name.toLowerCase().includes('free'));
          }
        }
      } catch (err) {
        // 404 = restaurant has no active plan: the server then allows default templates only.
        if (err.response?.status === 404) setIsFreePlan(true);
        else console.warn('Failed to fetch subscription for template restrictions', err);
      }
    };
    fetchSubscription();
  }, []);

  const templates = [
    {
      id: 'modern',
      name: 'Modern Clean',
      desc: 'Minimalist design with focus on food images',
      icon: '✨',
      features: ['Grid layout', 'Large images', 'Smooth animations'],
    },
    {
      id: 'classic',
      name: 'Classic Restaurant',
      desc: 'Traditional elegant restaurant look',
      icon: '🏛️',
      features: ['List layout', 'Elegant fonts', 'Warm feel'],
    },
    {
      id: 'vibrant',
      name: 'Vibrant & Fun',
      desc: 'Colorful and energetic for cafes',
      icon: '🎉',
      features: ['Card layout', 'Bold colors', 'Playful style'],
    },
  ];

  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-raised">
      {/* ============================= */}
      {/* HEADER                        */}
      {/* ============================= */}
      <div className="border-b border-line px-4 py-4 sm:px-6 sm:py-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-soft">
            <Layout className="h-5 w-5 text-accent-ink" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-fg sm:text-base">Templates</h3>
            <p className="text-xs text-fg-3 sm:text-sm">Choose your menu layout</p>
          </div>
        </div>
      </div>

      {/* ============================= */}
      {/* BODY                          */}
      {/* ============================= */}
      <div className="px-4 py-4 sm:px-6 sm:py-5">
        <div className="space-y-3">
          {templates.map((template) => {
            const isSelected = selectedTemplate === template.id;
            const isLocked = isFreePlan && template.id !== 'modern' && template.id !== 'classic';

            return (
              <div key={template.id} className="relative">
                <button
                  onClick={(e) => {
                    if (isLocked) {
                      e.preventDefault();
                      toast.error('Upgrade to Pro to unlock this template');
                    } else {
                      onTemplateChange(template.id);
                    }
                  }}
                  className={`
                    w-full rounded-xl border-2 p-3 text-left transition-colors
                    sm:p-4 relative
                    ${
                      isSelected
                        ? 'border-accent-line bg-accent-soft'
                        : isLocked
                          ? 'border-line bg-surface opacity-60 cursor-not-allowed'
                          : 'border-line hover:border-line-strong hover:bg-surface-2'
                    }
                  `}
                >
                  {/* Top Row */}
                  <div className="mb-3 flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="text-lg">{template.icon}</span>
                      <div>
                        <h4
                          className={`text-sm font-medium ${
                            isSelected ? 'text-accent-ink' : 'text-fg'
                          }`}
                        >
                          <span className="flex items-center gap-2">
                            {template.name}
                            {isLocked && (
                              <span className="inline-flex items-center gap-1 rounded bg-warn-bg px-1.5 py-0.5 text-[10px] font-bold text-warn uppercase">
                                <Lock className="h-3 w-3" /> Pro
                              </span>
                            )}
                          </span>
                        </h4>
                        <p className="text-xs text-fg-3">{template.desc}</p>
                      </div>
                    </div>

                    {isSelected && !isLocked && (
                      <span
                        className="
                        inline-flex h-5 w-5 shrink-0 items-center justify-center
                        rounded-full bg-accent-soft
                      "
                      >
                        <Check className="h-3 w-3 text-accent-ink" />
                      </span>
                    )}
                  </div>

                  {/* Preview Placeholder */}
                  <div
                    className={`
                    flex h-20 items-center justify-center rounded-lg
                    sm:h-24
                    ${isSelected ? 'bg-accent-soft' : 'bg-surface-2'}
                  `}
                  >
                    <div className="flex items-center gap-3">
                      <Monitor
                        className={`h-5 w-5 ${isSelected ? 'text-accent' : 'text-fg-3/70'}`}
                      />
                      <Smartphone
                        className={`h-4 w-4 ${isSelected ? 'text-accent' : 'text-fg-3/70'}`}
                      />
                      <span className={`text-xs ${isSelected ? 'text-accent' : 'text-fg-3'}`}>
                        Template Preview
                      </span>
                    </div>
                  </div>

                  {/* Features */}
                  <div className="mt-2.5 flex flex-wrap gap-1.5 sm:mt-3">
                    {template.features.map((feature) => (
                      <span
                        key={feature}
                        className={`
                        rounded px-1.5 py-0.5 text-xs font-medium
                        ${isSelected ? 'bg-accent-soft text-accent-ink' : 'bg-surface-2 text-fg-3'}
                      `}
                      >
                        {feature}
                      </span>
                    ))}
                  </div>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default TemplateSelector;
