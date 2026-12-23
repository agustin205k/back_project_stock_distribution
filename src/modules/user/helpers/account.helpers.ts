const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(email: string): boolean {
  return email.length <= 100 && EMAIL.test(email);
}

export function isValidPassword(password: string): boolean {
  return (
    password.length >= 8 &&
    password.length <= 20 &&
    /[A-Z]/.test(password) &&
    /[a-z]/.test(password) &&
    /\d/.test(password)
  );
}

const USERNAME = /^[a-z0-9][a-z0-9._-]{2,29}$/;

export function isValidUsername(username: string): boolean {
  return USERNAME.test(username);
}

export function employeeEmail(username: string): string {
  return `${username}@reparto.invalid`;
}
