'use client';

import { useState } from 'react';
import { X, Upload, CheckCircle, AlertCircle, FileText } from 'lucide-react';

interface ImportResult {
  total: number;
  success: number;
  failed: number;
  errors: Array<{ row: number; error: string; data: any }>;
}

interface ImportCSVModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImport: (formData: FormData) => Promise<{ success: boolean; data?: ImportResult; error?: string }>;
}

export function ImportCSVModal({ isOpen, onClose, onImport }: ImportCSVModalProps) {
  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile && selectedFile.type === 'text/csv') {
      setFile(selectedFile);
      setError(null);
      setResult(null);
    } else {
      setError('Please select a valid CSV file');
      setFile(null);
    }
  };

  const handleImport = async () => {
    if (!file) return;

    setIsUploading(true);
    setError(null);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await onImport(formData);

      if (response.success && response.data) {
        setResult(response.data);
      } else {
        setError(response.error || 'Failed to import contacts');
      }
    } catch (err: any) {
      setError(err.message || 'An error occurred during import');
    } finally {
      setIsUploading(false);
    }
  };

  const handleClose = () => {
    setFile(null);
    setResult(null);
    setError(null);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="bg-white dark:bg-zinc-900 rounded-xl shadow-2xl w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-zinc-200 dark:border-zinc-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-orange-100 dark:bg-orange-950/30 flex items-center justify-center">
              <Upload className="w-5 h-5 text-orange-600 dark:text-orange-400" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-zinc-900 dark:text-zinc-100">
                Import Contacts from CSV
              </h2>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                Upload a CSV file with contact information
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

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* CSV Format Instructions */}
          <div className="bg-zinc-50 dark:bg-zinc-800/50 rounded-lg p-4 space-y-2">
            <h3 className="font-medium text-zinc-900 dark:text-zinc-100 text-sm">
              CSV Format Requirements
            </h3>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              Your CSV file should include these columns (name and email are required):
            </p>
            <ul className="text-sm text-zinc-600 dark:text-zinc-400 list-disc list-inside space-y-1">
              <li><strong>name</strong> - Contact name (required)</li>
              <li><strong>email</strong> - Contact email address (required)</li>
              <li><strong>phone</strong> - Phone number (optional)</li>
              <li><strong>title</strong> - Job title (optional)</li>
              <li><strong>company</strong> - Company name (optional)</li>
              <li><strong>status</strong> - LEAD, PROSPECT, CLIENT, or INACTIVE (optional)</li>
            </ul>
          </div>

          {/* File Upload */}
          {!result && (
            <div className="space-y-4">
              <div className="border-2 border-dashed border-zinc-300 dark:border-zinc-700 rounded-lg p-8">
                <input
                  type="file"
                  accept=".csv"
                  onChange={handleFileChange}
                  className="hidden"
                  id="csv-file-input"
                />
                <label
                  htmlFor="csv-file-input"
                  className="flex flex-col items-center justify-center cursor-pointer"
                >
                  <FileText className="w-12 h-12 text-zinc-400 dark:text-zinc-600 mb-3" />
                  <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 mb-1">
                    {file ? file.name : 'Click to select CSV file'}
                  </p>
                  <p className="text-xs text-zinc-600 dark:text-zinc-400">
                    {file ? `Size: ${(file.size / 1024).toFixed(2)} KB` : 'or drag and drop'}
                  </p>
                </label>
              </div>

              {error && (
                <div className="flex items-start gap-2 p-4 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg">
                  <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-red-900 dark:text-red-100">
                      Import Error
                    </p>
                    <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Import Results */}
          {result && (
            <div className="space-y-4">
              <div className="flex items-start gap-2 p-4 bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-900 rounded-lg">
                <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="text-sm font-medium text-green-900 dark:text-green-100">
                    Import Completed
                  </p>
                  <div className="mt-2 grid grid-cols-3 gap-4">
                    <div>
                      <p className="text-xs text-green-700 dark:text-green-300">Total</p>
                      <p className="text-lg font-semibold text-green-900 dark:text-green-100">
                        {result.total}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-green-700 dark:text-green-300">Success</p>
                      <p className="text-lg font-semibold text-green-900 dark:text-green-100">
                        {result.success}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-green-700 dark:text-green-300">Failed</p>
                      <p className="text-lg font-semibold text-green-900 dark:text-green-100">
                        {result.failed}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {result.errors.length > 0 && (
                <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 rounded-lg p-4">
                  <p className="text-sm font-medium text-amber-900 dark:text-amber-100 mb-2">
                    Errors ({result.errors.length})
                  </p>
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {result.errors.slice(0, 10).map((err, idx) => (
                      <div
                        key={idx}
                        className="text-xs text-amber-800 dark:text-amber-200 bg-white dark:bg-zinc-900 p-2 rounded"
                      >
                        <strong>Row {err.row}:</strong> {err.error}
                      </div>
                    ))}
                    {result.errors.length > 10 && (
                      <p className="text-xs text-amber-700 dark:text-amber-300 italic">
                        ... and {result.errors.length - 10} more errors
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 p-6 border-t border-zinc-200 dark:border-zinc-800">
          <button
            onClick={handleClose}
            className="px-4 py-2 text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors"
          >
            {result ? 'Close' : 'Cancel'}
          </button>
          {!result && (
            <button
              onClick={handleImport}
              disabled={!file || isUploading}
              className="px-4 py-2 text-sm font-medium text-white bg-orange-600 hover:bg-orange-700 disabled:bg-zinc-300 dark:disabled:bg-zinc-700 disabled:cursor-not-allowed rounded-lg transition-colors flex items-center gap-2"
            >
              {isUploading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Importing...
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4" />
                  Import Contacts
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
