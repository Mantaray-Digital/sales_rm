'use client';

import { useState, useEffect } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import type { FormField, FormFieldType } from '@/components/sections/forms/types';
import {
  CheckCircle,
  Loader2,
  AlertCircle,
  DollarSign,
  Star,
} from 'lucide-react';

function getApiBaseUrl(): string {
  if (process.env.NEXT_PUBLIC_API_URL) {
    return process.env.NEXT_PUBLIC_API_URL;
  }
  if (typeof window !== 'undefined') {
    if (window.location.hostname.includes('vercel.app') || window.location.hostname.includes('mantaray.digital')) {
      return 'https://api-elysia-black.vercel.app/api/v1';
    }
  }
  return 'http://localhost:3001/api/v1';
}

interface PublicForm {
  id: string;
  name: string;
  description: string | null;
  submitButtonText: string;
  successMessage: string | null;
  successRedirectUrl: string | null;
  primaryColor: string;
  backgroundColor: string;
  logoUrl: string | null;
  landingPageEnabled: boolean;
  landingPageTitle: string | null;
  landingPageSubtitle: string | null;
  landingPageContent: string | null;
  trackingEnabled: boolean;
  facebookPixelId: string | null;
  googleAnalyticsId: string | null;
  googleTagManagerId: string | null;
  customTrackingCode: string | null;
  fields: FormField[];
  organization?: {
    name: string;
    logoUrl: string | null;
  };
}

export default function PublicFormPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const slug = params.slug as string;

  const [form, setForm] = useState<PublicForm | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState<Record<string, any>>({});
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    fetchForm();
  }, [slug]);

  const fetchForm = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch(`${getApiBaseUrl()}/public/forms/${slug}`);

      if (!response.ok) {
        if (response.status === 404) {
          setError('Form not found');
        } else {
          setError('Failed to load form');
        }
        return;
      }

      const data = await response.json();
      setForm(data);

      const initialData: Record<string, any> = {};
      data.fields.forEach((field: FormField) => {
        if (field.defaultValue) {
          initialData[field.key] = field.defaultValue;
        }
      });
      setFormData(initialData);
    } catch (err) {
      console.error('Error fetching form:', err);
      setError('Failed to load form');
    } finally {
      setLoading(false);
    }
  };

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    form?.fields.forEach((field) => {
      const value = formData[field.key];

      if (field.isRequired && (!value || (typeof value === 'string' && !value.trim()))) {
        errors[field.key] = `${field.label} is required`;
      }

      if (value) {
        if (field.type === 'EMAIL' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
          errors[field.key] = 'Please enter a valid email address';
        }

        if (field.minLength && typeof value === 'string' && value.length < field.minLength) {
          errors[field.key] = `Minimum ${field.minLength} characters required`;
        }

        if (field.maxLength && typeof value === 'string' && value.length > field.maxLength) {
          errors[field.key] = `Maximum ${field.maxLength} characters allowed`;
        }
      }
    });

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) return;

    try {
      setSubmitting(true);
      setError(null);

      const utmParams = {
        utmSource: searchParams.get('utm_source') || undefined,
        utmMedium: searchParams.get('utm_medium') || undefined,
        utmCampaign: searchParams.get('utm_campaign') || undefined,
        utmContent: searchParams.get('utm_content') || undefined,
        utmTerm: searchParams.get('utm_term') || undefined,
      };

      const response = await fetch(`${getApiBaseUrl()}/public/forms/${slug}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          data: formData,
          ...utmParams,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Submission failed');
      }

      setSubmitted(true);

      if (result.redirectUrl) {
        window.location.href = result.redirectUrl;
      }
    } catch (err) {
      console.error('Error submitting form:', err);
      setError(err instanceof Error ? err.message : 'Submission failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleFieldChange = (key: string, value: any) => {
    setFormData({ ...formData, [key]: value });
    if (fieldErrors[key]) {
      setFieldErrors({ ...fieldErrors, [key]: '' });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-100">
        <Loader2 className="w-8 h-8 animate-spin text-zinc-400" />
      </div>
    );
  }

  if (error && !form) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-100">
        <div className="text-center max-w-md p-8">
          <AlertCircle className="w-12 h-12 mx-auto text-red-500 mb-4" />
          <h1 className="text-2xl font-bold text-zinc-900 mb-2">Form Not Found</h1>
          <p className="text-zinc-600">
            The form you're looking for doesn't exist or is no longer available.
          </p>
        </div>
      </div>
    );
  }

  if (!form) return null;

  if (submitted) {
    return (
      <div 
        className="min-h-screen flex items-center justify-center p-4"
        style={{ backgroundColor: form.backgroundColor }}
      >
        <div className="text-center max-w-md">
          <div 
            className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6"
            style={{ backgroundColor: form.primaryColor }}
          >
            <CheckCircle className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-zinc-900 mb-4">
            {form.successMessage || 'Thank you for your submission!'}
          </h1>
          <p className="text-zinc-600">
            We've received your information and will be in touch soon.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div 
      className="min-h-screen py-12 px-4"
      style={{ backgroundColor: form.backgroundColor }}
    >
      <div className="max-w-lg mx-auto">
        {(form.logoUrl || form.organization?.logoUrl) && (
          <img 
            src={form.logoUrl || form.organization?.logoUrl || ''} 
            alt="Logo" 
            className="max-h-16 mx-auto mb-8"
          />
        )}

        <div className="bg-white rounded-xl shadow-lg p-8">
          <div className="text-center mb-8">
            <h1 
              className="text-2xl font-bold mb-2"
              style={{ color: form.primaryColor }}
            >
              {form.landingPageEnabled && form.landingPageTitle 
                ? form.landingPageTitle 
                : form.name}
            </h1>
            {form.description && (
              <p className="text-zinc-600">{form.description}</p>
            )}
          </div>

          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 flex items-center gap-2">
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {form.fields.map((field) => (
              <div key={field.id}>
                <label className="block text-sm font-medium text-zinc-700 mb-1.5">
                  {field.label}
                  {field.isRequired && <span className="text-red-500 ml-1">*</span>}
                </label>
                {field.helpText && (
                  <p className="text-xs text-zinc-500 mb-1.5">{field.helpText}</p>
                )}
                {renderField(field, formData[field.key], (value) => handleFieldChange(field.key, value))}
                {fieldErrors[field.key] && (
                  <p className="text-sm text-red-600 mt-1">{fieldErrors[field.key]}</p>
                )}
              </div>
            ))}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 px-4 text-white font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              style={{ backgroundColor: form.primaryColor }}
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Submitting...
                </>
              ) : (
                form.submitButtonText || 'Submit'
              )}
            </button>
          </form>

          {form.organization && (
            <p className="text-center text-xs text-zinc-400 mt-6">
              Powered by {form.organization.name}
            </p>
          )}
        </div>
      </div>

      {form.trackingEnabled && form.customTrackingCode && (
        <div dangerouslySetInnerHTML={{ __html: form.customTrackingCode }} />
      )}
    </div>
  );
}

function renderField(
  field: FormField,
  value: any,
  onChange: (value: any) => void
) {
  const baseClassName = "w-full px-3 py-2.5 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent";

  switch (field.type) {
    case 'TEXT':
      return (
        <input
          type="text"
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder={field.placeholder || ''}
          className={baseClassName}
        />
      );

    case 'EMAIL':
      return (
        <input
          type="email"
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder={field.placeholder || 'you@example.com'}
          className={baseClassName}
        />
      );

    case 'PHONE':
      return (
        <input
          type="tel"
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder={field.placeholder || '+1 (555) 000-0000'}
          className={baseClassName}
        />
      );

    case 'NUMBER':
      return (
        <input
          type="number"
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder={field.placeholder || '0'}
          min={field.minValue || undefined}
          max={field.maxValue || undefined}
          className={baseClassName}
        />
      );

    case 'CURRENCY':
      return (
        <div className="relative">
          <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
          <input
            type="number"
            value={value || ''}
            onChange={(e) => onChange(e.target.value)}
            placeholder={field.placeholder || '0.00'}
            step="0.01"
            className={`${baseClassName} pl-10`}
          />
        </div>
      );

    case 'TEXTAREA':
      return (
        <textarea
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder={field.placeholder || ''}
          rows={4}
          className={baseClassName}
        />
      );

    case 'SELECT':
      return (
        <select
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          className={baseClassName}
        >
          <option value="">Select an option</option>
          {Array.isArray(field.options) &&
            field.options.map((option: any, index) => (
              <option key={index} value={option.value || index}>
                {option.label || option}
              </option>
            ))}
        </select>
      );

    case 'MULTI_SELECT':
      return (
        <div className="space-y-2">
          {Array.isArray(field.options) &&
            field.options.map((option: any, index) => (
              <label key={index} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={Array.isArray(value) && value.includes(option.value || index.toString())}
                  onChange={(e) => {
                    const currentValue = Array.isArray(value) ? value : [];
                    const optionValue = option.value || index.toString();
                    if (e.target.checked) {
                      onChange([...currentValue, optionValue]);
                    } else {
                      onChange(currentValue.filter((v: any) => v !== optionValue));
                    }
                  }}
                  className="w-4 h-4 text-orange-600 rounded border-zinc-300"
                />
                <span className="text-sm text-zinc-700">{option.label || option}</span>
              </label>
            ))}
        </div>
      );

    case 'RADIO':
      return (
        <div className="space-y-2">
          {Array.isArray(field.options) &&
            field.options.map((option: any, index) => (
              <label key={index} className="flex items-center gap-2">
                <input
                  type="radio"
                  name={field.key}
                  value={option.value || index}
                  checked={value === (option.value || index.toString())}
                  onChange={(e) => onChange(e.target.value)}
                  className="w-4 h-4 text-orange-600 border-zinc-300"
                />
                <span className="text-sm text-zinc-700">{option.label || option}</span>
              </label>
            ))}
        </div>
      );

    case 'CHECKBOX':
      return (
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={value === true || value === 'true'}
            onChange={(e) => onChange(e.target.checked)}
            className="w-4 h-4 text-orange-600 rounded border-zinc-300"
          />
          <span className="text-sm text-zinc-700">{field.label}</span>
        </label>
      );

    case 'DATE':
      return (
        <input
          type="date"
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          className={baseClassName}
        />
      );

    case 'DATETIME':
      return (
        <input
          type="datetime-local"
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          className={baseClassName}
        />
      );

    case 'URL':
      return (
        <input
          type="url"
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder={field.placeholder || 'https://'}
          className={baseClassName}
        />
      );

    case 'RATING':
      return (
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              type="button"
              onClick={() => onChange(star)}
              className="p-1 hover:scale-110 transition-transform"
            >
              <Star
                className={`w-6 h-6 ${
                  star <= (value || 0)
                    ? 'fill-orange-500 text-orange-500'
                    : 'fill-zinc-200 text-zinc-200'
                }`}
              />
            </button>
          ))}
        </div>
      );

    default:
      return (
        <input
          type="text"
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder={field.placeholder || ''}
          className={baseClassName}
        />
      );
  }
}
