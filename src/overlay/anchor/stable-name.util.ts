const GENERATED_ID_PREFIX =
  /^(mantine|radix|headlessui|react-aria|rc[-_]|downshift|mui|chakra|ember|ui-id)/i;
const FRAMEWORK_CLASS_PREFIX = /^(css-|sc-|jsx-|svelte-|astro-)/;
const MANTINE_UTILITY_CLASS = /^m_[a-z0-9]+$/i;
const CSS_MODULE_NUMBERED = /^_.+_[a-z0-9]{4,}_\d+$/i;
const PLAIN_WORD_WITH_NUMBER = /^[a-z]+\d{1,2}$/i;

/** A short mixed letters-and-digits token looks like a generated hash. */
function looksHashed(token: string): boolean {
  return token.length >= 5 && /\d/.test(token) && /[a-z]/i.test(token);
}

/** False for ids produced by frameworks (React useId, Mantine, Radix) and for hashes or long numbers. */
export function isStableId(id: string): boolean {
  if (id === '') return false;
  if (/[:«»]/.test(id) || id.startsWith('_r_')) return false;
  if (GENERATED_ID_PREFIX.test(id)) return false;
  if (/^\d/.test(id) || /\d{5,}/.test(id)) return false;
  if (/^(?=.*\d)[a-f0-9]{8,}$/i.test(id)) return false;
  return true;
}

/**
 * False for classes generated at build time (CSS-module hashes, emotion, styled-components, styled-jsx,
 * Mantine utility classes) and for ones that would need escaping in a selector (Tailwind variants).
 */
export function isStableClass(name: string): boolean {
  if (name === '' || /^\d/.test(name) || /[^A-Za-z0-9_-]/.test(name)) return false;
  if (FRAMEWORK_CLASS_PREFIX.test(name) || MANTINE_UTILITY_CLASS.test(name)) return false;
  if (CSS_MODULE_NUMBERED.test(name)) return false;
  const tokens = name.split('_').filter(Boolean);
  const last = tokens[tokens.length - 1] ?? '';
  if (tokens.length >= 2 && looksHashed(last)) return false;
  if (
    !/[-_]/.test(name) &&
    name.length >= 6 &&
    looksHashed(name) &&
    !PLAIN_WORD_WITH_NUMBER.test(name)
  ) {
    return false;
  }
  return true;
}
