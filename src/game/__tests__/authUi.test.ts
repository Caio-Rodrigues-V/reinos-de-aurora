// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import {
  calcularForcaSenha,
  validarEmailFormato,
} from '../../ui/renderLogin';
import { traduzirErroAuth } from '../../ui/supabase';

describe('Autenticação e validação da tela de login', () => {
  it('traduz erros comuns do Supabase para português', () => {
    expect(traduzirErroAuth('Invalid login credentials')).toBe(
      'E-mail ou senha incorretos.'
    );
    expect(traduzirErroAuth('Email not confirmed')).toBe(
      'Confirme seu e-mail antes de entrar.'
    );
    expect(traduzirErroAuth('User already registered')).toBe(
      'Este e-mail já está cadastrado.'
    );
    expect(traduzirErroAuth('Too many requests')).toContain('Muitas tentativas');
  });

  it('valida formato de e-mail e força da senha', () => {
    expect(validarEmailFormato('heroi@aurora.com')).toBe(true);
    expect(validarEmailFormato('invalido')).toBe(false);

    expect(calcularForcaSenha('1234').rotulo).toBe('Fraca');
    expect(calcularForcaSenha('abcdefgh').rotulo).toBe('Fraca');
    expect(calcularForcaSenha('Abcdefgh').rotulo).toBe('Média');
    expect(calcularForcaSenha('Abcdefg1').rotulo).toBe('Forte');
    expect(calcularForcaSenha('Abcdefg1!@#$').rotulo).toBe('Muito forte');
  });
});
