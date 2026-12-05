import { describe, expect, it } from 'vitest';
import {
  GROUP_SEP,
  applyMultiplier,
  describeRatio,
  formatNumber,
  formatTyping,
  numberInWords,
  numberToInput,
  parseNumber,
  positionAfterSignificant,
  significantBefore,
} from './parse';

const s = (str: string) => str.replace(/ /g, GROUP_SEP);

describe('parseNumber', () => {
  it('läser vanliga heltal', () => {
    expect(parseNumber('42')).toBe(42);
    expect(parseNumber('  8849 ')).toBe(8849);
    expect(parseNumber('007')).toBe(7);
  });

  it('klarar mellanslag och hårda mellanslag som tusentalsavgränsare', () => {
    expect(parseNumber('384 400')).toBe(384_400);
    expect(parseNumber('1 000 000')).toBe(1_000_000);
    expect(parseNumber(s('13 800 000 000'))).toBe(13_800_000_000);
    expect(parseNumber('1 234')).toBe(1234);
  });

  it('tolkar kommatecken som decimal på svenska', () => {
    expect(parseNumber('1,5')).toBe(1.5);
    expect(parseNumber('0,25')).toBe(0.25);
    expect(parseNumber('12,75')).toBe(12.75);
    expect(parseNumber(',5')).toBe(0.5);
  });

  it('tolkar komma eller punkt följt av exakt tre siffror som tusental', () => {
    expect(parseNumber('1,500')).toBe(1500);
    expect(parseNumber('42.195')).toBe(42195);
    expect(parseNumber('1,234,567')).toBe(1_234_567);
    expect(parseNumber('1.234.567')).toBe(1_234_567);
  });

  it('klarar blandade avgränsare: det som står sist är decimaltecknet', () => {
    expect(parseNumber('1.234,5')).toBe(1234.5);
    expect(parseNumber('1,234.5')).toBe(1234.5);
  });

  it('punkt följt av en eller två siffror är decimal', () => {
    expect(parseNumber('3.5')).toBe(3.5);
    expect(parseNumber('3.14')).toBe(3.14);
  });

  it('förstår ord för stora tal', () => {
    expect(parseNumber('3 miljoner')).toBe(3e6);
    expect(parseNumber('2,5 miljarder')).toBe(2.5e9);
    expect(parseNumber('12k')).toBe(12_000);
    expect(parseNumber('1,5 milj')).toBe(1.5e6);
    expect(parseNumber('7 tusen')).toBe(7000);
  });

  it('läser negativa tal (de behandlas sedan i skadeformeln)', () => {
    expect(parseNumber('-5')).toBe(-5);
    expect(parseNumber('−5')).toBe(-5);
  });

  it('returnerar null för tomt eller ogiltigt', () => {
    expect(parseNumber('')).toBeNull();
    expect(parseNumber('   ')).toBeNull();
    expect(parseNumber('abc')).toBeNull();
    expect(parseNumber('1,2,3')).toBeNull();
    expect(parseNumber(',')).toBeNull();
    expect(parseNumber('1.2.3,4,5')).toBeNull();
  });
});

describe('formatTyping (det som visas medan man skriver)', () => {
  it('lägger in tusentalsavgränsare', () => {
    expect(formatTyping('1234')).toBe(s('1 234'));
    expect(formatTyping('1234567')).toBe(s('1 234 567'));
    expect(formatTyping('123')).toBe('123');
  });

  it('räknar om avgränsarna när man skriver eller raderar', () => {
    expect(formatTyping(s('1 2345'))).toBe(s('12 345'));
    expect(formatTyping(s('1 23'))).toBe('123');
  });

  it('tar bort allt som inte är siffror och behåller ett decimalkomma', () => {
    expect(formatTyping('12a3')).toBe('123');
    expect(formatTyping('1234,56')).toBe(s('1 234,56'));
    expect(formatTyping('1,2,3')).toBe('1,23');
    expect(formatTyping('3.5')).toBe('3,5');
    expect(formatTyping(',5')).toBe('0,5');
  });

  it('tar bort inledande nollor', () => {
    expect(formatTyping('0005')).toBe('5');
    expect(formatTyping('0')).toBe('0');
  });

  it('ger tillbaka samma tal som parseNumber läser', () => {
    for (const raw of ['1', '42195', '384400', '13800000000', '2,5']) {
      expect(parseNumber(formatTyping(raw))).toBe(Number(raw.replace(',', '.')));
    }
  });
});

describe('markörens position', () => {
  it('stannar efter samma siffra när avgränsare läggs till', () => {
    const before = '12345';
    const formatted = formatTyping(before);
    const sig = significantBefore(before, 5);
    expect(positionAfterSignificant(formatted, sig)).toBe(formatted.length);
    expect(positionAfterSignificant(formatted, 2)).toBe(2); // "12| 345"
    expect(positionAfterSignificant(formatted, 3)).toBe(4); // "12 3|45"
  });
});

describe('snabbknapparna', () => {
  it('multiplicerar det som står i fältet', () => {
    expect(applyMultiplier(3, 1e6)).toBe(3e6);
    expect(applyMultiplier(2.5, 1e9)).toBe(2.5e9);
    expect(applyMultiplier(42, 1e3)).toBe(42_000);
  });

  it('kan tryckas flera gånger', () => {
    expect(applyMultiplier(applyMultiplier(5, 1e3), 1e3)).toBe(5e6);
  });

  it('ger multiplikatorn själv när fältet är tomt eller noll', () => {
    expect(applyMultiplier(null, 1e6)).toBe(1e6);
    expect(applyMultiplier(0, 1e3)).toBe(1e3);
  });

  it('visar resultatet med avgränsare i fältet', () => {
    expect(numberToInput(applyMultiplier(parseNumber('3'), 1e9))).toBe(s('3 000 000 000'));
    expect(numberToInput(applyMultiplier(parseNumber('1,5'), 1e6))).toBe(s('1 500 000'));
    expect(parseNumber(numberToInput(2.5e9))).toBe(2.5e9);
  });

  it('har ett tak så att talet inte blir orimligt', () => {
    expect(applyMultiplier(1e12, 1e9)).toBe(1e15);
  });
});

describe('formatering för visning', () => {
  it('formaterar tal på svenska', () => {
    expect(formatNumber(384400)).toBe(s('384 400'));
    expect(formatNumber(1.5)).toBe('1,5');
    expect(formatNumber(13_800_000_000)).toBe(s('13 800 000 000'));
  });

  it('skriver stora tal i ord', () => {
    expect(numberInWords(13_800_000_000)).toBe('13,8 miljarder');
    expect(numberInWords(1_000_000)).toBe('1 miljon');
    expect(numberInWords(2_400_000)).toBe('2,4 miljoner');
    expect(numberInWords(999_999)).toBeNull();
  });

  it('beskriver hur många gånger fel', () => {
    expect(describeRatio(2.3)).toEqual({ factor: '2,3×', direction: 'för högt' });
    expect(describeRatio(1 / 2.3)).toEqual({ factor: '2,3×', direction: 'för lågt' });
    expect(describeRatio(250)?.factor).toBe('250×');
    expect(describeRatio(96_153_846)?.factor).toBe(`över ${s('1 000')}×`);
    expect(describeRatio(null)).toBeNull();
  });
});
