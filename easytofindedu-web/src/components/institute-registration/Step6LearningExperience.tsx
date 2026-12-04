import React, { useState } from 'react';
import { CheckCircle2, Circle, Plus, X } from 'lucide-react';

/**
 * A feature the owner added themselves. It lives in the same group as the
 * predefined features and has its own boolean flag, stored flat under its
 * `key` so the rest of the code can treat custom and predefined features
 * identically.
 */
interface CustomFeature {
  group: string;
  key: string;
  label: string;
}

interface LearningExperienceData {
  liveClasses?: boolean;
  recordedClasses?: boolean;
  practicalTraining?: boolean;
  liveProjects?: boolean;
  assignments?: boolean;
  tests?: boolean;
  mockTests?: boolean;
  doubtSessions?: boolean;
  personalMentorship?: boolean;
  oneToOneClasses?: boolean;
  studyMaterial?: boolean;
  workshops?: boolean;
  events?: boolean;
  competitions?: boolean;
  performanceOpportunities?: boolean;
  communityAccess?: boolean;
  learningPlatform?: boolean;
  mobileApp?: boolean;
  webPortal?: boolean;
  onlineTests?: boolean;
  whatsappSupport?: boolean;
  technicalSupport?: boolean;
  /** Custom features the owner added, per group. */
  customFeatures?: CustomFeature[];
  /** Flags for the custom features, keyed by CustomFeature.key. */
  [key: string]: boolean | CustomFeature[] | undefined;
}

interface Step6LearningExperienceProps {
  data?: LearningExperienceData;
  onChange: (data: LearningExperienceData) => void;
  onNext: (data: LearningExperienceData) => void;
  onBack: () => void;
  onSaveDraft: (data: LearningExperienceData) => void;
  loading?: boolean;
}

const FEATURE_GROUPS = [
  {
    title: 'Class Format',
    features: [
      { key: 'liveClasses', label: 'Live Classes' },
      { key: 'recordedClasses', label: 'Recorded Classes' },
      { key: 'oneToOneClasses', label: '1-to-1 Classes' },
      { key: 'practicalTraining', label: 'Practical Training' }
    ]
  },
  {
    title: 'Learning Materials',
    features: [
      { key: 'studyMaterial', label: 'Study Material' },
      { key: 'assignments', label: 'Assignments' },
      { key: 'liveProjects', label: 'Live Projects' }
    ]
  },
  {
    title: 'Assessment',
    features: [
      { key: 'tests', label: 'Tests' },
      { key: 'mockTests', label: 'Mock Tests' },
      { key: 'onlineTests', label: 'Online Tests' }
    ]
  },
  {
    title: 'Support & Mentorship',
    features: [
      { key: 'doubtSessions', label: 'Doubt Sessions' },
      { key: 'personalMentorship', label: 'Personal Mentorship' },
      { key: 'whatsappSupport', label: 'WhatsApp Support' },
      { key: 'technicalSupport', label: 'Technical Support' }
    ]
  },
  {
    title: 'Activities & Events',
    features: [
      { key: 'workshops', label: 'Workshops' },
      { key: 'events', label: 'Events' },
      { key: 'competitions', label: 'Competitions' },
      { key: 'performanceOpportunities', label: 'Performance Opportunities' }
    ]
  },
  {
    title: 'Platform & Access',
    features: [
      { key: 'learningPlatform', label: 'Learning Platform' },
      { key: 'mobileApp', label: 'Mobile App' },
      { key: 'webPortal', label: 'Web Portal' },
      { key: 'communityAccess', label: 'Community Access' }
    ]
  }
];

/** Turns a label into a stable flag key: "Peer Mentoring" -> "peer_mentoring". */
const toFeatureKey = (label: string): string =>
  label
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');

const Step6LearningExperience: React.FC<Step6LearningExperienceProps> = ({ data, onChange, onNext, onBack, onSaveDraft, loading }) => {
  const [features, setFeatures] = useState<LearningExperienceData>(data || {
    liveClasses: false,
    recordedClasses: false,
    practicalTraining: false,
    liveProjects: false,
    assignments: false,
    tests: false,
    mockTests: false,
    doubtSessions: false,
    personalMentorship: false,
    oneToOneClasses: false,
    studyMaterial: false,
    workshops: false,
    events: false,
    competitions: false,
    performanceOpportunities: false,
    communityAccess: false,
    learningPlatform: false,
    mobileApp: false,
    webPortal: false,
    onlineTests: false,
    whatsappSupport: false,
    technicalSupport: false,
    customFeatures: []
  });

  // The text the owner is currently typing, per group.
  const [customDraft, setCustomDraft] = useState<Record<string, string>>({});
  const [customError, setCustomError] = useState<Record<string, string>>({});

  const customFeatures: CustomFeature[] = Array.isArray(features.customFeatures)
    ? features.customFeatures
    : [];

  const handleToggle = (key: string) => {
    setFeatures(prev => ({
      ...prev,
      [key]: !prev[key as keyof LearningExperienceData]
    }));
  };

  /**
   * Whether a feature is switched on. Custom features store their flag
   * under the same flat key as the predefined ones, so both are read the
   * same way.
   */
  const isOn = (key: string): boolean => features[key] === true;

  /** Adds a custom feature to a group. */
  const handleAddCustom = (group: string) => {
    const label = (customDraft[group] || '').trim();
    if (!label) {
      setCustomError(prev => ({ ...prev, [group]: 'Enter a name for the custom option' }));
      return;
    }

    let key = toFeatureKey(label);
    if (!key) {
      setCustomError(prev => ({ ...prev, [group]: 'Enter a name for the custom option' }));
      return;
    }

    // Don't let a custom option collide with a predefined feature.
    const taken = new Set(
      FEATURE_GROUPS.flatMap((g) => g.features.map((f) => f.key))
    );
    const existing = new Set(customFeatures.map((f) => f.key));
    let suffix = 2;
    while (taken.has(key) || existing.has(key)) {
      key = `${toFeatureKey(label)}_${suffix}`;
      suffix += 1;
    }

    const alreadyInGroup = customFeatures.some(
      (f) => f.group === group && f.label.toLowerCase() === label.toLowerCase()
    );
    if (alreadyInGroup) {
      setCustomError(prev => ({ ...prev, [group]: 'That option is already in this group' }));
      return;
    }

    setFeatures(prev => ({
      ...prev,
      [key]: false,
      customFeatures: [...customFeatures, { group, key, label }]
    }));
    setCustomDraft(prev => ({ ...prev, [group]: '' }));
    setCustomError(prev => ({ ...prev, [group]: '' }));
  };

  /** Removes a custom feature and its flag. */
  const handleRemoveCustom = (custom: CustomFeature) => {
    setFeatures(prev => {
      const next = { ...prev };
      delete next[custom.key];
      return {
        ...next,
        customFeatures: customFeatures.filter((f) => f.key !== custom.key)
      };
    });
  };

  const handleNext = () => {
    onChange(features);
    onNext(features);
  };

  const handleSaveDraft = () => {
    onSaveDraft(features);
  };

  /** Counts only the feature flags - `customFeatures` is a list, not a flag. */
  const getSelectedCount = () =>
    Object.entries(features).filter(
      ([, value]) => typeof value === 'boolean' && value === true
    ).length;

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold text-cream-100 mb-2">Learning Experience</h2>
        <p className="text-cream-100/60">
          Select the learning features and experiences you offer. This helps students understand what they'll get.
        </p>
        <p className="text-sm text-gold-500 mt-2">
          {getSelectedCount()} feature{getSelectedCount() !== 1 ? 's' : ''} selected
        </p>
      </div>

      <div className="space-y-6">
        {FEATURE_GROUPS.map((group, groupIndex) => {
          const groupCustom = customFeatures.filter((f) => f.group === group.title);
          return (
            <div key={groupIndex} className="bg-night-900 border border-cream-100/10 rounded-lg p-6">
              <h3 className="text-lg font-semibold text-cream-100 mb-4">{group.title}</h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {group.features.map((feature) => (
                  <label
                    key={feature.key}
                    className={`flex items-center space-x-3 p-4 border-2 rounded-lg cursor-pointer transition-all ${
                      isOn(feature.key)
                        ? 'border-gold-500 bg-gold-500/10'
                        : 'border-cream-100/10 hover:border-cream-100/20'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isOn(feature.key)}
                      onChange={() => handleToggle(feature.key)}
                      className="hidden"
                    />
                    {isOn(feature.key) ? (
                      <CheckCircle2 className="w-6 h-6 text-gold-500 flex-shrink-0" />
                    ) : (
                      <Circle className="w-6 h-6 text-cream-100/40 flex-shrink-0" />
                    )}
                    <span className={`text-sm font-medium ${
                      isOn(feature.key) ? 'text-cream-100' : 'text-cream-100/60'
                    }`}>
                      {feature.label}
                    </span>
                  </label>
                ))}

                {/* Custom options for this group */}
                {groupCustom.map((custom) => (
                  <div
                    key={custom.key}
                    className={`flex items-center space-x-3 p-4 border-2 rounded-lg transition-all ${
                      features[custom.key]
                        ? 'border-gold-500 bg-gold-500/10'
                        : 'border-cream-100/10 hover:border-cream-100/20'
                    }`}
                  >
                    <label
                      className="flex items-center space-x-3 flex-1 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={features[custom.key] === true}
                        onChange={() => handleToggle(custom.key)}
                        className="hidden"
                      />
                      {features[custom.key] === true ? (
                        <CheckCircle2 className="w-6 h-6 text-gold-500 flex-shrink-0" />
                      ) : (
                        <Circle className="w-6 h-6 text-cream-100/40 flex-shrink-0" />
                      )}
                      <span className={`text-sm font-medium ${
                        features[custom.key] === true ? 'text-cream-100' : 'text-cream-100/60'
                      }`}>
                        {custom.label}
                      </span>
                    </label>
                    <span className="text-[10px] uppercase tracking-wide2 text-cream-100/30 flex-shrink-0">
                      Custom
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveCustom(custom)}
                      className="p-1 text-red-400 hover:text-red-300 transition-colors flex-shrink-0"
                      title="Remove custom option"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ))}
              </div>

              {/* Add a custom option to this group */}
              <div className="mt-4 pt-4 border-t border-cream-100/10">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={customDraft[group.title] || ''}
                    onChange={(e) => setCustomDraft(prev => ({ ...prev, [group.title]: e.target.value }))}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddCustom(group.title);
                      }
                    }}
                    placeholder={`Add a custom option for ${group.title}...`}
                    className="flex-1 px-3 py-2 bg-night-800 border border-cream-100/10 rounded-lg text-sm text-cream-100 placeholder:text-cream-100/30 focus:ring-2 focus:ring-gold-500 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddCustom(group.title)}
                    className="inline-flex items-center gap-2 px-4 py-2 border border-gold-500/40 rounded-lg text-sm text-gold-400 hover:bg-gold-500/10 transition-colors flex-shrink-0"
                  >
                    <Plus size={14} />
                    Add
                  </button>
                </div>
                {customError[group.title] && (
                  <p className="text-red-400 text-sm mt-1">{customError[group.title]}</p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="bg-night-900/50 border border-gold-500/20 rounded-lg p-4">
        <p className="text-sm text-cream-100/80">
          <strong>Tip:</strong> Select all features that apply to your institute. These help students make informed decisions and improve your visibility in search results.
        </p>
      </div>

      <div className="flex items-center justify-between pt-6 border-t border-cream-100/10">
        <button
          type="button"
          onClick={onBack}
          disabled={loading}
          className="px-6 py-3 border border-cream-100/20 rounded-lg text-cream-100 font-medium hover:bg-cream-100/5 transition-colors disabled:opacity-50"
        >
          Previous
        </button>
        <div className="flex items-center space-x-3">
          <button
            type="button"
            onClick={handleSaveDraft}
            disabled={loading}
            className="px-6 py-3 border border-gold-500/50 rounded-lg text-gold-500 font-medium hover:bg-gold-500/10 transition-colors disabled:opacity-50"
          >
            Save Draft
          </button>
          <button
            type="button"
            onClick={handleNext}
            disabled={loading}
            className="px-8 py-3 bg-gold-600 text-night-900 rounded-lg font-medium hover:bg-gold-500 transition-colors disabled:opacity-50"
          >
            {loading ? 'Saving...' : 'Save & Continue'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default Step6LearningExperience;
