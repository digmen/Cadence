import en from './en.json';
import ru from './ru.json';

function keyPaths(obj: unknown, prefix = ''): string[] {
  if (obj && typeof obj === 'object') {
    return Object.entries(obj as Record<string, unknown>).flatMap(([k, v]) =>
      keyPaths(v, prefix ? `${prefix}.${k}` : k),
    );
  }
  return [prefix];
}

describe('i18n message catalogs', () => {
  it('en and ru have identical key sets', () => {
    const enKeys = keyPaths(en).sort();
    const ruKeys = keyPaths(ru).sort();
    expect(ruKeys).toEqual(enKeys);
  });
});
