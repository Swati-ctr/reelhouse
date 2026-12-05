export function isPositiveInteger(value) {
  const number = Number(value);
  return Number.isInteger(number) && number >= 1;
}

export function isValidVote(value) {
  return value === 1 || value === -1;
}
