import { it, expect } from 'vitest';

/*
  O texto dos números do C# em pt-BR, conferido contra o que o `dotnet` 8
  escreveu — a medida, e não a lembrança: a notação científica do double a
  partir do expoente 17, a do float a partir do 9, o empate exato no `F2`
  indo para o par, o decimal guardando a escala, e o `double.Parse("3.5")`
  que lê 35 porque o ponto é separador de milhar.
*/
import { textoDeDouble, formatarNumero, Dec, lerReal, arredondarCasas } from './csharpValores';
it('o double e o float escrevem os algarismos mais curtos, com vírgula', () => {
  const casos: [number, string][] = [[3.5, '3,5'], [0.1 + 0.2, '0,30000000000000004'], [1e20, '1E+20'], [10 / 3, '3,3333333333333335'], [1e16, '10000000000000000'], [1e17, '1E+17'], [1.2345678901234567e19, '1,2345678901234567E+19'], [0.0001, '0,0001'], [9.99e-5, '9,99E-05'], [5e-324, '5E-324'], [1.7976931348623157e308, '1,7976931348623157E+308'], [-0, '-0'], [100, '100']];
  for (const [x, s] of casos) expect(textoDeDouble(x), String(x)).toBe(s);
  expect(textoDeDouble(Math.fround(0.1), true)).toBe('0,1');
  expect(textoDeDouble(Math.fround(Math.fround(0.1) * 3), true)).toBe('0,3');
  expect(textoDeDouble(Math.fround(1 / 3), true)).toBe('0,33333334');
  expect(textoDeDouble(Math.fround(1e9), true)).toBe('1E+09');
  expect(textoDeDouble(Math.fround(123456789), true)).toBe('123456790');
  expect(textoDeDouble(Math.fround(0.1))).toBe('0,10000000149011612');
});
it('os formatos padrão e personalizados', () => {
  expect(formatarNumero(3.14159, 'F2', false)).toBe('3,14');
  expect(formatarNumero(1234.5, 'N', false)).toBe('1.234,500');
  expect(formatarNumero(1234.5, 'N0', false)).toBe('1.234');
  expect(formatarNumero(0.256, 'P', false)).toBe('25,600%');
  expect(formatarNumero(0.256, 'P1', false)).toBe('25,6%');
  expect(formatarNumero(42, 'D5', true)).toBe('00042');
  expect(formatarNumero(1234.5, 'C', false)).toBe('R$ 1.234,50');
  expect(formatarNumero(-1234.5, 'C', false)).toBe('-R$ 1.234,50');
  expect(formatarNumero(1234.5, 'E2', false)).toBe('1,23E+003');
  expect(formatarNumero(255, 'X', true)).toBe('FF');
  expect(formatarNumero(3.14159, '0.00', false)).toBe('3,14');
  expect(formatarNumero(2.675, 'F2', false)).toBe('2,67');
  expect(formatarNumero(1.005, 'F2', false)).toBe('1,00');
  expect(formatarNumero(0.125, 'F2', false)).toBe('0,12');
  expect(formatarNumero(2.5, 'F0', false)).toBe('2');
  expect(formatarNumero(3.5, 'F0', false)).toBe('4');
  expect(formatarNumero(-2.5, 'F0', false)).toBe('-2');
  expect(formatarNumero(1.45, 'F1', false)).toBe('1,4');
  expect(formatarNumero(Dec.de('10.50'), 'C', false)).toBe('R$ 10,50');
});
it('o decimal guarda a escala e divide até 28 algarismos', () => {
  expect(Dec.de(1).dividido(Dec.de(3)).texto()).toBe('0,3333333333333333333333333333');
  expect(Dec.de(10).dividido(Dec.de(4)).texto()).toBe('2,5');
  expect(Dec.de('2.50').mais(Dec.de('1.5')).texto()).toBe('4,00');
  expect(Dec.de('1.10').vezes(Dec.de(2)).texto()).toBe('2,20');
  expect(Dec.de('0.1').mais(Dec.de('0.2')).texto()).toBe('0,3');
  expect(Dec.de('10.50').texto()).toBe('10,50');
  expect(Dec.de('10.50').vezes(Dec.de(3)).texto()).toBe('31,50');
  expect(Dec.de('10.50').dividido(Dec.de(3)).texto()).toBe('3,50');
});
it('ler número em pt-BR e o Math.Round', () => {
  expect(lerReal('3.5')).toBe(35);
  expect(lerReal('3,5')).toBe(3.5);
  expect(arredondarCasas(2.675, 2)).toBe(2.68);
  expect(arredondarCasas(1.005, 2)).toBe(1);
  expect(arredondarCasas(0.125, 2)).toBe(0.12);
});
