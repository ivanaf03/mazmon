export const NICKNAME_LENGTH = Object.freeze({ min: 2, max: 12 });

const ALLOWED = /^[\p{Script=Latin}0-9 _-]$/u;
const REPEATED_SPACES = / +/g;

export function isNicknameCharacter(character) {
  return ALLOWED.test(character);
}

export function cleanNickname(value) {
  return value.trim().replace(REPEATED_SPACES, ' ');
}

export function isNicknameValid(nickname) {
  return nickname.length >= NICKNAME_LENGTH.min && nickname.length <= NICKNAME_LENGTH.max;
}
