import { Directive, ElementRef, forwardRef, inject } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { formatMoneyInput, moneyFromDigits } from '../utils/masks';

/**
 * Máscara de valor em reais. Os dígitos entram pelos centavos: digitar
 * "1" mostra "0,01", "10" mostra "0,10", "1000" mostra "10,00". O campo
 * mostra "1.234,56"; o form control guarda o número (1234.56), ou null
 * se o campo ficar vazio.
 *
 *   <input matInput formControlName="amount" appMoneyMask />
 */
@Directive({
  selector: 'input[appMoneyMask]',
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => MoneyMaskDirective), multi: true },
  ],
  host: {
    type: 'text',
    inputmode: 'numeric',
    autocomplete: 'off',
    class: 'money-input',
    '(input)': 'onInput()',
    '(focus)': 'moveCaretToEnd()',
    '(click)': 'moveCaretToEnd()',
    '(blur)': 'onTouched()',
  },
})
export class MoneyMaskDirective implements ControlValueAccessor {
  private readonly input: HTMLInputElement = inject(ElementRef).nativeElement;
  private onChange: (value: number | null) => void = () => {};
  onTouched: () => void = () => {};

  writeValue(value: unknown): void {
    const amount = value === null || value === undefined || value === '' ? null : Number(value);
    this.input.value = formatMoneyInput(amount);
  }

  registerOnChange(fn: (value: number | null) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean): void {
    this.input.disabled = disabled;
  }

  onInput(): void {
    const amount = moneyFromDigits(this.input.value);
    this.input.value = formatMoneyInput(amount);
    this.moveCaretToEnd();
    this.onChange(amount);
  }

  /** Os dígitos sempre entram pela direita: o cursor fica no fim. */
  moveCaretToEnd(): void {
    if (document.activeElement !== this.input) return;
    const end = this.input.value.length;
    this.input.setSelectionRange(end, end);
  }
}
