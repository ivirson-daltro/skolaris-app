import { Directive, ElementRef, forwardRef, inject, input } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { formatMask, maskMaxDigits, MaskType, onlyDigits } from '../utils/masks';

/**
 * Máscara de CPF, CNPJ, telefone e CEP para inputs de formulário reativo.
 * O campo mostra o valor formatado; o form control guarda só os dígitos,
 * que é o que a API espera.
 *
 *   <input matInput formControlName="cpf" appMask="cpf" />
 */
@Directive({
  selector: 'input[appMask]',
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => MaskDirective), multi: true },
  ],
  host: {
    inputmode: 'numeric',
    autocomplete: 'off',
    '(input)': 'onInput()',
    '(blur)': 'onBlur()',
  },
})
export class MaskDirective implements ControlValueAccessor {
  readonly appMask = input.required<MaskType>();

  private readonly input: HTMLInputElement = inject(ElementRef).nativeElement;
  private onChange: (value: string) => void = () => {};
  private onTouched: () => void = () => {};

  writeValue(value: unknown): void {
    this.input.value = formatMask(value, this.appMask(), true);
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean): void {
    this.input.disabled = disabled;
  }

  onInput(): void {
    const { value, selectionStart } = this.input;
    // Quantos dígitos havia antes do cursor: o cursor volta para depois deles.
    const digitsBeforeCaret = onlyDigits(value.slice(0, selectionStart ?? value.length)).length;

    const digits = onlyDigits(value).slice(0, maskMaxDigits(this.appMask()));
    const formatted = formatMask(digits, this.appMask());
    this.input.value = formatted;

    if (selectionStart !== null && document.activeElement === this.input) {
      const caret = caretAfterDigits(formatted, digitsBeforeCaret);
      this.input.setSelectionRange(caret, caret);
    }

    this.onChange(digits);
  }

  onBlur(): void {
    this.input.value = formatMask(this.input.value, this.appMask(), true);
    this.onTouched();
  }
}

/** Posição logo depois do n-ésimo dígito do texto formatado. */
function caretAfterDigits(formatted: string, count: number): number {
  if (count === 0) return 0;
  let seen = 0;
  for (let i = 0; i < formatted.length; i++) {
    if (/\d/.test(formatted[i]) && ++seen === count) return i + 1;
  }
  return formatted.length;
}
