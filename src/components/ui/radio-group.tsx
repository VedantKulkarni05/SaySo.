type RadioOption = {
  value: string;
  label: string;
  disabled?: boolean;
};

type RadioGroupProps = {
  name: string;
  legend: string;
  options: readonly RadioOption[];
  required?: boolean;
  disabled?: boolean;
} & (
  | { value: string; onChange: (value: string) => void; defaultValue?: never }
  | { value?: never; defaultValue?: string; onChange?: (value: string) => void }
);

/** Native radio inputs styled as Figma's selectable form tiles. */
export function RadioGroup({
  name,
  legend,
  options,
  value,
  defaultValue,
  onChange,
  required,
  disabled,
}: RadioGroupProps) {
  return (
    <fieldset disabled={disabled} className="min-w-0">
      <legend className="mb-2 text-body font-semibold">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label key={option.value} className="relative min-w-20 flex-1">
            <input
              type="radio"
              name={name}
              value={option.value}
              {...(value !== undefined
                ? { checked: value === option.value }
                : { defaultChecked: defaultValue === option.value })}
              onChange={onChange ? () => onChange(option.value) : undefined}
              required={required}
              disabled={option.disabled}
              className="peer sr-only"
            />
            <span className="flex min-h-12 cursor-pointer items-center justify-center rounded-accordion border border-border bg-background px-2 py-2 text-center text-label font-semibold text-foreground hover:bg-subtle peer-checked:border-accent peer-checked:bg-subtle peer-checked:text-accent peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent peer-disabled:cursor-not-allowed peer-disabled:opacity-50">
              {option.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
