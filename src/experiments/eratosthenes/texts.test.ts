/**
 * Tests for Eratosthenes localized label data.
 * Verifies every entry has non-empty English and Vietnamese text with matching placeholders.
 */
import { describe, expect, it } from 'vitest';
import { ERA_TEXTS } from './texts';

function placeholders(text: string): string[] {
  return [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1] ?? '').sort();
}

describe('ERA_TEXTS', () => {
  it('has non-empty en and vi text with matching placeholders for every key', () => {
    for (const [key, value] of Object.entries(ERA_TEXTS)) {
      expect(value.en.trim().length, `${key}.en`).toBeGreaterThan(0);
      expect(value.vi.trim().length, `${key}.vi`).toBeGreaterThan(0);
      expect(placeholders(value.vi), `${key} placeholders`).toEqual(placeholders(value.en));
    }
  });

  it('keeps the exact Vietnamese strings from the plan', () => {
    expect(ERA_TEXTS.title.vi).toBe('Eratosthenes đo Trái Đất');
    expect(ERA_TEXTS.promptStart.vi).toBe('Kéo mặt trời tới khi nắng chiếu thẳng xuống giếng');
    expect(ERA_TEXTS.promptNoon.vi).toBe('Giếng không còn bóng, mà ở Alexandria vẫn còn!');
    expect(ERA_TEXTS.promptResult.vi).toBe('{distance} × {slices} {equals} 250.000 stadion quanh Trái Đất');
    expect(ERA_TEXTS.range.vi).toBe('Khoảng 39.000–46.000 km. Không ai biết chắc 1 stadion dài bao nhiêu.');
    expect(ERA_TEXTS.flatTwo.vi).toBe('Trái Đất phẳng cũng có hai bóng như thế. Thử thêm thành phố thứ ba.');
    expect(ERA_TEXTS.flatThree.vi).toBe('Trái Đất phẳng đoán {flat}°. Bóng thật là {real}°, vì mặt đất cong.');
    expect(ERA_TEXTS.thirdRound.vi).toBe('Nó nghiêng {angle}° vì cách Syene 1/10 vòng Trái Đất.');
    expect(ERA_TEXTS.scale.vi).toBe('Góc là đúng thật. Kích thước thì không: Trái Đất được vẽ nhỏ hơn thật rất nhiều.');
    expect(ERA_TEXTS.gap.vi).toBe('Lược bớt {value} stadion');
  });
});
