
export const ENCRYPTED_ICON = '🔐';
// Inline v3 markers. Earlier marker variants (no letter, α, β) are not supported.
export const _PREFIX_C = '%%🔐γ ';
export const _PREFIX_C_VISIBLE = '🔐γ ';

export const _PREFIX_ENCODE_DEFAULT = _PREFIX_C;
export const _PREFIX_ENCODE_DEFAULT_VISIBLE = _PREFIX_C_VISIBLE;

// Should be listed by evaluation priority
export const _PREFIXES = [
	_PREFIX_C,
	_PREFIX_C_VISIBLE,
];

export const _SUFFIX_WITH_COMMENT = ' 🔐%%';
export const _SUFFIX_NO_COMMENT = ' 🔐';

// Should be listed by evaluation priority
export const _SUFFIXES = [
	_SUFFIX_WITH_COMMENT,
	_SUFFIX_NO_COMMENT
]

export const _HINT = '💡';
