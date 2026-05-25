export function obfuscateEmail(email: string): string {
  const emailSplit = email.split('@');
  let maxLen = 2;

  if (emailSplit[0].length < 2) {
    maxLen = emailSplit[0].length;
  }

  return `${emailSplit[0].substring(0, maxLen)}*@${emailSplit[1]}`;
}
