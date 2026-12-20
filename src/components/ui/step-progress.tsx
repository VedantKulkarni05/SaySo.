type StepProgressProps = {
  steps: readonly string[];
  /** Zero-based index of the current step. */
  currentStep: number;
  label?: string;
};

/** Display progress without embedding any wizard navigation logic. */
export function StepProgress({ steps, currentStep, label = "Progress" }: StepProgressProps) {
  return (
    <ol aria-label={label} className="flex gap-2">
      {steps.map((step, index) => (
        <li
          key={index}
          aria-current={index === currentStep ? "step" : undefined}
          className={`flex min-w-0 flex-1 flex-col gap-1.25 text-label ${index === currentStep ? "font-bold text-foreground" : "font-medium text-muted"}`}
        >
          <span aria-hidden="true" className={`h-1.25 w-full rounded-full ${index <= currentStep ? "bg-accent" : "bg-border"}`} />
          <span>{index + 1}. {step}</span>
        </li>
      ))}
    </ol>
  );
}
