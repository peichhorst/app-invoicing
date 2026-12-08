export function parseWebsiteSearchKeywords(input: string | string[] | undefined) {
  const values = Array.isArray(input) ? input : input ? input.split(/[\n,]/) : [];
  return Array.from(
    new Set(
      values
        .map((value) => value.trim())
        .filter(Boolean),
    ),
  );
}
