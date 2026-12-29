import { ShippingZone } from "../types";

export interface SpanishProvinceInfo {
  prefix: string;
  name: string;
  aliases: string[];
  defaultZoneCode:
    | "es_peninsula"
    | "es_baleares"
    | "es_canarias"
    | "es_ceuta"
    | "es_melilla";
}

export const SPANISH_PROVINCES_BY_PREFIX: Record<string, SpanishProvinceInfo> = {
  "01": { prefix: "01", name: "Álava", aliases: ["alava", "araba"], defaultZoneCode: "es_peninsula" },
  "02": { prefix: "02", name: "Albacete", aliases: ["albacete"], defaultZoneCode: "es_peninsula" },
  "03": { prefix: "03", name: "Alicante", aliases: ["alicante", "alacant"], defaultZoneCode: "es_peninsula" },
  "04": { prefix: "04", name: "Almería", aliases: ["almeria"], defaultZoneCode: "es_peninsula" },
  "05": { prefix: "05", name: "Ávila", aliases: ["avila"], defaultZoneCode: "es_peninsula" },
  "06": { prefix: "06", name: "Badajoz", aliases: ["badajoz"], defaultZoneCode: "es_peninsula" },
  "07": { prefix: "07", name: "Illes Balears", aliases: ["illes balears", "islas baleares", "baleares", "mallorca", "menorca", "ibiza", "formentera"], defaultZoneCode: "es_baleares" },
  "08": { prefix: "08", name: "Barcelona", aliases: ["barcelona"], defaultZoneCode: "es_peninsula" },
  "09": { prefix: "09", name: "Burgos", aliases: ["burgos"], defaultZoneCode: "es_peninsula" },
  "10": { prefix: "10", name: "Cáceres", aliases: ["caceres"], defaultZoneCode: "es_peninsula" },
  "11": { prefix: "11", name: "Cádiz", aliases: ["cadiz"], defaultZoneCode: "es_peninsula" },
  "12": { prefix: "12", name: "Castellón", aliases: ["castellon", "castello"], defaultZoneCode: "es_peninsula" },
  "13": { prefix: "13", name: "Ciudad Real", aliases: ["ciudad real"], defaultZoneCode: "es_peninsula" },
  "14": { prefix: "14", name: "Córdoba", aliases: ["cordoba"], defaultZoneCode: "es_peninsula" },
  "15": { prefix: "15", name: "A Coruña", aliases: ["a coruna", "la coruna", "coruna"], defaultZoneCode: "es_peninsula" },
  "16": { prefix: "16", name: "Cuenca", aliases: ["cuenca"], defaultZoneCode: "es_peninsula" },
  "17": { prefix: "17", name: "Girona", aliases: ["girona", "gerona"], defaultZoneCode: "es_peninsula" },
  "18": { prefix: "18", name: "Granada", aliases: ["granada"], defaultZoneCode: "es_peninsula" },
  "19": { prefix: "19", name: "Guadalajara", aliases: ["guadalajara"], defaultZoneCode: "es_peninsula" },
  "20": { prefix: "20", name: "Gipuzkoa", aliases: ["gipuzkoa", "guipuzcoa"], defaultZoneCode: "es_peninsula" },
  "21": { prefix: "21", name: "Huelva", aliases: ["huelva"], defaultZoneCode: "es_peninsula" },
  "22": { prefix: "22", name: "Huesca", aliases: ["huesca"], defaultZoneCode: "es_peninsula" },
  "23": { prefix: "23", name: "Jaén", aliases: ["jaen"], defaultZoneCode: "es_peninsula" },
  "24": { prefix: "24", name: "León", aliases: ["leon"], defaultZoneCode: "es_peninsula" },
  "25": { prefix: "25", name: "Lleida", aliases: ["lleida", "lerida"], defaultZoneCode: "es_peninsula" },
  "26": { prefix: "26", name: "La Rioja", aliases: ["la rioja", "rioja"], defaultZoneCode: "es_peninsula" },
  "27": { prefix: "27", name: "Lugo", aliases: ["lugo"], defaultZoneCode: "es_peninsula" },
  "28": { prefix: "28", name: "Madrid", aliases: ["madrid"], defaultZoneCode: "es_peninsula" },
  "29": { prefix: "29", name: "Málaga", aliases: ["malaga"], defaultZoneCode: "es_peninsula" },
  "30": { prefix: "30", name: "Murcia", aliases: ["murcia"], defaultZoneCode: "es_peninsula" },
  "31": { prefix: "31", name: "Navarra", aliases: ["navarra", "nafarroa"], defaultZoneCode: "es_peninsula" },
  "32": { prefix: "32", name: "Ourense", aliases: ["ourense", "orense"], defaultZoneCode: "es_peninsula" },
  "33": { prefix: "33", name: "Asturias", aliases: ["asturias"], defaultZoneCode: "es_peninsula" },
  "34": { prefix: "34", name: "Palencia", aliases: ["palencia"], defaultZoneCode: "es_peninsula" },
  "35": { prefix: "35", name: "Las Palmas", aliases: ["las palmas", "gran canaria", "lanzarote", "fuerteventura"], defaultZoneCode: "es_canarias" },
  "36": { prefix: "36", name: "Pontevedra", aliases: ["pontevedra"], defaultZoneCode: "es_peninsula" },
  "37": { prefix: "37", name: "Salamanca", aliases: ["salamanca"], defaultZoneCode: "es_peninsula" },
  "38": { prefix: "38", name: "Santa Cruz de Tenerife", aliases: ["santa cruz de tenerife", "tenerife", "la palma", "la gomera", "el hierro"], defaultZoneCode: "es_canarias" },
  "39": { prefix: "39", name: "Cantabria", aliases: ["cantabria"], defaultZoneCode: "es_peninsula" },
  "40": { prefix: "40", name: "Segovia", aliases: ["segovia"], defaultZoneCode: "es_peninsula" },
  "41": { prefix: "41", name: "Sevilla", aliases: ["sevilla"], defaultZoneCode: "es_peninsula" },
  "42": { prefix: "42", name: "Soria", aliases: ["soria"], defaultZoneCode: "es_peninsula" },
  "43": { prefix: "43", name: "Tarragona", aliases: ["tarragona"], defaultZoneCode: "es_peninsula" },
  "44": { prefix: "44", name: "Teruel", aliases: ["teruel"], defaultZoneCode: "es_peninsula" },
  "45": { prefix: "45", name: "Toledo", aliases: ["toledo"], defaultZoneCode: "es_peninsula" },
  "46": { prefix: "46", name: "Valencia", aliases: ["valencia"], defaultZoneCode: "es_peninsula" },
  "47": { prefix: "47", name: "Valladolid", aliases: ["valladolid"], defaultZoneCode: "es_peninsula" },
  "48": { prefix: "48", name: "Bizkaia", aliases: ["bizkaia", "vizcaya", "bilbao"], defaultZoneCode: "es_peninsula" },
  "49": { prefix: "49", name: "Zamora", aliases: ["zamora"], defaultZoneCode: "es_peninsula" },
  "50": { prefix: "50", name: "Zaragoza", aliases: ["zaragoza"], defaultZoneCode: "es_peninsula" },
  "51": { prefix: "51", name: "Ceuta", aliases: ["ceuta"], defaultZoneCode: "es_ceuta" },
  "52": { prefix: "52", name: "Melilla", aliases: ["melilla"], defaultZoneCode: "es_melilla" },
};

export const SPANISH_PROVINCE_LIST: SpanishProvinceInfo[] = Object.values(
  SPANISH_PROVINCES_BY_PREFIX
).sort((a, b) => a.name.localeCompare(b.name, "es"));

export const SUPPORTED_COUNTRIES = [
  { code: "ES", name: "España" },
  { code: "PT", name: "Portugal" },
  { code: "FR", name: "Francia" },
  { code: "DE", name: "Alemania" },
  { code: "IT", name: "Italia" },
  { code: "GB", name: "Reino Unido" },
  { code: "US", name: "Estados Unidos" },
  { code: "INT", name: "Otro país (Internacional)" },
] as const;

export function normalizeGeoText(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export function lookupSpanishProvinceByPostalCode(
  postalCode: string
): SpanishProvinceInfo | null {
  const clean = postalCode.trim();
  if (!/^(0[1-9]|[1-4][0-9]|5[0-2])\d{3}$/.test(clean)) {
    return null;
  }
  const prefix = clean.slice(0, 2);
  return SPANISH_PROVINCES_BY_PREFIX[prefix] ?? null;
}

export type DestinationValidationReason =
  | "OK"
  | "MISSING_POSTAL_CODE"
  | "INVALID_POSTAL_CODE"
  | "PROVINCE_MISMATCH"
  | "ZONE_NOT_CONFIGURED"
  | "ZONE_DISABLED";

export interface DestinationValidationResult {
  valid: boolean;
  reasonCode: DestinationValidationReason;
  message: string;
  countryCode: string;
  countryName: string;
  normalizedPostalCode: string;
  expectedProvince?: string;
  zone?: ShippingZone;
}

export function validateAndResolveDestination(params: {
  countryCode?: string;
  postalCode?: string;
  province?: string;
  zones: ShippingZone[];
}): DestinationValidationResult {
  const countryCode = (params.countryCode || "ES").trim().toUpperCase();
  const countryEntry = SUPPORTED_COUNTRIES.find((c) => c.code === countryCode);
  const countryName = countryEntry?.name || countryCode;
  const rawPostal = (params.postalCode || "").trim();

  if (!rawPostal) {
    return {
      valid: false,
      reasonCode: "MISSING_POSTAL_CODE",
      message: "Introduce tu código postal para calcular el envío.",
      countryCode,
      countryName,
      normalizedPostalCode: "",
    };
  }

  // International destination (non-ES)
  if (countryCode !== "ES") {
    if (!/^[A-Za-z0-9\-\s]{3,12}$/.test(rawPostal)) {
      return {
        valid: false,
        reasonCode: "INVALID_POSTAL_CODE",
        message: "El formato del código postal internacional no es válido.",
        countryCode,
        countryName,
        normalizedPostalCode: rawPostal,
      };
    }

    const intlZone =
      params.zones.find((z) =>
        z.country_codes.some((c) => c.toUpperCase() === countryCode)
      ) ||
      params.zones.find(
        (z) => z.country_codes.includes("*") || z.code === "international"
      );

    if (!intlZone) {
      return {
        valid: false,
        reasonCode: "ZONE_NOT_CONFIGURED",
        message: `Actualmente no realizamos envíos a ${countryName}.`,
        countryCode,
        countryName,
        normalizedPostalCode: rawPostal.toUpperCase(),
      };
    }

    if (!intlZone.enabled) {
      return {
        valid: false,
        reasonCode: "ZONE_DISABLED",
        message:
          intlZone.blocked_message ||
          `Actualmente los envíos internacionales (${countryName}) no están habilitados.`,
        countryCode,
        countryName,
        normalizedPostalCode: rawPostal.toUpperCase(),
        zone: intlZone,
      };
    }

    return {
      valid: true,
      reasonCode: "OK",
      message: "",
      countryCode,
      countryName,
      normalizedPostalCode: rawPostal.toUpperCase(),
      zone: intlZone,
    };
  }

  // Spanish destination (ES) - strictly 5 digits 01000..52999
  if (!/^(0[1-9]|[1-4][0-9]|5[0-2])\d{3}$/.test(rawPostal)) {
    return {
      valid: false,
      reasonCode: "INVALID_POSTAL_CODE",
      message:
        "Introduce un código postal español válido de 5 dígitos (entre 01000 y 52999).",
      countryCode,
      countryName,
      normalizedPostalCode: rawPostal,
    };
  }

  const prefix = rawPostal.slice(0, 2);
  const provinceInfo = SPANISH_PROVINCES_BY_PREFIX[prefix];
  if (!provinceInfo) {
    return {
      valid: false,
      reasonCode: "INVALID_POSTAL_CODE",
      message: `El código postal ${rawPostal} no corresponde a ninguna provincia española válida.`,
      countryCode,
      countryName,
      normalizedPostalCode: rawPostal,
    };
  }

  // Check coherence between postal code prefix and selected/entered province
  const inputProvince = (params.province || "").trim();
  if (inputProvince) {
    const normProv = normalizeGeoText(inputProvince);
    const matchesCanonical =
      normProv === normalizeGeoText(provinceInfo.name) ||
      provinceInfo.aliases.some(
        (alias) => normalizeGeoText(alias) === normProv
      );

    if (!matchesCanonical) {
      return {
        valid: false,
        reasonCode: "PROVINCE_MISMATCH",
        message: `El código postal ${rawPostal} corresponde a ${provinceInfo.name}, pero has seleccionado ${inputProvince}. Corrige el código postal o la provincia.`,
        countryCode,
        countryName,
        normalizedPostalCode: rawPostal,
        expectedProvince: provinceInfo.name,
      };
    }
  }

  // Resolve matching zone configured in DB
  const matchedZone =
    params.zones.find(
      (z) =>
        z.country_codes.map((c) => c.toUpperCase()).includes("ES") &&
        z.postal_prefixes.includes(prefix)
    ) || params.zones.find((z) => z.code === provinceInfo.defaultZoneCode);

  if (!matchedZone) {
    return {
      valid: false,
      reasonCode: "ZONE_NOT_CONFIGURED",
      message: `No existe una zona de envío habilitada para ${provinceInfo.name} (${rawPostal}).`,
      countryCode,
      countryName,
      normalizedPostalCode: rawPostal,
      expectedProvince: provinceInfo.name,
    };
  }

  if (!matchedZone.enabled) {
    return {
      valid: false,
      reasonCode: "ZONE_DISABLED",
      message:
        matchedZone.blocked_message ||
        `Actualmente los envíos a ${matchedZone.name} (${provinceInfo.name}) no están habilitados.`,
      countryCode,
      countryName,
      normalizedPostalCode: rawPostal,
      expectedProvince: provinceInfo.name,
      zone: matchedZone,
    };
  }

  return {
    valid: true,
    reasonCode: "OK",
    message: "",
    countryCode,
    countryName,
    normalizedPostalCode: rawPostal,
    expectedProvince: provinceInfo.name,
    zone: matchedZone,
  };
}
