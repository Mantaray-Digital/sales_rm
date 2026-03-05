'use client';

import { useState, useEffect } from 'react';
import { X, Save, Loader2 } from 'lucide-react';

const INDUSTRIES = [
  'Technology',
  'Healthcare',
  'Finance',
  'Manufacturing',
  'Retail',
  'Real Estate',
  'Education',
  'Media',
  'Consulting',
  'Other',
];

interface Account {
  id: string;
  name: string;
  industry?: string;
  website?: string;
  phone?: string;
  addressStreet?: string;
  addressCity?: string;
  addressState?: string;
  addressZip?: string;
  addressCountry?: string;
  employeeCount?: number;
  annualRevenue?: number;
  tags?: Array<{ tag: { id: string; name: string; color: string } }>;
}

interface EditAccountModalProps {
  isOpen: boolean;
  account: Account | null;
  onClose: () => void;
  onSave: (id: string, data: any) => Promise<{ success: boolean; error?: string }>;
  tags: Array<{ id: string; name: string; color: string }>;
}

export function EditAccountModal({
  isOpen,
  account,
  onClose,
  onSave,
  tags,
}: EditAccountModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);

  const [formData, setFormData] = useState({
    name: '',
    industry: '',
    website: '',
    phone: '',
    addressStreet: '',
    addressCity: '',
    addressState: '',
    addressZip: '',
    addressCountry: '',
    employeeCount: '',
    annualRevenue: '',
  });

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  // Initialize form data when account changes
  useEffect(() => {
    if (account) {
      setFormData({
        name: account.name || '',
        industry: account.industry || '',
        website: account.website || '',
        phone: account.phone || '',
        addressStreet: account.addressStreet || '',
        addressCity: account.addressCity || '',
        addressState: account.addressState || '',
        addressZip: account.addressZip || '',
        addressCountry: account.addressCountry || '',
        employeeCount: account.employeeCount?.toString() || '',
        annualRevenue: account.annualRevenue?.toString() || '',
      });
      // Extract tag IDs from account (tags are now flat {id, name, color} objects)
      const tagIds = account.tags?.map((t: any) => t.id) || [];
      setSelectedTags(tagIds);
    }
  }, [account]);

  const validateForm = () => {
    const errors: Record<string, string> = {};

    if (!formData.name.trim()) {
      errors.name = 'Company name is required';
    }

    if (formData.website && !isValidUrl(formData.website)) {
      errors.website = 'Please enter a valid URL';
    }

    if (formData.phone && !/^[\d\s\-+()]+$/.test(formData.phone)) {
      errors.phone = 'Please enter a valid phone number';
    }

    if (formData.employeeCount && isNaN(Number(formData.employeeCount))) {
      errors.employeeCount = 'Please enter a valid number';
    }

    if (formData.annualRevenue && isNaN(Number(formData.annualRevenue))) {
      errors.annualRevenue = 'Please enter a valid number';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const isValidUrl = (url: string) => {
    try {
      new URL(url.startsWith('http') ? url : `https://${url}`);
      return true;
    } catch {
      return false;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!account || !validateForm()) {
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const submitData = {
        name: formData.name,
        industry: formData.industry || null,
        website: formData.website || null,
        phone: formData.phone || null,
        addressStreet: formData.addressStreet || null,
        addressCity: formData.addressCity || null,
        addressState: formData.addressState || null,
        addressZip: formData.addressZip || null,
        addressCountry: formData.addressCountry || null,
        employeeCount: formData.employeeCount ? Number(formData.employeeCount) : null,
        annualRevenue: formData.annualRevenue ? Number(formData.annualRevenue) : null,
        tagIds: selectedTags,
      };

      const result = await onSave(account.id, submitData);

      if (result.success) {
        handleClose();
      } else {
        setError(result.error || 'Failed to update account');
      }
    } catch (err: any) {
      setError(err.message || 'An error occurred');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    setFieldErrors({});
    setError(null);
    onClose();
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const toggleTag = (tagId: string) => {
    setSelectedTags(prev =>
      prev.includes(tagId)
        ? prev.filter(id => id !== tagId)
        : [...prev, tagId]
    );
  };

  if (!isOpen || !account) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="bg-white dark:bg-zinc-900 rounded-xl shadow-2xl w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-zinc-200 dark:border-zinc-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-100 dark:bg-blue-950/30 flex items-center justify-center">
              <Save className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-zinc-900 dark:text-zinc-100">
                Edit Account
              </h2>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                Update company information
              </p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-zinc-600 dark:text-zinc-400" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Error message */}
          {error && (
            <div className="p-4 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg">
              <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
            </div>
          )}

          {/* Company Info Section */}
          <div className="space-y-4">
            <h3 className="text-sm font-medium text-zinc-700 dark:text-zinc-300 uppercase tracking-wider">
              Company Information
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Name */}
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  Company Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => handleInputChange('name', e.target.value)}
                  placeholder="Acme Corporation"
                  className={`w-full px-3 py-2 rounded-lg border ${
                    fieldErrors.name
                      ? 'border-red-500 focus:ring-red-500'
                      : 'border-zinc-300 dark:border-zinc-700 focus:ring-orange-500'
                  } bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2`}
                />
                {fieldErrors.name && (
                  <p className="mt-1 text-xs text-red-500">{fieldErrors.name}</p>
                )}
              </div>

              {/* Industry */}
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  Industry
                </label>
                <select
                  value={formData.industry}
                  onChange={(e) => handleInputChange('industry', e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-500"
                >
                  <option value="">Select industry</option>
                  {INDUSTRIES.map((industry) => (
                    <option key={industry} value={industry}>
                      {industry}
                    </option>
                  ))}
                </select>
              </div>

              {/* Website */}
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  Website
                </label>
                <input
                  type="text"
                  value={formData.website}
                  onChange={(e) => handleInputChange('website', e.target.value)}
                  placeholder="https://acme.com"
                  className={`w-full px-3 py-2 rounded-lg border ${
                    fieldErrors.website
                      ? 'border-red-500 focus:ring-red-500'
                      : 'border-zinc-300 dark:border-zinc-700 focus:ring-orange-500'
                  } bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2`}
                />
                {fieldErrors.website && (
                  <p className="mt-1 text-xs text-red-500">{fieldErrors.website}</p>
                )}
              </div>

              {/* Phone */}
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  Phone
                </label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => handleInputChange('phone', e.target.value)}
                  placeholder="+1 (555) 123-4567"
                  className={`w-full px-3 py-2 rounded-lg border ${
                    fieldErrors.phone
                      ? 'border-red-500 focus:ring-red-500'
                      : 'border-zinc-300 dark:border-zinc-700 focus:ring-orange-500'
                  } bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2`}
                />
                {fieldErrors.phone && (
                  <p className="mt-1 text-xs text-red-500">{fieldErrors.phone}</p>
                )}
              </div>

              {/* Employee Count */}
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  Employee Count
                </label>
                <input
                  type="number"
                  value={formData.employeeCount}
                  onChange={(e) => handleInputChange('employeeCount', e.target.value)}
                  placeholder="100"
                  min="0"
                  className={`w-full px-3 py-2 rounded-lg border ${
                    fieldErrors.employeeCount
                      ? 'border-red-500 focus:ring-red-500'
                      : 'border-zinc-300 dark:border-zinc-700 focus:ring-orange-500'
                  } bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2`}
                />
                {fieldErrors.employeeCount && (
                  <p className="mt-1 text-xs text-red-500">{fieldErrors.employeeCount}</p>
                )}
              </div>

              {/* Annual Revenue */}
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  Annual Revenue (USD)
                </label>
                <input
                  type="number"
                  value={formData.annualRevenue}
                  onChange={(e) => handleInputChange('annualRevenue', e.target.value)}
                  placeholder="1000000"
                  min="0"
                  className={`w-full px-3 py-2 rounded-lg border ${
                    fieldErrors.annualRevenue
                      ? 'border-red-500 focus:ring-red-500'
                      : 'border-zinc-300 dark:border-zinc-700 focus:ring-orange-500'
                  } bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2`}
                />
                {fieldErrors.annualRevenue && (
                  <p className="mt-1 text-xs text-red-500">{fieldErrors.annualRevenue}</p>
                )}
              </div>
            </div>
          </div>

          {/* Address Section */}
          <div className="space-y-4">
            <h3 className="text-sm font-medium text-zinc-700 dark:text-zinc-300 uppercase tracking-wider">
              Address
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Street */}
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  Street Address
                </label>
                <input
                  type="text"
                  value={formData.addressStreet}
                  onChange={(e) => handleInputChange('addressStreet', e.target.value)}
                  placeholder="123 Main Street, Suite 100"
                  className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>

              {/* City */}
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  City
                </label>
                <input
                  type="text"
                  value={formData.addressCity}
                  onChange={(e) => handleInputChange('addressCity', e.target.value)}
                  placeholder="San Francisco"
                  className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>

              {/* State */}
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  State / Province
                </label>
                <input
                  type="text"
                  value={formData.addressState}
                  onChange={(e) => handleInputChange('addressState', e.target.value)}
                  placeholder="California"
                  className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>

              {/* Zip */}
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  Zip / Postal Code
                </label>
                <input
                  type="text"
                  value={formData.addressZip}
                  onChange={(e) => handleInputChange('addressZip', e.target.value)}
                  placeholder="94105"
                  className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>

              {/* Country */}
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  Country
                </label>
                <input
                  type="text"
                  value={formData.addressCountry}
                  onChange={(e) => handleInputChange('addressCountry', e.target.value)}
                  placeholder="United States"
                  className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
            </div>
          </div>

          {/* Tags Section */}
          {tags.length > 0 && (
            <div className="space-y-4">
              <h3 className="text-sm font-medium text-zinc-700 dark:text-zinc-300 uppercase tracking-wider">
                Tags
              </h3>
              <div className="flex flex-wrap gap-2">
                {tags.map((tag) => (
                  <button
                    key={tag.id}
                    type="button"
                    onClick={() => toggleTag(tag.id)}
                    className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
                      selectedTags.includes(tag.id)
                        ? 'ring-2 ring-offset-2 ring-orange-500'
                        : 'opacity-60 hover:opacity-100'
                    }`}
                    style={{
                      backgroundColor: `${tag.color}20`,
                      color: tag.color,
                    }}
                  >
                    {tag.name}
                  </button>
                ))}
              </div>
            </div>
          )}
        </form>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 p-6 border-t border-zinc-200 dark:border-zinc-800">
          <button
            type="button"
            onClick={handleClose}
            disabled={isSubmitting}
            className="px-4 py-2 text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="px-4 py-2 text-sm font-medium text-white bg-orange-600 hover:bg-orange-700 disabled:bg-zinc-400 dark:disabled:bg-zinc-700 disabled:cursor-not-allowed rounded-lg transition-colors flex items-center gap-2"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                Save Changes
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
