import { useState } from 'react';
import { Image, Video, Globe, Upload, X } from 'lucide-react';
import { uploadDraftFile, isBlobUrl } from '../../lib/upload';

interface Step10Props {
  data?: any;
  onNext: (data: any) => void;
  onBack: () => void;
  onSaveDraft: (data: any) => void;
  loading: boolean;
}

export default function Step10Gallery({ data, onNext, onBack, onSaveDraft, loading }: Step10Props) {
  const [formData, setFormData] = useState({
    achievementPhotos: (data?.achievementPhotos || []) as string[],
    galleryFiles: data?.galleryFiles || [],
    galleryPreviews: data?.galleryPreviews || [],
    videoUrl: data?.videoUrl || '',
    website: data?.website || '',
    instagram: data?.instagram || '',
    facebook: data?.facebook || '',
    linkedin: data?.linkedin || '',
    youtube: data?.youtube || ''
  });

  const [errors, setErrors] = useState<any>({});
  const [uploading, setUploading] = useState(false);

  async function uploadAchievements(event: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files || []);
    event.target.value = '';
    if (!files.length) return;
    if (files.length + formData.achievementPhotos.length > 12 ||
      files.some(file => !/^image\/(jpeg|png|webp|gif)$/.test(file.type) || file.size > 5 * 1024 * 1024)) {
      setErrors((prev: any) => ({ ...prev, achievements: 'Choose up to 12 JPG, PNG, WebP or GIF images under 5 MB each.' }));
      return;
    }
    setUploading(true);
    setErrors((prev: any) => ({ ...prev, achievements: '' }));
    try {
      for (const file of files) {
        const url = await uploadDraftFile({ file, stepNumber: 13, fieldName: 'achievementPhotos' });
        setFormData(prev => ({ ...prev, achievementPhotos: [...prev.achievementPhotos, url] }));
      }
    } catch (error) {
      setErrors((prev: any) => ({ ...prev, achievements: error instanceof Error ? error.message : 'Upload failed.' }));
    } finally {
      setUploading(false);
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));

    if (errors[name]) {
      setErrors((prev: any) => ({ ...prev, [name]: '' }));
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);

    // Validate files
    const validFiles: File[] = [];
    const newPreviews: string[] = [];

    for (const file of files) {
      if (file.size > 5 * 1024 * 1024) {
        setErrors((prev: any) => ({ ...prev, gallery: 'Each image must be less than 5MB' }));
        continue;
      }

      if (!file.type.startsWith('image/')) {
        setErrors((prev: any) => ({ ...prev, gallery: 'Only image files are allowed' }));
        continue;
      }

      validFiles.push(file);
      newPreviews.push(URL.createObjectURL(file));
    }

    // Add previews immediately for UX
    setFormData(prev => ({
      ...prev,
      galleryPreviews: [...prev.galleryPreviews, ...newPreviews]
    }));

    if (validFiles.length > 0 && errors.gallery) {
      setErrors((prev: any) => ({ ...prev, gallery: '' }));
    }

    // Upload files immediately
    for (const file of validFiles) {
      await uploadGalleryImage(file);
    }
  };

  const uploadGalleryImage = async (file: File) => {
    try {
      setUploading(true);
      const uploadedUrl = await uploadDraftFile({
        file,
        stepNumber: 13,
        fieldName: 'galleryFiles',
      });
      // Add uploaded URL to galleryFiles (replaces the matching blob preview)
      setFormData((prev: any) => {
        const blobIdx = prev.galleryPreviews.findIndex((p: string) => p.startsWith('blob:'));
        const nextPreviews = [...prev.galleryPreviews];
        if (blobIdx >= 0) nextPreviews[blobIdx] = uploadedUrl;
        else nextPreviews.push(uploadedUrl);
        return {
          ...prev,
          galleryFiles: [...prev.galleryFiles, uploadedUrl],
          galleryPreviews: nextPreviews,
        };
      });
    } catch (error: any) {
      console.error('Gallery image upload failed:', error);
      setErrors((prev: any) => ({
        ...prev,
        gallery: `Upload failed: ${error?.message || 'unknown error'}. Please try again.`
      }));
      // Drop the failed blob preview so the user can retry
      setFormData((prev: any) => ({
        ...prev,
        galleryPreviews: prev.galleryPreviews.filter((p: string) => !p.startsWith('blob:') || p !== URL.createObjectURL(file))
      }));
    } finally {
      setUploading(false);
    }
  };

  const removeImage = (index: number) => {
    setFormData(prev => ({
      ...prev,
      galleryFiles: prev.galleryFiles.filter((_: string, i: number) => i !== index),
      galleryPreviews: prev.galleryPreviews.filter((_: string, i: number) => i !== index)
    }));
  };

  const validateURL = (url: string) => {
    if (!url) return true; // Optional field
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  };

  const validate = () => {
    const newErrors: any = {};

    if (formData.videoUrl && !validateURL(formData.videoUrl)) {
      newErrors.videoUrl = 'Enter a valid YouTube, Vimeo, or video URL';
    }

    if (formData.website && !validateURL(formData.website)) {
      newErrors.website = 'Enter a valid website URL';
    }

    if (formData.instagram && !validateURL(formData.instagram)) {
      newErrors.instagram = 'Enter a valid Instagram profile URL';
    }

    if (formData.facebook && !validateURL(formData.facebook)) {
      newErrors.facebook = 'Enter a valid Facebook page URL';
    }

    if (formData.linkedin && !validateURL(formData.linkedin)) {
      newErrors.linkedin = 'Enter a valid LinkedIn profile URL';
    }

    if (formData.youtube && !validateURL(formData.youtube)) {
      newErrors.youtube = 'Enter a valid YouTube channel URL';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (uploading) {
      setErrors((prev: any) => ({ ...prev, _form: 'A file is still uploading. Please wait.' }));
      return;
    }
    if (validate()) {
      onNext(formData);
    }
  };

  const handleSave = () => {
    if (uploading) {
      setErrors((prev: any) => ({ ...prev, _form: 'A file is still uploading. Please wait.' }));
      return;
    }
    onSaveDraft(formData);
  };

  return (
    <div className="bg-night-800 border border-night-700 p-8 rounded-lg shadow-2xl">
      <h2 className="font-display text-3xl text-cream-100 mb-2">Gallery & Online Presence</h2>
      <p className="text-cream-100/60 mb-8">Showcase your institute and connect on social media</p>

      <form onSubmit={handleSubmit} className="space-y-8">
        <section className="space-y-3">
          <h3 className="font-display text-xl text-cream-100">Achievement photos</h3>
          <p className="text-sm text-cream-100/60">Add awards, competition results, or other institute achievements.</p>
          <input type="file" multiple accept="image/jpeg,image/png,image/webp,image/gif"
            aria-label="Upload achievement photos" onChange={uploadAchievements} disabled={uploading || loading} />
          {errors.achievements && <p role="alert" className="text-red-400 text-sm">{errors.achievements}</p>}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {formData.achievementPhotos.map((url, index) => (
              <div key={`${url}-${index}`}>
                <img src={url} alt={`Achievement ${index + 1}`} className="h-24 w-full rounded object-cover" />
                <button type="button" className="min-h-11 text-sm underline" disabled={uploading}
                  onClick={() => setFormData(prev => ({ ...prev, achievementPhotos: prev.achievementPhotos.filter((_, i) => i !== index) }))}>
                  Remove photo {index + 1}
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Institute Gallery */}
        <div>
          <h3 className="text-xl font-semibold text-cream-100 mb-4 flex items-center gap-2">
            <Image size={20} className="text-gold-400" />
            Institute Gallery Photos
          </h3>
          <p className="text-sm text-cream-100/50 mb-4">Upload multiple photos of your institute, classrooms, facilities, events, etc.</p>

          <div>
            <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-night-700 border-dashed rounded-lg cursor-pointer hover:bg-night-900/50 transition-colors">
              <div className="flex flex-col items-center justify-center pt-5 pb-6">
                <Upload className="w-8 h-8 mb-2 text-gold-400" />
                <p className="text-sm text-cream-100">Click to upload multiple images</p>
                <p className="text-xs text-cream-100/50">PNG, JPG up to 5MB each</p>
              </div>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
            {errors.gallery && <p className="text-red-400 text-sm mt-1">{errors.gallery}</p>}
          </div>

          {formData.galleryPreviews.length > 0 && (
            <div className="mt-4">
              <p className="text-sm font-medium text-cream-100 mb-2">
                Uploaded Images ({formData.galleryPreviews.length})
              </p>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {formData.galleryPreviews.map((preview: string, index: number) => (
                  <div key={index} className="relative group">
                    {!isBlobUrl(preview) ? (
                      <img
                        src={preview}
                        alt={`Gallery ${index + 1}`}
                        className="w-full h-32 object-cover rounded-lg border border-night-700"
                      />
                    ) : (
                      <div className="w-full h-32 rounded-lg border-2 border-dashed border-gold-500/30 bg-night-900 flex flex-col items-center justify-center text-xs text-cream-100/60">
                        <Upload size={18} className="text-gold-400 mb-1" />
                        {uploading ? 'Uploading…' : 'Awaiting…'}
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => removeImage(index)}
                      disabled={uploading}
                      className="absolute top-2 right-2 bg-red-500 text-white rounded-full p-1.5 opacity-0 group-hover:opacity-100 transition-opacity shadow-lg disabled:opacity-30"
                    >
                      <X size={16} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Video URL */}
        <div className="border-t border-night-700 pt-8">
          <h3 className="text-xl font-semibold text-cream-100 mb-4 flex items-center gap-2">
            <Video size={20} className="text-gold-400" />
            Institute / Campus Video
          </h3>

          <div>
            <label className="block text-sm font-semibold text-cream-100 mb-2">
              Video URL (YouTube / Vimeo)
            </label>
            <input
              type="url"
              name="videoUrl"
              value={formData.videoUrl}
              onChange={handleChange}
              placeholder="https://youtube.com/watch?v=..."
              className={`w-full px-4 py-3 bg-night-900 border rounded-lg text-cream-100 placeholder:text-cream-100/40 focus:ring-2 focus:ring-gold-500 transition-all ${
                errors.videoUrl ? 'border-red-500' : 'border-night-700'
              }`}
            />
            {errors.videoUrl && <p className="text-red-400 text-sm mt-1">{errors.videoUrl}</p>}
            <p className="text-xs text-cream-100/50 mt-1">
              Share a video tour, testimonial, or promotional video of your institute
            </p>
          </div>
        </div>

        {/* Online Presence */}
        <div className="border-t border-night-700 pt-8">
          <h3 className="text-xl font-semibold text-cream-100 mb-4 flex items-center gap-2">
            <Globe size={20} className="text-gold-400" />
            Online Presence
          </h3>
          <p className="text-sm text-cream-100/50 mb-4">Connect your social media profiles and website</p>

          <div className="space-y-4">
            {/* Website */}
            <div>
              <label className="block text-sm font-semibold text-cream-100 mb-2 flex items-center gap-2">
                <Globe size={16} />
                Official Website
              </label>
              <input
                type="url"
                name="website"
                value={formData.website}
                onChange={handleChange}
                placeholder="https://your-institute.com"
                className={`w-full px-4 py-3 bg-night-900 border rounded-lg text-cream-100 placeholder:text-cream-100/40 focus:ring-2 focus:ring-gold-500 transition-all ${
                  errors.website ? 'border-red-500' : 'border-night-700'
                }`}
              />
              {errors.website && <p className="text-red-400 text-sm mt-1">{errors.website}</p>}
            </div>

            {/* Instagram */}
            <div>
              <label className="block text-sm font-semibold text-cream-100 mb-2 flex items-center gap-2">
                <Globe size={16} />
                Instagram Profile
              </label>
              <input
                type="url"
                name="instagram"
                value={formData.instagram}
                onChange={handleChange}
                placeholder="https://instagram.com/your-institute"
                className={`w-full px-4 py-3 bg-night-900 border rounded-lg text-cream-100 placeholder:text-cream-100/40 focus:ring-2 focus:ring-gold-500 transition-all ${
                  errors.instagram ? 'border-red-500' : 'border-night-700'
                }`}
              />
              {errors.instagram && <p className="text-red-400 text-sm mt-1">{errors.instagram}</p>}
            </div>

            {/* Facebook */}
            <div>
              <label className="block text-sm font-semibold text-cream-100 mb-2 flex items-center gap-2">
                <Globe size={16} />
                Facebook Page
              </label>
              <input
                type="url"
                name="facebook"
                value={formData.facebook}
                onChange={handleChange}
                placeholder="https://facebook.com/your-institute"
                className={`w-full px-4 py-3 bg-night-900 border rounded-lg text-cream-100 placeholder:text-cream-100/40 focus:ring-2 focus:ring-gold-500 transition-all ${
                  errors.facebook ? 'border-red-500' : 'border-night-700'
                }`}
              />
              {errors.facebook && <p className="text-red-400 text-sm mt-1">{errors.facebook}</p>}
            </div>

            {/* LinkedIn */}
            <div>
              <label className="block text-sm font-semibold text-cream-100 mb-2 flex items-center gap-2">
                <Globe size={16} />
                LinkedIn Profile
              </label>
              <input
                type="url"
                name="linkedin"
                value={formData.linkedin}
                onChange={handleChange}
                placeholder="https://linkedin.com/company/your-institute"
                className={`w-full px-4 py-3 bg-night-900 border rounded-lg text-cream-100 placeholder:text-cream-100/40 focus:ring-2 focus:ring-gold-500 transition-all ${
                  errors.linkedin ? 'border-red-500' : 'border-night-700'
                }`}
              />
              {errors.linkedin && <p className="text-red-400 text-sm mt-1">{errors.linkedin}</p>}
            </div>

            {/* YouTube */}
            <div>
              <label className="block text-sm font-semibold text-cream-100 mb-2 flex items-center gap-2">
                <Video size={16} />
                YouTube Channel
              </label>
              <input
                type="url"
                name="youtube"
                value={formData.youtube}
                onChange={handleChange}
                placeholder="https://youtube.com/@your-institute"
                className={`w-full px-4 py-3 bg-night-900 border rounded-lg text-cream-100 placeholder:text-cream-100/40 focus:ring-2 focus:ring-gold-500 transition-all ${
                  errors.youtube ? 'border-red-500' : 'border-night-700'
                }`}
              />
              {errors.youtube && <p className="text-red-400 text-sm mt-1">{errors.youtube}</p>}
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-4 pt-6">
          <button
            type="button"
            onClick={onBack}
            disabled={loading}
            className="px-6 py-3 border border-night-700 text-cream-100 rounded-lg hover:bg-night-700 disabled:opacity-50 transition-all font-semibold"
          >
            Back
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={loading || uploading}
            className="px-6 py-3 border border-night-700 text-cream-100 rounded-lg hover:bg-night-700 disabled:opacity-50 transition-all font-semibold"
          >
            {loading ? 'Saving...' : uploading ? 'Uploading…' : 'Save Draft'}
          </button>
          <button
            type="submit"
            disabled={loading || uploading}
            className="flex-1 px-6 py-3 bg-gold-500 text-night-900 rounded-lg hover:bg-gold-400 disabled:opacity-50 transition-all font-bold shadow-goldGlow"
          >
            {loading ? 'Saving...' : uploading ? 'Uploading…' : 'Save & Continue'}
          </button>
        </div>
      </form>
    </div>
  );
}
