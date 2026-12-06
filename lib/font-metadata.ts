export type FontParseErrorCode =
  | "tooSmall"
  | "collection"
  | "unknownFormat"
  | "tables"
  | "truncated";

export class FontParseError extends Error {
  readonly code: FontParseErrorCode;

  constructor(code: FontParseErrorCode, message: string) {
    super(message);
    this.name = "FontParseError";
    this.code = code;
  }
}

export type FontAxis = {
  tag: string;
  min: number;
  max: number;
  default: number;
};

export type FontMetadata = {
  format: "TrueType" | "OpenType CFF";
  family: string | null;
  subfamily: string | null;
  fullName: string | null;
  weightClass: number;
  italic: boolean;
  glyphCount: number | null;
  unitsPerEm: number | null;
  axes: FontAxis[];
  weightAxis: FontAxis | null;
};

type TableRecord = {
  offset: number;
  length: number;
};

const SFNT_TRUETYPE = 0x00010000;
const SFNT_TRUE = 0x74727565;
const SFNT_TYP1 = 0x74797031;
const SFNT_CFF = 0x4f54544f;
const SFNT_TTCF = 0x74746366;
const NAME_IDS = new Set([1, 2, 4, 16, 17]);

function readTag(view: DataView, offset: number): string {
  return String.fromCharCode(
    view.getUint8(offset),
    view.getUint8(offset + 1),
    view.getUint8(offset + 2),
    view.getUint8(offset + 3),
  );
}

function readU16(
  view: DataView,
  table: TableRecord | undefined,
  offset: number,
): number | null {
  if (!table || offset + 2 > table.length) {
    return null;
  }

  return view.getUint16(table.offset + offset);
}

function decodeName(bytes: Uint8Array, platformID: number): string {
  let decoded = "";

  if (platformID === 0 || platformID === 3) {
    if (bytes.byteLength % 2 !== 0) {
      return "";
    }

    try {
      decoded = new TextDecoder("utf-16be").decode(bytes);
    } catch {
      return "";
    }
  } else if (platformID === 1) {
    try {
      decoded = new TextDecoder("macintosh").decode(bytes);
    } catch {
      try {
        decoded = String.fromCharCode(...bytes);
      } catch {
        return "";
      }
    }
  } else {
    return "";
  }

  return decoded
    .replace(/\u0000/g, "")
    .replace(/[\u0001-\u001f\u007f]/g, " ")
    .trim();
}

type NameValues = Pick<FontMetadata, "family" | "subfamily" | "fullName">;

type NameCandidate = {
  value: string;
  score: number;
};

function parseNames(
  buffer: ArrayBuffer,
  view: DataView,
  table: TableRecord | undefined,
): NameValues {
  const empty: NameValues = {
    family: null,
    subfamily: null,
    fullName: null,
  };

  if (!table || table.length < 6) {
    return empty;
  }

  const count = view.getUint16(table.offset + 2);
  const stringOffset = view.getUint16(table.offset + 4);
  const candidates = new Map<number, NameCandidate>();

  for (let index = 0; index < count; index += 1) {
    const recordOffset = table.offset + 6 + index * 12;

    if (recordOffset + 12 > table.offset + table.length) {
      break;
    }

    const platformID = view.getUint16(recordOffset);
    const languageID = view.getUint16(recordOffset + 4);
    const nameID = view.getUint16(recordOffset + 6);
    const length = view.getUint16(recordOffset + 8);
    const offset = view.getUint16(recordOffset + 10);

    if (!NAME_IDS.has(nameID)) {
      continue;
    }

    const start = table.offset + stringOffset + offset;

    if (start + length > table.offset + table.length) {
      continue;
    }

    const value = decodeName(new Uint8Array(buffer, start, length), platformID);

    if (!value) {
      continue;
    }

    let score = platformID === 3 ? 4 : platformID === 0 ? 3 : 1;

    if (languageID === 0x0409) {
      score += 8;
    }

    const current = candidates.get(nameID);

    if (!current || score > current.score) {
      candidates.set(nameID, { value, score });
    }
  }

  return {
    family: candidates.get(16)?.value ?? candidates.get(1)?.value ?? null,
    subfamily: candidates.get(17)?.value ?? candidates.get(2)?.value ?? null,
    fullName: candidates.get(4)?.value ?? null,
  };
}

function parseAxes(view: DataView, table: TableRecord | undefined): FontAxis[] {
  if (!table || table.length < 16) {
    return [];
  }

  const axesArrayOffset = view.getUint16(table.offset + 4);
  const axisCount = view.getUint16(table.offset + 8);
  const axisSize = view.getUint16(table.offset + 10);

  if (!axesArrayOffset || !axisCount || axisSize < 20) {
    return [];
  }

  const axes: FontAxis[] = [];

  for (let index = 0; index < axisCount; index += 1) {
    const offset = table.offset + axesArrayOffset + index * axisSize;

    if (offset + 20 > table.offset + table.length) {
      break;
    }

    const tag = readTag(view, offset);
    const min = view.getInt32(offset + 4) / 65536;
    const defaultValue = view.getInt32(offset + 8) / 65536;
    const max = view.getInt32(offset + 12) / 65536;

    if (
      !Number.isFinite(min) ||
      !Number.isFinite(defaultValue) ||
      !Number.isFinite(max) ||
      min > max
    ) {
      continue;
    }

    axes.push({
      tag,
      min: Math.round(min * 10) / 10,
      max: Math.round(max * 10) / 10,
      default: Math.round(defaultValue * 10) / 10,
    });
  }

  return axes;
}

function fileNameToFamily(fileName: string): string | null {
  const stem = fileName.replace(/\.(ttf|otf)$/i, "").replace(/[_-]+/g, " ").trim();
  return stem || null;
}

export function parseFontMetadata(
  buffer: ArrayBuffer,
  fileName = "",
): FontMetadata {
  if (buffer.byteLength < 12) {
    throw new FontParseError(
      "tooSmall",
      "The file is too small to be a valid font.",
    );
  }

  const view = new DataView(buffer);
  const signature = view.getUint32(0);

  if (signature === SFNT_TTCF) {
    throw new FontParseError(
      "collection",
      "Font collections (.ttc) are not supported. Use a single .ttf or .otf file.",
    );
  }

  const format: FontMetadata["format"] | null =
    signature === SFNT_CFF
      ? "OpenType CFF"
      : signature === SFNT_TRUETYPE ||
          signature === SFNT_TRUE ||
          signature === SFNT_TYP1
        ? "TrueType"
        : null;

  if (!format) {
    throw new FontParseError(
      "unknownFormat",
      "The file structure is not recognized as a TrueType or OpenType font.",
    );
  }

  const numTables = view.getUint16(4);

  if (numTables < 1 || numTables > 512) {
    throw new FontParseError(
      "tables",
      "The font table directory is unreadable. The file may be corrupt.",
    );
  }

  const tables = new Map<string, TableRecord>();

  for (let index = 0; index < numTables; index += 1) {
    const recordOffset = 12 + index * 16;

    if (recordOffset + 16 > buffer.byteLength) {
      throw new FontParseError(
        "truncated",
        "The font table directory is truncated. The file may be corrupt.",
      );
    }

    const tag = readTag(view, recordOffset);
    const offset = view.getUint32(recordOffset + 8);
    const length = view.getUint32(recordOffset + 12);

    if (length > 0 && offset + length <= buffer.byteLength) {
      tables.set(tag, { offset, length });
    }
  }

  const names = parseNames(buffer, view, tables.get("name"));
  const os2 = tables.get("OS/2");
  const head = tables.get("head");
  const maxp = tables.get("maxp");
  const fvar = tables.get("fvar");
  const axes = parseAxes(view, fvar);

  let weightClass = readU16(view, os2, 4) ?? 400;

  if (weightClass < 1 || weightClass > 1000) {
    weightClass = 400;
  }

  const fsSelection = readU16(view, os2, 62);
  const macStyle = readU16(view, head, 44);
  const subfamily = names.subfamily ?? "";
  const nameSaysItalic = /italic|oblique/i.test(subfamily);
  const italic =
    nameSaysItalic ||
    (fsSelection !== null && (fsSelection & 1) === 1) ||
    (macStyle !== null && (macStyle & 2) === 2);

  const glyphCount = readU16(view, maxp, 4);
  const unitsPerEm = readU16(view, head, 18);
  const weightAxis =
    axes.find((axis) => axis.tag === "wght" && axis.max > axis.min) ?? null;

  return {
    format,
    family: names.family ?? fileNameToFamily(fileName),
    subfamily: names.subfamily,
    fullName: names.fullName,
    weightClass,
    italic,
    glyphCount: glyphCount && glyphCount > 0 ? glyphCount : null,
    unitsPerEm: unitsPerEm && unitsPerEm > 0 ? unitsPerEm : null,
    axes,
    weightAxis,
  };
}
