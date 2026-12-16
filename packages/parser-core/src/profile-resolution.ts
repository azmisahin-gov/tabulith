import type { FileFormat } from "@tabulith/record-schema";
import type { OperatorProfile, ProfileResolver } from "./types.js";

function supportsFormat(profile: OperatorProfile, format: FileFormat): boolean {
  const tested = profile.testedFormats ?? [];
  return tested.length === 0 || tested.includes(format);
}

/**
 * Arşiv üyeleri gibi iç içe birimler için biçim bazlı profil çözümü.
 *
 * Çözüm sırası: tercih edilen profil üyeyi destekliyorsa o; değilse üyeyi destekleyen
 * tek profil; birden fazla aday varsa `null` (belirsizlik üst profile bırakılır).
 * Hiçbir profil desteklemiyorsa yine `null` döner ve üst profil kullanılır.
 */
export function createFormatProfileResolver(
  profiles: readonly OperatorProfile[],
  preferredId?: string | null,
): ProfileResolver {
  return (input) => {
    const candidates = profiles.filter((profile) => supportsFormat(profile, input.format));
    if (candidates.length === 0) return null;
    const preferred = preferredId
      ? candidates.find((profile) => profile.id === preferredId)
      : undefined;
    if (preferred) return preferred;
    if (candidates.length === 1) return candidates[0] ?? null;
    return null;
  };
}
