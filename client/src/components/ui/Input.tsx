import { InputHTMLAttributes, SelectHTMLAttributes, TextareaHTMLAttributes, ReactNode } from 'react';

const baseInput =
  'w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 placeholder-gray-400 focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500 disabled:bg-gray-50 disabled:text-gray-500';

interface FieldWrapperProps {
  label?: string;
  error?: string;
  required?: boolean;
  children: ReactNode;
}

function FieldWrapper({ label, error, required, children }: FieldWrapperProps) {
  return (
    <div className="space-y-1">
      {label && (
        <label className="block text-xs font-medium text-gray-700">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
      )}
      {children}
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export function Input({ label, error, required, className = '', ...rest }: InputProps) {
  return (
    <FieldWrapper label={label} error={error} required={required}>
      <input className={`${baseInput} ${className}`} required={required} {...rest} />
    </FieldWrapper>
  );
}

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  children: ReactNode;
}

export function Select({ label, error, required, className = '', children, ...rest }: SelectProps) {
  return (
    <FieldWrapper label={label} error={error} required={required}>
      <select className={`${baseInput} ${className}`} required={required} {...rest}>
        {children}
      </select>
    </FieldWrapper>
  );
}

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
}

export function Textarea({ label, error, required, className = '', ...rest }: TextareaProps) {
  return (
    <FieldWrapper label={label} error={error} required={required}>
      <textarea className={`${baseInput} ${className}`} required={required} {...rest} />
    </FieldWrapper>
  );
}

export { baseInput };
