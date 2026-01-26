// Английский алфавит (нижний регистр)
export const englishAlphabet = Array.from({ length: 26 }, (_, i) => String.fromCharCode(97 + i));
// ['a', 'b', 'c', ..., 'z']

// Русский алфавит (нижний регистр)
export const russianAlphabet = Array.from({ length: 32 }, (_, i) => String.fromCharCode(1072 + i));
// ['а', 'б', 'в', ..., 'я']

// Если нужны верхний регистр, добавьте:
export const englishAlphabetUpper = englishAlphabet.map((letter) => letter.toUpperCase());
export const russianAlphabetUpper = russianAlphabet.map((letter) => letter.toUpperCase());
