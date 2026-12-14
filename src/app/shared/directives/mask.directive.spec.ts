import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { formatMask } from '../utils/masks';
import { MaskDirective } from './mask.directive';

describe('formatMask', () => {
  it('formata CPF, CNPJ, telefone e CEP', () => {
    expect(formatMask('12345678901', 'cpf')).toBe('123.456.789-01');
    expect(formatMask('12345678000199', 'cnpj')).toBe('12.345.678/0001-99');
    expect(formatMask('11987654321', 'phone')).toBe('(11) 9 8765-4321');
    expect(formatMask('12345678', 'cep')).toBe('12345-678');
  });

  it('formata enquanto digita, sem pontuação sobrando no fim', () => {
    expect(formatMask('123', 'cpf')).toBe('123');
    expect(formatMask('1234', 'cpf')).toBe('123.4');
    expect(formatMask('1', 'phone')).toBe('(1');
    expect(formatMask('119', 'phone')).toBe('(11) 9');
    expect(formatMask('', 'cep')).toBe('');
  });

  it('ignora o que não é dígito e corta o excesso', () => {
    expect(formatMask('123.456.789-0199', 'cpf')).toBe('123.456.789-01');
    expect(formatMask('abc12345-678', 'cep')).toBe('12345-678');
    expect(formatMask(null, 'cpf')).toBe('');
  });

  it('telefone fixo completo usa (00) 0000-0000', () => {
    expect(formatMask('1133334444', 'phone', true)).toBe('(11) 3333-4444');
    expect(formatMask('11987654321', 'phone', true)).toBe('(11) 9 8765-4321');
  });
});

@Component({
  imports: [ReactiveFormsModule, MaskDirective],
  template: `<input [formControl]="control" appMask="cpf" />`,
})
class HostComponent {
  control = new FormControl('12345678901');
}

describe('MaskDirective', () => {
  it('mostra formatado e guarda só os dígitos', () => {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    const input: HTMLInputElement = fixture.nativeElement.querySelector('input');

    expect(input.value).toBe('123.456.789-01');

    input.value = '98765432100';
    input.dispatchEvent(new Event('input'));

    expect(input.value).toBe('987.654.321-00');
    expect(fixture.componentInstance.control.value).toBe('98765432100');
  });
});
