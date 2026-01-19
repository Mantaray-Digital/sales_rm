'use client';

import type { FormField, FormFieldType } from './types';
import {
  Type as TypeIcon,
  Mail,
  Phone,
  Hash,
  DollarSign,
  List,
  CheckSquare,
  Square,
  Calendar,
  FileText,
  Link,
  Star,
  Eye,
  EyeOff,
  GripVertical,
  X,
} from 'lucide-react';

interface FormFieldPreviewProps {
  field: FormField;
  onUpdate?: (fieldId: string, updates: Partial<FormField>) => void;
  onDelete?: (fieldId: string) => void;
  readonly?: boolean;
}

const FIELD_ICONS: Record<FormFieldType, any> = {
  TEXT: TypeIcon,
  EMAIL: Mail,
  PHONE: Phone,
  NUMBER: Hash,
  CURRENCY: DollarSign,
  SELECT: List,
  MULTI_SELECT: List,
  CHECKBOX: CheckSquare,
  RADIO: Square,
  DATE: Calendar,
  DATETIME: Calendar,
  TEXTAREA: FileText,
  FILE: FileText,
  URL: Link,
  RATING: Star,
  HIDDEN: EyeOff,
};

export function FormFieldPreview({ field, onUpdate, onDelete, readonly = false }: FormFieldPreviewProps) {
  const FieldIcon = FIELD_ICONS[field.type] || TypeIcon;

  if (readonly) {
    return (
      <div className="space-y-2">
        <label className="block text-sm font-medium text-zinc-900 dark:text-zinc-50">
          {field.label}
          {field.isRequired && <span className="text-red-500 ml-1">*</span>}
        </label>
        {field.helpText && (
          <p className="text-xs text-zinc-500 dark:text-zinc-400">{field.helpText}</p>
        )}
        {renderFieldInput(field, true)}
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-zinc-900 rounded-lg border border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors">
      <div className="flex items-center gap-2 p-3 border-b border-zinc-200 dark:border-zinc-800">
        <GripVertical className="w-4 h-4 text-zinc-400 cursor-move" />
        <FieldIcon className="w-4 h-4 text-zinc-500" />
        <span className="flex-1 text-sm font-medium text-zinc-900 dark:text-zinc-50 truncate">
          {field.label}
        </span>
        {field.isRequired && <span className="text-xs text-red-500">Required</span>}
      </div>

      <div className="p-3 space-y-3">
        <div>
          <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
            Field Key
          </label>
          <input
            type="text"
            value={field.key}
            onChange={(e) => onUpdate?.(field.id, { key: e.target.value })}
            disabled={readonly}
            className="w-full px-2.5 py-1.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded text-sm text-zinc-900 dark:text-zinc-50 disabled:opacity-50"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
            Placeholder
          </label>
          <input
            type="text"
            value={field.placeholder || ''}
            onChange={(e) => onUpdate?.(field.id, { placeholder: e.target.value || null })}
            disabled={readonly}
            className="w-full px-2.5 py-1.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded text-sm text-zinc-900 dark:text-zinc-50 disabled:opacity-50"
          />
        </div>

        {field.type !== 'HIDDEN' && (
          <div>
            <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
              Help Text
            </label>
            <input
              type="text"
              value={field.helpText || ''}
              onChange={(e) => onUpdate?.(field.id, { helpText: e.target.value || null })}
              disabled={readonly}
              placeholder="Optional help text"
              className="w-full px-2.5 py-1.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded text-sm text-zinc-900 dark:text-zinc-50 disabled:opacity-50"
            />
          </div>
        )}

        {['SELECT', 'MULTI_SELECT', 'RADIO', 'CHECKBOX'].includes(field.type) && (
          <div>
            <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
              Options (one per line)
            </label>
            <textarea
              value={Array.isArray(field.options) ? field.options.map((o: any) => o.label || o).join('\n') : ''}
              onChange={(e) => {
                const lines = e.target.value.split('\n').filter(Boolean);
                const options = lines.map((label, index) => ({ label, value: index.toString() }));
                onUpdate?.(field.id, { options });
              }}
              disabled={readonly}
              rows={3}
              className="w-full px-2.5 py-1.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded text-sm text-zinc-900 dark:text-zinc-50 disabled:opacity-50"
            />
          </div>
        )}

        <div className="flex items-center gap-4">
          <label className="flex items-center gap-2 text-sm text-zinc-700 dark:text-zinc-300">
            <input
              type="checkbox"
              checked={field.isRequired}
              onChange={(e) => onUpdate?.(field.id, { isRequired: e.target.checked })}
              disabled={readonly}
              className="w-4 h-4 text-orange-600 rounded border-zinc-300 focus:ring-orange-500"
            />
            Required
          </label>
          {field.type !== 'HIDDEN' && (
            <label className="flex items-center gap-2 text-sm text-zinc-700 dark:text-zinc-300">
              <input
                type="checkbox"
                checked={field.isHidden}
                onChange={(e) => onUpdate?.(field.id, { isHidden: e.target.checked })}
                disabled={readonly}
                className="w-4 h-4 text-orange-600 rounded border-zinc-300 focus:ring-orange-500"
              />
              Hidden
            </label>
          )}
        </div>
      </div>

      {onDelete && (
        <button
          onClick={() => onDelete(field.id)}
          disabled={readonly}
          className="absolute top-2 right-2 p-1.5 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg text-zinc-400 hover:text-red-600 dark:hover:text-red-400 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      )}

      <div className="p-3 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950">
        {renderFieldInput(field, true)}
      </div>
    </div>
  );
}

function renderFieldInput(field: FormField, readonly: boolean) {
  const baseClassName = "w-full px-3 py-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded text-sm text-zinc-900 dark:text-zinc-50 disabled:opacity-50";

  switch (field.type) {
    case 'TEXT':
      return (
        <input
          type="text"
          placeholder={field.placeholder || ''}
          disabled={readonly}
          className={baseClassName}
        />
      );

    case 'EMAIL':
      return (
        <input
          type="email"
          placeholder={field.placeholder || 'you@example.com'}
          disabled={readonly}
          className={baseClassName}
        />
      );

    case 'PHONE':
      return (
        <input
          type="tel"
          placeholder={field.placeholder || '+1 (555) 000-0000'}
          disabled={readonly}
          className={baseClassName}
        />
      );

    case 'NUMBER':
      return (
        <input
          type="number"
          placeholder={field.placeholder || '0'}
          min={field.minValue || undefined}
          max={field.maxValue || undefined}
          disabled={readonly}
          className={baseClassName}
        />
      );

    case 'CURRENCY':
      return (
        <div className="relative">
          <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
          <input
            type="number"
            placeholder={field.placeholder || '0.00'}
            min={field.minValue || undefined}
            max={field.maxValue || undefined}
            step="0.01"
            disabled={readonly}
            className={`${baseClassName} pl-10`}
          />
        </div>
      );

    case 'TEXTAREA':
      return (
        <textarea
          placeholder={field.placeholder || ''}
          rows={3}
          disabled={readonly}
          className={baseClassName}
        />
      );

    case 'SELECT':
      return (
        <select disabled={readonly} className={baseClassName}>
          <option value="">Select an option</option>
          {Array.isArray(field.options) &&
            field.options.map((option: any, index) => (
              <option key={index} value={option.value || index}>
                {option.label || option}
              </option>
            ))}
        </select>
      );

    case 'DATE':
      return (
        <input
          type="date"
          disabled={readonly}
          className={baseClassName}
        />
      );

    case 'DATETIME':
      return (
        <input
          type="datetime-local"
          disabled={readonly}
          className={baseClassName}
        />
      );

    case 'URL':
      return (
        <input
          type="url"
          placeholder={field.placeholder || 'https://'}
          disabled={readonly}
          className={baseClassName}
        />
      );

    case 'RATING':
      return (
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((star) => (
            <Star
              key={star}
              className={`w-5 h-5 ${star <= (Number(field.defaultValue) || 0) ? 'fill-orange-500 text-orange-500' : 'fill-zinc-200 text-zinc-200'}`}
            />
          ))}
        </div>
      );

    case 'CHECKBOX':
      return (
        <label className="flex items-center gap-2">
          <input type="checkbox" disabled={readonly} className="w-4 h-4 text-orange-600 rounded border-zinc-300" />
          <span className="text-sm text-zinc-700 dark:text-zinc-300">{field.label}</span>
        </label>
      );

    case 'HIDDEN':
      return (
        <div className="flex items-center gap-2 text-sm text-zinc-500">
          <EyeOff className="w-4 h-4" />
          Hidden field (not visible to users)
        </div>
      );

    default:
      return (
        <input
          type="text"
          placeholder={field.placeholder || ''}
          disabled={readonly}
          className={baseClassName}
        />
      );
  }
}
