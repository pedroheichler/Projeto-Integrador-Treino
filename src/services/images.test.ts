import { describe, expect, it } from 'vitest';
import { fitWithin } from './images';

describe('tamanho da imagem reduzida', () => {
  it('mantém a proporção quando a largura passa do limite', () => {
    expect(fitWithin(4000, 3000, 1000)).toEqual({ width: 1000, height: 750 });
  });

  it('mantém a proporção quando a altura passa do limite (foto em pé)', () => {
    expect(fitWithin(3000, 4000, 1000)).toEqual({ width: 750, height: 1000 });
  });

  it('não aumenta a imagem que já cabe', () => {
    expect(fitWithin(640, 480, 1000)).toEqual({ width: 640, height: 480 });
  });
});
