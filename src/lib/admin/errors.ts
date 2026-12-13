/** Validation failures that need a message tied to a specific form field. */
export class AdminInputError extends Error {
  field?: string;

  constructor(message: string, field?: string) {
    super(message);
    this.name = "AdminInputError";
    this.field = field;
  }
}
