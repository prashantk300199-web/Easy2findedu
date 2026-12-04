import { useState, useEffect } from 'react';
import { Upload, X, Plus, Trash2, Building2, Users, MapPin } from 'lucide-react';
import { uploadDraftFile, isBlobUrl } from '../../lib/upload';

interface Step1Props {
  data?: any;
  onNext: (data: any) => void;
  onSaveDraft: (data: any) => void;
  loading: boolean;
}

/**
 * Predefined institute types. "School", "College" and "University" were
 * removed - an institute that is one of those can still say so through the
 * "Other" option.
 */
const INSTITUTE_TYPES = ['Coaching Institute', 'Training Center', 'Academy'];

interface Owner {
  id: string;
  name: string;
  designation: string;
  phone: string;
}

interface Branch {
  id: string;
  branchName: string;
  address: string;
  city: string;
  area: string;
  contactPhone: string;
  contactEmail: string;
}

/**
 * Normalizes the institute type into an array of selected types.
 * Older drafts stored a single string (or a comma-separated list), so a
 * saved draft keeps working after the field became a multi-select.
 */
const readInstituteTypes = (raw: any): string[] => {
  if (Array.isArray(raw)) return raw.filter((t) => typeof t === 'string' && t.trim());
  if (typeof raw === 'string' && raw.trim()) {
    return raw.split(',').map((t) => t.trim()).filter(Boolean);
  }
  return [];
};

/** Splits the selected types into predefined ones and free-form custom ones. */
const splitTypes = (selected: string[]) => ({
  predefined: selected.filter((t) => INSTITUTE_TYPES.includes(t)),
  custom: selected.filter((t) => !INSTITUTE_TYPES.includes(t)),
});

const readOwners = (raw: any): Owner[] => {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((o) => o && (o.name || o.designation || o.phone))
    .map((o: any, i: number) => ({
      id: o.id || `owner-${i}-${Date.now()}`,
      name: o.name || '',
      designation: o.designation || '',
      phone: o.phone || '',
    }));
};

const readBranches = (raw: any): Branch[] => {
  if (!Array.isArray(raw)) return [];
  return raw.map((b: any, i: number) => ({
    id: b?.id || `branch-${i}-${Date.now()}`,
    branchName: b?.branchName || '',
    address: b?.address || '',
    city: b?.city || '',
    area: b?.area || '',
    contactPhone: b?.contactPhone || '',
    contactEmail: b?.contactEmail || '',
  }));
};

export default function Step1InstituteInfo({ data, onNext, onSaveDraft, loading }: Step1Props) {
  const [formData, setFormData] = useState({
    instituteName: data?.instituteName || '',
    // Multiple types. Predefined values come from INSTITUTE_TYPES; anything
    // else is a free-form "Other" entry the owner typed.
    instituteType: readInstituteTypes(data?.instituteType),
    customInstituteType: splitTypes(readInstituteTypes(data?.instituteType)).custom.join(', '),
    about: data?.about || '',
    establishedYear: data?.establishedYear || '',
    ownerName: data?.ownerName || '',
    additionalOwners: readOwners(data?.additionalOwners),
    totalBranches: data?.totalBranches || 1,
    branches: readBranches(data?.branches),
    logoFile: data?.logoFile || '',
    coverImageFile: data?.coverImageFile || '',
    logoPreview: data?.logoPreview || '',
    coverImagePreview: data?.coverImagePreview || ''
  });

  const [errors, setErrors] = useState<any>({});
  const [uploading, setUploading] = useState<'logo' | 'coverImage' | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    // Clear error for this field
    if (errors[name]) {
      setErrors((prev: any) => ({ ...prev, [name]: '' }));
    }
  };

  /* ---------------- Institute type (multi-select) ---------------- */

  const toggleType = (type: string) => {
    setFormData(prev => {
      const selected = prev.instituteType.includes(type);
      return {
        ...prev,
        instituteType: selected
          ? prev.instituteType.filter((t) => t !== type)
          : [...prev.instituteType, type]
      };
    });
    if (errors.instituteType) setErrors((prev: any) => ({ ...prev, instituteType: '' }));
  };

  const handleCustomTypeChange = (value: string) => {
    setFormData(prev => {
      const custom = value
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      const predefined = prev.instituteType.filter((t) => INSTITUTE_TYPES.includes(t));
      return {
        ...prev,
        customInstituteType: value,
        instituteType: [...predefined, ...custom]
      };
    });
    if (errors.instituteType) setErrors((prev: any) => ({ ...prev, instituteType: '' }));
  };

  const removeCustomType = (type: string) => {
    setFormData(prev => {
      const custom = splitTypes(prev.instituteType).custom.filter((t) => t !== type);
      const predefined = prev.instituteType.filter((t) => INSTITUTE_TYPES.includes(t));
      return {
        ...prev,
        customInstituteType: custom.join(', '),
        instituteType: [...predefined, ...custom]
      };
    });
  };

  /* ---------------- Additional owners ---------------- */

  const addOwner = () => {
    setFormData(prev => ({
      ...prev,
      additionalOwners: [
        ...prev.additionalOwners,
        { id: `owner-${Date.now()}`, name: '', designation: '', phone: '' }
      ]
    }));
  };

  const updateOwner = (id: string, patch: Partial<Owner>) => {
    setFormData(prev => ({
      ...prev,
      additionalOwners: prev.additionalOwners.map((o) => (o.id === id ? { ...o, ...patch } : o))
    }));
  };

  const removeOwner = (id: string) => {
    setFormData(prev => ({
      ...prev,
      additionalOwners: prev.additionalOwners.filter((o) => o.id !== id)
    }));
  };

  /* ---------------- Branches ---------------- */

  const addBranch = () => {
    setFormData(prev => ({
      ...prev,
      branches: [
        ...prev.branches,
        {
          id: `branch-${Date.now()}`,
          branchName: '',
          address: '',
          city: '',
          area: '',
          contactPhone: '',
          contactEmail: ''
        }
      ],
      // Keep the branch count in step with the branches actually added.
      totalBranches: Math.max(prev.totalBranches, prev.branches.length + 1)
    }));
  };

  const updateBranch = (id: string, patch: Partial<Branch>) => {
    setFormData(prev => ({
      ...prev,
      branches: prev.branches.map((b) => (b.id === id ? { ...b, ...patch } : b))
    }));
  };

  const removeBranch = (id: string) => {
    setFormData(prev => {
      const branches = prev.branches.filter((b) => b.id !== id);
      return {
        ...prev,
        branches,
        totalBranches: Math.max(1, branches.length)
      };
    });
  };

  /* ---------------- Files ---------------- */

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>, type: 'logo' | 'coverImage') => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file size (5MB max)
      if (file.size > 5 * 1024 * 1024) {
        setErrors((prev: any) => ({
          ...prev,
          [type]: 'File size must be less than 5MB'
        }));
        return;
      }

      // Validate file type
      if (!file.type.startsWith('image/')) {
        setErrors((prev: any) => ({
          ...prev,
          [type]: 'Only image files are allowed'
        }));
        return;
      }

      const previewUrl = URL.createObjectURL(file);

      // Set preview immediately for better UX
      if (type === 'logo') {
        setFormData(prev => ({
          ...prev,
          logoPreview: previewUrl
        }));
      } else {
        setFormData(prev => ({
          ...prev,
          coverImagePreview: previewUrl
        }));
      }

      // Clear error
      if (errors[type]) {
        setErrors((prev: any) => ({ ...prev, [type]: '' }));
      }

      // Upload to cloud storage and only then write the real URL.
      // Until that returns, the slot shows the blob preview + an
      // 'Uploading…' state and the form cannot be submitted.
      setUploading(type);
      try {
        const url = await uploadDraftFile({
          file,
          stepNumber: 1,
          fieldName: type === 'logo' ? 'logoFile' : 'coverImageFile',
        });
        if (type === 'logo') {
          setFormData(prev => ({ ...prev, logoFile: url, logoPreview: url }));
        } else {
          setFormData(prev => ({ ...prev, coverImageFile: url, coverImagePreview: url }));
        }
      } catch (err: any) {
        setErrors((prev: any) => ({
          ...prev,
          [type]: `Upload failed: ${err?.message || 'unknown error'}. Please try again.`,
        }));
      } finally {
        setUploading(null);
      }
    }
  };

  const removeFile = (type: 'logo' | 'coverImage') => {
    setFormData(prev => ({
      ...prev,
      [`${type}File`]: '',
      [`${type}Preview`]: '',
    }));
  };

  const validate = () => {
    const newErrors: any = {};

    if (!formData.instituteName.trim()) {
      newErrors.instituteName = 'Institute name is required';
    }

    if (formData.instituteType.length === 0) {
      newErrors.instituteType = 'Select at least one institute type';
    }

    if (!formData.about.trim()) {
      newErrors.about = 'Short description is required';
    } else if (formData.about.length > 200) {
      newErrors.about = 'Description must be 200 characters or less';
    }

    // Every branch needs a name - the branch-specific details are optional.
    const unnamed = formData.branches.some((b) => !b.branchName.trim());
    if (unnamed) {
      newErrors.branches = 'Every branch needs a name';
    }

    if (!formData.logoFile) {
      newErrors.logo = 'Institute logo is required. Please wait for the upload to complete.';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const isUploading = uploading !== null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isUploading) {
      setErrors((prev: any) => ({ ...prev, _form: 'A file is still uploading. Please wait.' }));
      return;
    }
    if (validate()) {
      onNext(buildPayload());
    }
  };

  const handleSave = () => {
    if (isUploading) {
      setErrors((prev: any) => ({ ...prev, _form: 'A file is still uploading. Please wait.' }));
      return;
    }
    onSaveDraft(buildPayload());
  };

  /**
   * The shape we persist. The helper fields the form uses for editing
   * (customInstituteType) are not persisted - the custom values live
   * inside `instituteType` alongside the predefined ones.
   */
  const buildPayload = () => {
    const { customInstituteType, ...rest } = formData;
    return {
      ...rest,
      instituteType: formData.instituteType,
      additionalOwners: formData.additionalOwners.filter(
        (o) => o.name.trim() || o.designation.trim() || o.phone.trim()
      ),
      branches: formData.branches.filter((b) => b.branchName.trim()),
      totalBranches: Math.max(1, formData.branches.filter((b) => b.branchName.trim()).length)
    };
  };

  const { predefined: selectedPredefined, custom: selectedCustom } = splitTypes(formData.instituteType);

  return (
    <div className="bg-night-800 border border-night-700 p-8 rounded-lg shadow-2xl">
      <h2 className="font-display text-3xl text-cream-100 mb-2">Institute Information</h2>
      <p className="text-cream-100/60 mb-8">Let's start with basic details about your institute</p>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Institute Name */}
        <div>
          <label className="block text-sm font-semibold text-cream-100 mb-2">
            Institute Name <span className="text-red-400">*</span>
          </label>
          <input
            type="text"
            name="instituteName"
            value={formData.instituteName}
            onChange={handleChange}
            placeholder="E.g., Brilliant Academy, Tech Training Center"
            className={`w-full px-4 py-3 bg-night-900 border rounded-lg text-cream-100 placeholder:text-cream-100/40 focus:ring-2 focus:ring-gold-500 focus:border-gold-500 transition-all ${
              errors.instituteName ? 'border-red-500' : 'border-night-700'
            }`}
          />
          {errors.instituteName && <p className="text-red-400 text-sm mt-1">{errors.instituteName}</p>}
        </div>

        {/* Institute Type — multi-select */}
        <div>
          <label className="block text-sm font-semibold text-cream-100 mb-2">
            Institute Type <span className="text-red-400">*</span>
          </label>
          <p className="text-xs text-cream-100/50 mb-3">
            Select every type that applies to your institute.
          </p>

          <div className="flex flex-wrap gap-2">
            {INSTITUTE_TYPES.map(type => {
              const selected = selectedPredefined.includes(type);
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => toggleType(type)}
                  className={`px-4 py-2 rounded-lg border text-sm font-medium transition-all ${
                    selected
                      ? 'border-gold-500 bg-gold-500/15 text-gold-400'
                      : 'border-night-700 bg-night-900 text-cream-100/70 hover:border-gold-500/40'
                  }`}
                >
                  {type}
                </button>
              );
            })}
          </div>

          {/* Custom "Other" types */}
          <div className="mt-4">
            <label className="block text-sm font-semibold text-cream-100 mb-2">
              Other Institute Type
            </label>
            <input
              type="text"
              name="customInstituteType"
              value={formData.customInstituteType}
              onChange={(e) => handleCustomTypeChange(e.target.value)}
              placeholder="E.g., School, College, University (separate multiple with commas)"
              className={`w-full px-4 py-3 bg-night-900 border rounded-lg text-cream-100 placeholder:text-cream-100/40 focus:ring-2 focus:ring-gold-500 focus:border-gold-500 transition-all ${
                errors.instituteType ? 'border-red-500' : 'border-night-700'
              }`}
            />
            <p className="text-xs text-cream-100/40 mt-1">
              Add any type we don't list. Separate multiple types with commas.
            </p>

            {selectedCustom.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-3">
                {selectedCustom.map(type => (
                  <span
                    key={type}
                    className="inline-flex items-center gap-2 bg-night-900 text-gold-400 px-3 py-1.5 rounded-full text-sm border border-gold-500/30"
                  >
                    {type}
                    <button
                      type="button"
                      onClick={() => removeCustomType(type)}
                      className="hover:text-red-400 transition-colors"
                      title="Remove"
                    >
                      <X size={14} />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {errors.instituteType && <p className="text-red-400 text-sm mt-2">{errors.instituteType}</p>}
        </div>

        {/* Short Description */}
        <div>
          <label className="block text-sm font-semibold text-cream-100 mb-2">
            Short Description <span className="text-red-400">*</span>
          </label>
          <textarea
            name="about"
            value={formData.about}
            onChange={handleChange}
            rows={3}
            maxLength={200}
            placeholder="Brief description of your institute (max 200 characters)"
            className={`w-full px-4 py-3 bg-night-900 border rounded-lg text-cream-100 placeholder:text-cream-100/40 focus:ring-2 focus:ring-gold-500 focus:border-gold-500 transition-all ${
              errors.about ? 'border-red-500' : 'border-night-700'
            }`}
          />
          <div className="flex justify-between items-center mt-1">
            {errors.about && <p className="text-red-400 text-sm">{errors.about}</p>}
            <p className="text-cream-100/50 text-sm ml-auto">{formData.about.length}/200</p>
          </div>
        </div>

        {/* Established Year */}
        <div>
          <label className="block text-sm font-semibold text-cream-100 mb-2">
            Established Year
          </label>
          <input
            type="number"
            name="establishedYear"
            value={formData.establishedYear}
            onChange={handleChange}
            min="1900"
            max={new Date().getFullYear()}
            placeholder={new Date().getFullYear().toString()}
            className="w-full px-4 py-3 bg-night-900 border border-night-700 rounded-lg text-cream-100 placeholder:text-cream-100/40 focus:ring-2 focus:ring-gold-500 focus:border-gold-500 transition-all"
          />
        </div>

        {/* Owner */}
        <div className="border-t border-night-700 pt-6">
          <div className="flex items-center gap-2 mb-3">
            <Users size={16} className="text-gold-400" />
            <label className="block text-sm font-semibold text-cream-100">
              Owner / Proprietor
            </label>
          </div>

          <input
            type="text"
            name="ownerName"
            value={formData.ownerName}
            onChange={handleChange}
            placeholder="Name of the owner or proprietor"
            className="w-full px-4 py-3 bg-night-900 border border-night-700 rounded-lg text-cream-100 placeholder:text-cream-100/40 focus:ring-2 focus:ring-gold-500 focus:border-gold-500 transition-all"
          />

          {/* Additional owners — optional */}
          <div className="mt-5">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-semibold text-cream-100">Co-owners / Partners</p>
              <button
                type="button"
                onClick={addOwner}
                className="inline-flex items-center gap-2 text-xs uppercase tracking-wide2 text-gold-400 border border-gold-500/40 px-3 py-1.5 rounded hover:bg-gold-500/10 transition-colors"
              >
                <Plus size={12} />
                Add Owner
              </button>
            </div>
            <p className="text-xs text-cream-100/40 mb-3">
              Optional. Add anyone else who co-owns or runs the institute.
            </p>

            {formData.additionalOwners.length === 0 ? (
              <p className="text-sm text-cream-100/40 italic">No additional owners added.</p>
            ) : (
              <div className="space-y-3">
                {formData.additionalOwners.map((owner) => (
                  <div
                    key={owner.id}
                    className="grid grid-cols-1 md:grid-cols-[2fr_1fr_1fr_auto] gap-3 items-start bg-night-900 border border-night-700 rounded-lg p-4"
                  >
                    <input
                      type="text"
                      value={owner.name}
                      onChange={(e) => updateOwner(owner.id, { name: e.target.value })}
                      placeholder="Full name"
                      className="w-full px-3 py-2 bg-night-800 border border-night-700 rounded-lg text-sm text-cream-100 placeholder:text-cream-100/40 focus:ring-2 focus:ring-gold-500 transition-all"
                    />
                    <input
                      type="text"
                      value={owner.designation}
                      onChange={(e) => updateOwner(owner.id, { designation: e.target.value })}
                      placeholder="Role (e.g. Director)"
                      className="w-full px-3 py-2 bg-night-800 border border-night-700 rounded-lg text-sm text-cream-100 placeholder:text-cream-100/40 focus:ring-2 focus:ring-gold-500 transition-all"
                    />
                    <input
                      type="text"
                      value={owner.phone}
                      onChange={(e) => updateOwner(owner.id, { phone: e.target.value })}
                      placeholder="Phone"
                      className="w-full px-3 py-2 bg-night-800 border border-night-700 rounded-lg text-sm text-cream-100 placeholder:text-cream-100/40 focus:ring-2 focus:ring-gold-500 transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => removeOwner(owner.id)}
                      className="p-2 text-red-400 hover:bg-night-700 rounded transition-colors"
                      title="Remove owner"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Branches */}
        <div className="border-t border-night-700 pt-6">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Building2 size={16} className="text-gold-400" />
              <label className="block text-sm font-semibold text-cream-100">
                Branches
              </label>
            </div>
            <button
              type="button"
              onClick={addBranch}
              className="inline-flex items-center gap-2 text-xs uppercase tracking-wide2 text-gold-400 border border-gold-500/40 px-3 py-1.5 rounded hover:bg-gold-500/10 transition-colors"
            >
              <Plus size={12} />
              Add Branch
            </button>
          </div>

          <p className="text-xs text-cream-100/50 mb-4">
            Only add the details that are specific to a branch. Your institute name,
            description, type, owner and images are shared by every branch, so you
            don't need to repeat them here.
          </p>

          {formData.branches.length === 0 ? (
            <p className="text-sm text-cream-100/40 italic">
              Single-branch institute? No branches needed.
            </p>
          ) : (
            <div className="space-y-4">
              {formData.branches.map((branch, index) => (
                <div
                  key={branch.id}
                  className="bg-night-900 border border-night-700 rounded-lg p-5"
                >
                  <div className="flex items-center justify-between mb-4">
                    <h4 className="text-sm font-semibold text-gold-400">
                      Branch {index + 1}
                    </h4>
                    <button
                      type="button"
                      onClick={() => removeBranch(branch.id)}
                      className="p-1.5 text-red-400 hover:bg-night-700 rounded transition-colors"
                      title="Remove branch"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>

                  {/* Inherited details - shown so the owner knows what NOT to re-enter */}
                  <div className="bg-night-800/60 border border-night-700/60 rounded-lg p-3 mb-4">
                    <p className="text-[10px] uppercase tracking-wide2 text-cream-100/40 mb-2">
                      Shared with all branches (already set — no need to repeat)
                    </p>
                    <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-cream-100/60">
                      <span>Name: <span className="text-cream-100">{formData.instituteName || '—'}</span></span>
                      <span>Type: <span className="text-cream-100">{formData.instituteType.join(', ') || '—'}</span></span>
                      <span>Owner: <span className="text-cream-100">{formData.ownerName || '—'}</span></span>
                      <span>Est. <span className="text-cream-100">{formData.establishedYear || '—'}</span></span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="md:col-span-2">
                      <label className="block text-xs font-semibold text-cream-100 mb-1">
                        Branch Name <span className="text-red-400">*</span>
                      </label>
                      <input
                        type="text"
                        value={branch.branchName}
                        onChange={(e) => updateBranch(branch.id, { branchName: e.target.value })}
                        placeholder="E.g., Patna Branch"
                        className="w-full px-3 py-2 bg-night-800 border border-night-700 rounded-lg text-sm text-cream-100 placeholder:text-cream-100/40 focus:ring-2 focus:ring-gold-500 transition-all"
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label className="block text-xs font-semibold text-cream-100 mb-1">
                        Branch Address
                      </label>
                      <input
                        type="text"
                        value={branch.address}
                        onChange={(e) => updateBranch(branch.id, { address: e.target.value })}
                        placeholder="Street address (leave blank to use the main address)"
                        className="w-full px-3 py-2 bg-night-800 border border-night-700 rounded-lg text-sm text-cream-100 placeholder:text-cream-100/40 focus:ring-2 focus:ring-gold-500 transition-all"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-cream-100 mb-1">
                        City
                      </label>
                      <input
                        type="text"
                        value={branch.city}
                        onChange={(e) => updateBranch(branch.id, { city: e.target.value })}
                        placeholder="Leave blank to use the main city"
                        className="w-full px-3 py-2 bg-night-800 border border-night-700 rounded-lg text-sm text-cream-100 placeholder:text-cream-100/40 focus:ring-2 focus:ring-gold-500 transition-all"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-cream-100 mb-1">
                        Area
                      </label>
                      <input
                        type="text"
                        value={branch.area}
                        onChange={(e) => updateBranch(branch.id, { area: e.target.value })}
                        placeholder="Leave blank to use the main area"
                        className="w-full px-3 py-2 bg-night-800 border border-night-700 rounded-lg text-sm text-cream-100 placeholder:text-cream-100/40 focus:ring-2 focus:ring-gold-500 transition-all"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-cream-100 mb-1">
                        Branch Phone
                      </label>
                      <input
                        type="text"
                        value={branch.contactPhone}
                        onChange={(e) => updateBranch(branch.id, { contactPhone: e.target.value })}
                        placeholder="Leave blank to use the main phone"
                        className="w-full px-3 py-2 bg-night-800 border border-night-700 rounded-lg text-sm text-cream-100 placeholder:text-cream-100/40 focus:ring-2 focus:ring-gold-500 transition-all"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-cream-100 mb-1">
                        Branch Email
                      </label>
                      <input
                        type="text"
                        value={branch.contactEmail}
                        onChange={(e) => updateBranch(branch.id, { contactEmail: e.target.value })}
                        placeholder="Leave blank to use the main email"
                        className="w-full px-3 py-2 bg-night-800 border border-night-700 rounded-lg text-sm text-cream-100 placeholder:text-cream-100/40 focus:ring-2 focus:ring-gold-500 transition-all"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {errors.branches && <p className="text-red-400 text-sm mt-2">{errors.branches}</p>}
        </div>

        {/* Institute Logo */}
        <div className="border-t border-night-700 pt-6">
          <label className="block text-sm font-semibold text-cream-100 mb-2">
            Institute Logo <span className="text-red-400">*</span>
          </label>
          <div className="mt-2">
            {formData.logoPreview ? (
              <div className="relative inline-block">
                {!isBlobUrl(formData.logoPreview) ? (
                  <img
                    src={formData.logoPreview}
                    alt="Logo preview"
                    className="w-32 h-32 object-cover rounded-lg border-2 border-gold-500/30"
                  />
                ) : (
                  <div className="w-32 h-32 rounded-lg border-2 border-dashed border-gold-500/30 bg-night-900 flex flex-col items-center justify-center text-xs text-cream-100/60">
                    <Upload size={20} className="text-gold-400 mb-1" />
                    {uploading === 'logo' ? 'Uploading…' : 'Awaiting upload…'}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => removeFile('logo')}
                  disabled={uploading === 'logo'}
                  className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1.5 hover:bg-red-600 transition-colors shadow-lg disabled:opacity-30"
                >
                  <X size={16} />
                </button>
              </div>
            ) : (
              <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-night-700 border-dashed rounded-lg cursor-pointer hover:bg-night-900/50 transition-colors">
                <div className="flex flex-col items-center justify-center pt-5 pb-6">
                  <Upload size={24} className="mb-2 text-gold-400" />
                  <p className="text-sm text-cream-100">Click to upload logo</p>
                  <p className="text-xs text-cream-100/50">PNG, JPG up to 5MB</p>
                </div>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleFileChange(e, 'logo')}
                  className="hidden"
                  disabled={uploading === 'logo'}
                />
              </label>
            )}
            {uploading === 'logo' && (
              <p className="text-xs text-gold-400 mt-1">Uploading logo to cloud storage…</p>
            )}
          </div>
          {errors.logo && <p className="text-red-400 text-sm mt-1">{errors.logo}</p>}
        </div>

        {/* Cover Image */}
        <div>
          <label className="block text-sm font-semibold text-cream-100 mb-2">
            Cover Image
          </label>
          <div className="mt-2">
            {formData.coverImagePreview ? (
              <div className="relative inline-block w-full">
                {!isBlobUrl(formData.coverImagePreview) ? (
                  <img
                    src={formData.coverImagePreview}
                    alt="Cover preview"
                    className="w-full h-48 object-cover rounded-lg border-2 border-gold-500/30"
                  />
                ) : (
                  <div className="w-full h-48 rounded-lg border-2 border-dashed border-gold-500/30 bg-night-900 flex flex-col items-center justify-center text-xs text-cream-100/60">
                    <Upload size={20} className="text-gold-400 mb-1" />
                    {uploading === 'coverImage' ? 'Uploading…' : 'Awaiting upload…'}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => removeFile('coverImage')}
                  disabled={uploading === 'coverImage'}
                  className="absolute top-2 right-2 bg-red-500 text-white rounded-full p-1.5 hover:bg-red-600 transition-colors shadow-lg disabled:opacity-30"
                >
                  <X size={16} />
                </button>
              </div>
            ) : (
              <label className="flex flex-col items-center justify-center w-full h-48 border-2 border-night-700 border-dashed rounded-lg cursor-pointer hover:bg-night-900/50 transition-colors">
                <div className="flex flex-col items-center justify-center pt-5 pb-6">
                  <Upload size={24} className="mb-2 text-gold-400" />
                  <p className="text-sm text-cream-100">Click to upload cover image</p>
                  <p className="text-xs text-cream-100/50">PNG, JPG up to 5MB</p>
                </div>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleFileChange(e, 'coverImage')}
                  className="hidden"
                  disabled={uploading === 'coverImage'}
                />
              </label>
            )}
            {uploading === 'coverImage' && (
              <p className="text-xs text-gold-400 mt-1">Uploading cover image to cloud storage…</p>
            )}
          </div>
          {errors.coverImage && <p className="text-red-400 text-sm mt-1">{errors.coverImage}</p>}
        </div>

        {/* Action Buttons */}
        <div className="flex gap-4 pt-6">
          <button
            type="button"
            onClick={handleSave}
            disabled={loading || isUploading}
            className="px-6 py-3 border border-night-700 text-cream-100 rounded-lg hover:bg-night-700 disabled:opacity-50 transition-all font-semibold"
          >
            {loading ? 'Saving...' : isUploading ? 'Uploading…' : 'Save Draft'}
          </button>
          <button
            type="submit"
            disabled={loading || isUploading}
            className="flex-1 px-6 py-3 bg-gold-500 text-night-900 rounded-lg hover:bg-gold-400 disabled:opacity-50 transition-all font-bold shadow-goldGlow"
          >
            {loading ? 'Saving...' : isUploading ? 'Uploading…' : 'Save & Continue'}
          </button>
        </div>
      </form>
    </div>
  );
}
