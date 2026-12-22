import { Check, ChevronDown, ChevronUp } from 'lucide-react';
import { Select as SelectPrimitive } from 'radix-ui';
import { Children, isValidElement, useId } from 'react';
import type { InputHTMLAttributes, OptionHTMLAttributes, ReactNode, TextareaHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';
import { Input, inputClassName } from '@/components/shadcn/input';
import { Textarea } from '@/components/shadcn/textarea';
import { Label } from '@/components/shadcn/label';

/** Shared control look (glass input) for native controls that have no shadcn primitive. */
export const CONTROL_CLASS = inputClassName;

interface FieldProps {
  label: string;
  error?: string | undefined;
  hint?: string | undefined;
  className?: string | undefined;
  children: (props: { id: string; describedBy: string | undefined; isInvalid: boolean }) => ReactNode;
}

/** Label above the control, hint and error associated through aria-describedby. */
export function Field({ label, error, hint, className, children }: FieldProps): React.JSX.Element {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(' ') || undefined;
  return (
    <div className={cn('space-y-1.5', className)}>
      <Label htmlFor={id}>{label}</Label>
      {children({ id, describedBy, isInvalid: Boolean(error) })}
      {hint && !error ? (
        <p id={hintId} className="text-xs text-slate-600 dark:text-slate-400">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
          {error}
        </p>
      ) : null}
    </div>
  );
}

type InputFieldProps = InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string | undefined; hint?: string | undefined };

export function InputField({ label, error, hint, className, ...rest }: InputFieldProps): React.JSX.Element {
  return (
    <Field label={label} error={error} hint={hint} className={className}>
      {({ id, describedBy, isInvalid }) => (
        <Input id={id} aria-describedby={describedBy} aria-invalid={isInvalid || undefined} {...rest} />
      )}
    </Field>
  );
}

type TextareaFieldProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label: string;
  error?: string | undefined;
  hint?: string | undefined;
};

export function TextareaField({ label, error, hint, className, ...rest }: TextareaFieldProps): React.JSX.Element {
  return (
    <Field label={label} error={error} hint={hint} className={className}>
      {({ id, describedBy, isInvalid }) => (
        <Textarea id={id} aria-describedby={describedBy} aria-invalid={isInvalid || undefined} {...rest} />
      )}
    </Field>
  );
}

/** Radix Select cannot use '' as an item value, so the "all" option is mapped through a sentinel. */
const EMPTY_VALUE = '__empty__';

type SelectFieldProps = {
  label: string;
  value: string;
  /** Same shape as a native change event, so call sites keep using `event.target.value`. */
  onChange: (event: { target: { value: string } }) => void;
  /** Plain `<option value>` elements, as with a native select. */
  children: ReactNode;
  error?: string | undefined;
  hint?: string | undefined;
  className?: string | undefined;
  disabled?: boolean;
  placeholder?: string;
};

interface OptionData {
  value: string;
  label: ReactNode;
  disabled: boolean;
}

function readOptions(children: ReactNode): OptionData[] {
  const options: OptionData[] = [];
  Children.forEach(children, (child) => {
    if (!isValidElement<OptionHTMLAttributes<HTMLOptionElement>>(child) || child.type !== 'option') return;
    options.push({ value: String(child.props.value ?? ''), label: child.props.children, disabled: child.props.disabled === true });
  });
  return options;
}

/** Styled select (Radix): glass popover, check mark on the chosen item, keyboard and screen-reader support. */
export function SelectField({ label, error, hint, className, value, onChange, children, disabled, placeholder }: SelectFieldProps): React.JSX.Element {
  const options = readOptions(children);
  const toItem = (raw: string): string => (raw === '' ? EMPTY_VALUE : raw);
  return (
    <Field label={label} error={error} hint={hint} className={className}>
      {({ id, describedBy, isInvalid }) => (
        <SelectPrimitive.Root
          value={toItem(value)}
          disabled={disabled}
          onValueChange={(next) => {
            onChange({ target: { value: next === EMPTY_VALUE ? '' : next } });
          }}
        >
          <SelectPrimitive.Trigger
            id={id}
            aria-describedby={describedBy}
            aria-invalid={isInvalid || undefined}
            className={cn(inputClassName, 'group flex cursor-pointer items-center justify-between gap-2 text-start data-[placeholder]:text-slate-500 [&>span]:truncate')}
          >
            <SelectPrimitive.Value placeholder={placeholder} />
            <SelectPrimitive.Icon asChild>
              <ChevronDown
                className="size-4 shrink-0 text-slate-500 transition-transform duration-200 group-data-[state=open]:rotate-180 dark:text-slate-400"
                aria-hidden="true"
              />
            </SelectPrimitive.Icon>
          </SelectPrimitive.Trigger>
          <SelectPrimitive.Portal>
            <SelectPrimitive.Content
              position="popper"
              sideOffset={6}
              className="glass-strong z-50 max-h-(--radix-select-content-available-height) min-w-(--radix-select-trigger-width) overflow-hidden rounded-xl p-1 text-slate-800 shadow-lg data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 dark:text-slate-100"
            >
              <SelectPrimitive.ScrollUpButton className="flex h-6 items-center justify-center text-slate-500">
                <ChevronUp className="size-4" aria-hidden="true" />
              </SelectPrimitive.ScrollUpButton>
              <SelectPrimitive.Viewport className="p-0.5">
                {options.map((option) => (
                  <SelectPrimitive.Item
                    key={option.value}
                    value={toItem(option.value)}
                    disabled={option.disabled}
                    className="relative flex cursor-pointer items-center rounded-lg py-2 ps-3 pe-8 text-sm outline-none select-none data-[disabled]:pointer-events-none data-[disabled]:opacity-50 data-[highlighted]:bg-blue-50 data-[highlighted]:text-slate-900 data-[state=checked]:font-semibold dark:data-[highlighted]:bg-white/10 dark:data-[highlighted]:text-white"
                  >
                    <SelectPrimitive.ItemText>{option.label}</SelectPrimitive.ItemText>
                    <SelectPrimitive.ItemIndicator className="absolute end-2.5 inline-flex items-center">
                      <Check className="size-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                    </SelectPrimitive.ItemIndicator>
                  </SelectPrimitive.Item>
                ))}
              </SelectPrimitive.Viewport>
              <SelectPrimitive.ScrollDownButton className="flex h-6 items-center justify-center text-slate-500">
                <ChevronDown className="size-4" aria-hidden="true" />
              </SelectPrimitive.ScrollDownButton>
            </SelectPrimitive.Content>
          </SelectPrimitive.Portal>
        </SelectPrimitive.Root>
      )}
    </Field>
  );
}
