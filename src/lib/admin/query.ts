export type AdminSearchParams = Record<
  string,
  string | string[] | undefined
>;

export function readParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) {
    return value[0]?.trim() ?? "";
  }

  return value?.trim() ?? "";
}

export function readPage(value: string | string[] | undefined): number {
  const page = Number(readParam(value));
  return Number.isFinite(page) && page >= 1 ? Math.floor(page) : 1;
}
