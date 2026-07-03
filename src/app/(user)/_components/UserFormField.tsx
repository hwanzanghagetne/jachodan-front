import { Input } from "@/components/ui/input";
import { ChangeEvent, InputHTMLAttributes } from "react";
import { UseFormRegisterReturn } from "react-hook-form";

interface UserFormFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  register: UseFormRegisterReturn;
  error?: string;
  required?: boolean;
  formatter?: (value: string) => string;
}

export function UserFormField({ label, register, error, required, formatter, ...inputProps }: UserFormFieldProps) {
  const fieldName = register.name;
  const { onChange, ...restRegister } = register;

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (formatter) {
      e.target.value = formatter(e.target.value);
    }
    onChange(e);
  };

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={fieldName} className="text-sm font-medium">
        {label}
        {required && <span className="pl-1 text-destructive">*</span>}
      </label>
      <div className="flex flex-col gap-1">
        <Input id={fieldName} {...restRegister} onChange={handleChange} {...inputProps} />
        {error && <p className="text-sm text-destructive">{error}</p>}
      </div>
    </div>
  );
}
