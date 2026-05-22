/**
 * Authentication input validator module.
 *
 * Validates and sanitizes user-supplied registration and login data
 * before it reaches the service layer. Collects all field errors and
 * throws a single ValidationError so the client receives a complete
 * list of issues in one response.
 */
import { ValidationError, FieldError } from "../errors/app-error";
import { RegisterInput, LoginInput } from "../types";

const NAME_MIN_LENGTH = 1;
const NAME_MAX_LENGTH = 100;
const PASSWORD_MIN_LENGTH = 8;
const PASSWORD_MAX_LENGTH = 128;
// Intentionally simple regex — catches obvious formatting issues without
// rejecting valid but unusual addresses (full RFC 5322 is impractical here)
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.length > 0;
}

function validateEmailFormat(email: string): boolean {
  return EMAIL_REGEX.test(email);
}

/**
 * Validates registration input fields.
 *
 * Trims the name, enforces length constraints, checks email format,
 * and verifies password length. Returns sanitized input on success.
 *
 * @param body - Raw request body (untyped)
 * @returns Validated and trimmed RegisterInput
 * @throws ValidationError with per-field error details
 */
export function validateRegister(body: unknown): RegisterInput {
  const errors: FieldError[] = [];
  const input = body as Record<string, unknown>;

  const rawName = typeof input?.name === "string" ? input.name.trim() : "";
  const rawEmail = typeof input?.email === "string" ? input.email : "";
  const rawPassword = typeof input?.password === "string" ? input.password : "";

  if (!isNonEmptyString(input?.name) || rawName.length < NAME_MIN_LENGTH || rawName.length > NAME_MAX_LENGTH) {
    errors.push({ field: "name", message: "Name must be between 1 and 100 characters and cannot be blank" });
  }

  if (!isNonEmptyString(input?.email)) {
    errors.push({ field: "email", message: "Email is required" });
  } else if (!validateEmailFormat(rawEmail)) {
    errors.push({ field: "email", message: "Email format is invalid" });
  }

  if (!isNonEmptyString(input?.password)) {
    errors.push({ field: "password", message: "Password is required" });
  } else if (rawPassword.length < PASSWORD_MIN_LENGTH || rawPassword.length > PASSWORD_MAX_LENGTH) {
    errors.push({ field: "password", message: `Password must be between ${PASSWORD_MIN_LENGTH} and ${PASSWORD_MAX_LENGTH} characters` });
  }

  if (errors.length > 0) {
    throw new ValidationError("Validation failed", errors);
  }

  return { name: rawName, email: rawEmail, password: rawPassword };
}

/**
 * Validates login input fields.
 *
 * Ensures email and password are present and that the email has a
 * valid format. Does not enforce password length here since the user
 * may have been registered under different rules historically.
 *
 * @param body - Raw request body (untyped)
 * @returns Validated LoginInput
 * @throws ValidationError with per-field error details
 */
export function validateLogin(body: unknown): LoginInput {
  const errors: FieldError[] = [];
  const input = body as Record<string, unknown>;

  const rawEmail = typeof input?.email === "string" ? input.email : "";
  const rawPassword = typeof input?.password === "string" ? input.password : "";

  if (!isNonEmptyString(input?.email)) {
    errors.push({ field: "email", message: "Email is required" });
  } else if (!validateEmailFormat(rawEmail)) {
    errors.push({ field: "email", message: "Email format is invalid" });
  }

  if (!isNonEmptyString(input?.password)) {
    errors.push({ field: "password", message: "Password is required" });
  }

  if (errors.length > 0) {
    throw new ValidationError("Validation failed", errors);
  }

  return { email: rawEmail, password: rawPassword };
}
