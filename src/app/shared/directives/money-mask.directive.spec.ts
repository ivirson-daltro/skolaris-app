import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { formatMoneyInput, moneyFromDigits } from '../utils/masks';
import { MoneyMaskDirective } from './money-mask.directive';

describe('moneyFromDigits / formatMoneyInput', () => {
  it('os dígitos entram pelos centavos', () => {
    expect(moneyFromDigits('1')).toBe(0.01);
    expect(moneyFromDigits('10')).toBe(0.1);
    expect(moneyFromDigits('100')).toBe(1);
    expect(moneyFromDigits('123456')).toBe(1234.56);
  });

  it('ignora pontuação e zeros à esquerda; vazio é null', () => {
    expect(moneyFromDigits('1.234,56')).toBe(1234.56);
    expect(moneyFromDigits('0,015')).toBe(0.15);
    expect(moneyFromDigits('')).toBeNull();
    expect(moneyFromDigits('0,00')).toBeNull();
  });

  it('formata em reais', () => {
    expect(formatMoneyInput(0.01)).toBe('0,01');
    expect(formatMoneyInput(1234.5)).toBe('1.234,50');
    expect(formatMoneyInput(null)).toBe('');
  });
});

@Component({
  imports: [ReactiveFormsModule, MoneyMaskDirective],
  template: `<input [formControl]="control" appMoneyMask />`,
})
class HostComponent {
  control = new FormControl<number | null>(450);
}

describe('MoneyMaskDirective', () => {
  function setup() {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    const input: HTMLInputElement = fixture.nativeElement.querySelector('input');
    return { fixture, input, control: fixture.componentInstance.control };
  }

  function type(input: HTMLInputElement, value: string) {
    input.value = value;
    input.dispatchEvent(new Event('input'));
  }

  it('mostra o valor inicial formatado', () => {
    const { input } = setup();
    expect(input.value).toBe('450,00');
    expect(input.type).toBe('text');
  });

  it('digitar desloca os dígitos a partir dos centavos', () => {
    const { input, control } = setup();
    type(input, '1');
    expect(input.value).toBe('0,01');
    expect(control.value).toBe(0.01);
    type(input, '0,011');
    expect(input.value).toBe('0,11');
    type(input, '0,110');
    expect(input.value).toBe('1,10');
    expect(control.value).toBe(1.1);
  });

  it('apagar tudo deixa o controle vazio', () => {
    const { input, control } = setup();
    type(input, '');
    expect(input.value).toBe('');
    expect(control.value).toBeNull();
  });

  it('acompanha setValue do formulário', () => {
    const { input, control } = setup();
    control.setValue(3200);
    expect(input.value).toBe('3.200,00');
  });
});
