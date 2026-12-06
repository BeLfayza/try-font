"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ChangeEvent,
  type CSSProperties,
  type DragEvent as ReactDragEvent,
} from "react";
import {
  FontParseError,
  parseFontMetadata,
  type FontMetadata,
} from "@/lib/font-metadata";

const DEFAULT_TEXT = "Hamburgefonstiv — 0123456789 & @";
const DEFAULT_SIZE = 64;
const MIN_SIZE = 16;
const MAX_SIZE = 160;
const FIXED_SIZES = [12, 18, 28, 42];
const ACCEPTED_EXTENSIONS = new Set(["ttf", "otf"]);
const THEME_KEY = "tryfont-theme";
const LANG_KEY = "tryfont-lang";
const GITHUB_URL = "https://github.com/BeLfayza";

type Theme = "dark" | "light";
type Lang = "en" | "id";

type Translator = {
  tagline: string;
  fontCount: (count: number) => string;
  loading: string;
  language: string;
  themeToLight: string;
  themeToDark: string;
  github: string;

  uploadHeading: string;
  uploadFormat: string;
  dropIdle: string;
  dropActive: string;
  dropHint: string;
  chooseFiles: string;
  loadingFiles: string;
  localNote: string;

  textHeading: string;
  reset: string;
  textPlaceholder: string;
  characters: (count: string) => string;
  newLineHint: string;

  sizeHeading: string;

  filesHeading: string;
  noFiles: string;
  remove: string;
  removeAll: string;

  previewHeading: string;
  previewNote: string;
  emptyTitle: string;
  emptyBody: string;
  emptyAction: string;

  weight: string;
  weightFor: (name: string) => string;
  removeNamed: (name: string) => string;
  emptyText: string;
  untitled: string;
  formatLabel: string;
  weightLabel: string;
  glyphLabel: string;
  axesLabel: string;

  footerTagline: string;
  footerNote: string;

  errorsTitle: string;
  close: string;
  errors: {
    extension: string;
    unreadable: string;
    tooSmall: string;
    collection: string;
    unknownFormat: string;
    tables: string;
    truncated: string;
  };
};

const STRINGS: Record<Lang, Translator> = {
  en: {
    tagline: "Local font tester",
    fontCount: (count) => `${count} font`,
    loading: "Loading…",
    language: "Language",
    themeToLight: "Switch to light theme",
    themeToDark: "Switch to dark theme",
    github: "Open GitHub profile",

    uploadHeading: "Font files",
    uploadFormat: ".ttf / .otf",
    dropIdle: "Drag & drop files",
    dropActive: "Drop to load",
    dropHint: "One or more files at once",
    chooseFiles: "Choose files",
    loadingFiles: "Loading files…",
    localNote:
      "Processed in this browser. No files are sent to a server.",

    textHeading: "Text",
    reset: "Reset",
    textPlaceholder: "Type test text here…",
    characters: (count) => `${count} characters`,
    newLineHint: "Enter for a new line",

    sizeHeading: "Preview size",

    filesHeading: "Font list",
    noFiles: "No files loaded yet.",
    remove: "Remove",
    removeAll: "Remove all fonts",

    previewHeading: "Font preview",
    previewNote:
      "Text and size apply to every file. Variable weight is set per font.",
    emptyTitle: "No fonts loaded",
    emptyBody:
      "Add a .ttf or .otf file to preview it with your own text. Multiple files can be compared side by side.",
    emptyAction: "Choose font files",

    weight: "Weight",
    weightFor: (name) => `Weight for ${name}`,
    removeNamed: (name) => `Remove ${name}`,
    emptyText: "Empty text — write in the control panel.",
    untitled: "Untitled",
    formatLabel: "Format",
    weightLabel: "Weight",
    glyphLabel: "Glyph",
    axesLabel: "Axes",

    footerTagline: "TryFont — local font tester",
    footerNote: "FontFace API · no uploads to a server",

    errorsTitle: "Files rejected",
    close: "Close",
    errors: {
      extension: "Not a .ttf or .otf file.",
      unreadable:
        "The browser could not read this file. It may be corrupt or unsupported.",
      tooSmall: "The file is too small to be a valid font.",
      collection:
        "Font collections (.ttc) are not supported. Use a single .ttf or .otf file.",
      unknownFormat:
        "The file structure is not recognized as a TrueType or OpenType font.",
      tables:
        "The font table directory is unreadable. The file may be corrupt.",
      truncated:
        "The font table directory is truncated. The file may be corrupt.",
    },
  },
  id: {
    tagline: "Penguji font lokal",
    fontCount: (count) => `${count} font`,
    loading: "Memuat…",
    language: "Bahasa",
    themeToLight: "Ganti ke tema terang",
    themeToDark: "Ganti ke tema gelap",
    github: "Buka profil GitHub",

    uploadHeading: "Berkas font",
    uploadFormat: ".ttf / .otf",
    dropIdle: "Tarik & lepas berkas",
    dropActive: "Lepaskan untuk memuat",
    dropHint: "Satu atau beberapa berkas sekaligus",
    chooseFiles: "Pilih berkas",
    loadingFiles: "Memuat berkas…",
    localNote:
      "Diproses di peramban ini. Tidak ada berkas yang dikirim ke server.",

    textHeading: "Naskah",
    reset: "Reset",
    textPlaceholder: "Tulis teks uji di sini…",
    characters: (count) => `${count} karakter`,
    newLineHint: "Enter untuk baris baru",

    sizeHeading: "Ukuran pratinjau",

    filesHeading: "Daftar font",
    noFiles: "Belum ada berkas yang dimuat.",
    remove: "Hapus",
    removeAll: "Hapus semua font",

    previewHeading: "Pratinjau font",
    previewNote:
      "Teks dan ukuran berlaku untuk semua berkas. Berat variabel diatur per font.",
    emptyTitle: "Belum ada font dimuat",
    emptyBody:
      "Tambahkan berkas .ttf atau .otf untuk melihat pratinjau dengan teks Anda sendiri. Beberapa berkas dapat dibandingkan sekaligus.",
    emptyAction: "Pilih berkas font",

    weight: "Berat",
    weightFor: (name) => `Berat untuk ${name}`,
    removeNamed: (name) => `Hapus ${name}`,
    emptyText: "Teks kosong — tulis naskah di panel kontrol.",
    untitled: "Tanpa nama",
    formatLabel: "Format",
    weightLabel: "Berat",
    glyphLabel: "Glyph",
    axesLabel: "Aksis",

    footerTagline: "TryFont — penguji font lokal",
    footerNote: "FontFace API · tidak ada unggahan ke server",

    errorsTitle: "Berkas ditolak",
    close: "Tutup",
    errors: {
      extension: "Bukan berkas .ttf atau .otf.",
      unreadable:
        "Berkas tidak dapat dibaca oleh peramban. Formatnya mungkin rusak atau tidak didukung.",
      tooSmall: "Berkas terlalu kecil untuk menjadi font yang valid.",
      collection:
        "Font collection (.ttc) belum didukung. Gunakan satu berkas .ttf atau .otf.",
      unknownFormat:
        "Struktur berkas tidak dikenali sebagai font TrueType atau OpenType.",
      tables: "Tabel font tidak terbaca. Berkas mungkin rusak.",
      truncated: "Direktori tabel font terpotong. Berkas mungkin rusak.",
    },
  },
};

type Settings = {
  theme: Theme;
  lang: Lang;
};

const DEFAULT_SETTINGS: Settings = { theme: "dark", lang: "en" };
const settingsListeners = new Set<() => void>();
let settingsSnapshot: Settings | null = null;

function readStoredSettings(): Settings {
  if (typeof window === "undefined") {
    return DEFAULT_SETTINGS;
  }

  try {
    const savedTheme = localStorage.getItem(THEME_KEY);
    const savedLang = localStorage.getItem(LANG_KEY);

    return {
      theme: savedTheme === "light" ? "light" : "dark",
      lang: savedLang === "id" ? "id" : "en",
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function getSettingsSnapshot(): Settings {
  if (settingsSnapshot === null) {
    settingsSnapshot = readStoredSettings();
  }

  return settingsSnapshot;
}

function getServerSettingsSnapshot(): Settings {
  return DEFAULT_SETTINGS;
}

function subscribeSettings(listener: () => void): () => void {
  settingsListeners.add(listener);

  return () => {
    settingsListeners.delete(listener);
  };
}

function writeSettings(next: Settings): void {
  settingsSnapshot = next;

  try {
    localStorage.setItem(THEME_KEY, next.theme);
    localStorage.setItem(LANG_KEY, next.lang);
  } catch {
    // Preferences simply won't persist.
  }

  for (const listener of settingsListeners) {
    listener();
  }
}

type LoadedFont = {
  id: string;
  family: string;
  fileName: string;
  fileSize: number;
  objectUrl: string;
  face: FontFace;
  meta: FontMetadata;
  weight: number;
};

type UploadIssue = {
  id: string;
  fileName: string;
  message: string;
};

type LoadOutcome =
  | { ok: true; specimen: LoadedFont }
  | { ok: false; issue: UploadIssue };

function makeId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

function formatInteger(value: number): string {
  return value.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }

  if (bytes < 1024 * 1024) {
    const kb = bytes / 1024;
    return `${kb < 10 ? kb.toFixed(1) : Math.round(kb)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function displayName(specimen: LoadedFont, untitled: string): string {
  return specimen.meta.family?.trim() || untitled;
}

function shortFormat(meta: FontMetadata): string {
  return meta.format === "OpenType CFF" ? "OTF" : "TTF";
}

function errorMessage(error: unknown, t: Translator): string {
  if (error instanceof FontParseError) {
    return t.errors[error.code];
  }

  return t.errors.unreadable;
}

function hasFilePayload(dataTransfer: DataTransfer | null): boolean {
  if (!dataTransfer) {
    return false;
  }

  return Array.from(dataTransfer.types).includes("Files");
}

function specimenStyle(
  specimen: LoadedFont,
  fontSize: number,
  lineHeight: number,
): CSSProperties {
  return {
    fontFamily: specimen.family,
    fontSize: `${fontSize}px`,
    fontWeight: specimen.weight,
    fontStyle: specimen.meta.italic ? "italic" : "normal",
    fontSynthesis: "none",
    fontVariationSettings: specimen.meta.weightAxis
      ? `"wght" ${specimen.weight}`
      : undefined,
    lineHeight,
  };
}

async function createSpecimen(file: File, id: string): Promise<LoadedFont> {
  const buffer = await file.arrayBuffer();
  const meta = parseFontMetadata(buffer, file.name);
  const family = `tryfont-${id}`;
  const objectUrl = URL.createObjectURL(file);
  const axis = meta.weightAxis;

  let face: FontFace;

  try {
    face = new FontFace(family, `url("${objectUrl}")`, {
      style: meta.italic ? "italic" : "normal",
      weight: axis
        ? `${Math.round(axis.min)} ${Math.round(axis.max)}`
        : String(meta.weightClass),
    });
    await face.load();
  } catch {
    URL.revokeObjectURL(objectUrl);
    throw new Error("The browser could not read this font file.");
  }

  document.fonts.add(face);

  const initialWeight = axis
    ? Math.min(
        Math.max(Math.round(axis.default), Math.round(axis.min)),
        Math.round(axis.max),
      )
    : meta.weightClass;

  return {
    id,
    family,
    fileName: file.name,
    fileSize: file.size,
    objectUrl,
    face,
    meta,
    weight: initialWeight,
  };
}

function releaseSpecimen(specimen: LoadedFont): void {
  document.fonts.delete(specimen.face);
  URL.revokeObjectURL(specimen.objectUrl);
}

function SunIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      aria-hidden="true"
      className="h-4 w-4"
    >
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinejoin="round"
      aria-hidden="true"
      className="h-4 w-4"
    >
      <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" />
    </svg>
  );
}

function GithubIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className="h-4 w-4"
    >
      <path d="M12 .5C5.73.5.5 5.73.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.27-.01-1.16-.02-2.1-3.2.7-3.88-1.36-3.88-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.72-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.25.45-2.28 1.18-3.08-.12-.29-.51-1.46.11-3.05 0 0 .96-.31 3.15 1.18a10.9 10.9 0 0 1 5.74 0c2.19-1.49 3.15-1.18 3.15-1.18.62 1.59.23 2.76.11 3.05.73.8 1.18 1.83 1.18 3.08 0 4.41-2.69 5.38-5.25 5.67.41.35.77 1.05.77 2.12 0 1.53-.01 2.76-.01 3.14 0 .31.21.67.8.56A10.52 10.52 0 0 0 23.5 12C23.5 5.73 18.27.5 12 .5Z" />
    </svg>
  );
}

function MetaItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="font-mono text-[10px] uppercase tracking-[0.08em] text-muted">
        {label}
      </dt>
      <dd
        className="mt-0.5 truncate text-[12px] leading-5 text-ink"
        title={value}
      >
        {value}
      </dd>
    </div>
  );
}

function SpecimenCard({
  specimen,
  text,
  size,
  t,
  onWeightChange,
  onRemove,
}: {
  specimen: LoadedFont;
  text: string;
  size: number;
  t: Translator;
  onWeightChange: (id: string, weight: number) => void;
  onRemove: (id: string) => void;
}) {
  const name = displayName(specimen, t.untitled);
  const meta = specimen.meta;
  const axis = meta.weightAxis;

  return (
    <article className="border border-line bg-surface">
      <header className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3 border-b border-line px-4 py-3 sm:px-5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h3 className="min-w-0 truncate text-[14px] font-semibold tracking-[-0.01em]">
              {name}
            </h3>
            <span className="border border-line px-1.5 py-px font-mono text-[10px] uppercase tracking-[0.08em] text-muted">
              {shortFormat(meta)}
            </span>
            {meta.italic ? (
              <span className="border border-line px-1.5 py-px font-mono text-[10px] uppercase tracking-[0.08em] text-muted">
                Italic
              </span>
            ) : null}
          </div>
          <p
            className="mt-1 truncate font-mono text-[11px] leading-4 text-muted"
            title={specimen.fileName}
          >
            {specimen.fileName} · {formatFileSize(specimen.fileSize)}
            {meta.glyphCount ? ` · ${formatInteger(meta.glyphCount)} glyph` : ""}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          {axis ? (
            <label className="flex items-center gap-2">
              <span className="text-[11px] text-muted">{t.weight}</span>
              <input
                type="range"
                className="tf-range w-20 sm:w-24"
                min={Math.round(axis.min)}
                max={Math.round(axis.max)}
                step="1"
                value={specimen.weight}
                onChange={(event) =>
                  onWeightChange(specimen.id, Number(event.target.value))
                }
                aria-label={t.weightFor(name)}
              />
              <span className="w-7 font-mono text-[11px] tabular-nums text-ink">
                {Math.round(specimen.weight)}
              </span>
            </label>
          ) : null}

          <button
            type="button"
            onClick={() => onRemove(specimen.id)}
            className="h-8 border border-line px-3 text-[12px] leading-none text-muted transition-colors hover:border-line-strong hover:text-ink"
            aria-label={t.removeNamed(name)}
          >
            {t.remove}
          </button>
        </div>
      </header>

      <div className="px-4 py-6 sm:px-5 sm:py-7">
        {text.trim() ? (
          <p
            dir="auto"
            className="whitespace-pre-wrap break-words"
            style={specimenStyle(specimen, size, 1.08)}
          >
            {text}
          </p>
        ) : (
          <p className="text-[13px] leading-5 text-muted">{t.emptyText}</p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-px border-t border-line bg-line sm:grid-cols-4">
        {FIXED_SIZES.map((fixedSize) => (
          <div key={fixedSize} className="min-w-0 bg-surface px-3 py-2.5">
            <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-muted">
              {fixedSize} px
            </span>
            <p
              className="mt-1 truncate"
              style={specimenStyle(specimen, fixedSize, 1.15)}
            >
              Aa Bb
            </p>
          </div>
        ))}
      </div>

      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 border-t border-line px-4 py-3 sm:grid-cols-4 sm:px-5">
        <MetaItem label={t.formatLabel} value={meta.format} />
        <MetaItem
          label={t.weightLabel}
          value={
            axis
              ? `${Math.round(axis.min)}–${Math.round(axis.max)}`
              : String(meta.weightClass)
          }
        />
        <MetaItem
          label={t.glyphLabel}
          value={meta.glyphCount ? formatInteger(meta.glyphCount) : "—"}
        />
        <MetaItem
          label={t.axesLabel}
          value={
            meta.axes.length
              ? meta.axes.map((item) => item.tag).join(", ")
              : "—"
          }
        />
      </dl>
    </article>
  );
}

export default function FontLab() {
  const [fonts, setFonts] = useState<LoadedFont[]>([]);
  const [text, setText] = useState(DEFAULT_TEXT);
  const [size, setSize] = useState(DEFAULT_SIZE);
  const [pending, setPending] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [issues, setIssues] = useState<UploadIssue[]>([]);
  const { theme, lang } = useSyncExternalStore(
    subscribeSettings,
    getSettingsSnapshot,
    getServerSettingsSnapshot,
  );
  const fileInputRef = useRef<HTMLInputElement>(null);
  const fontsRef = useRef<LoadedFont[]>([]);
  const mountedRef = useRef(true);

  const t = STRINGS[lang];

  useEffect(() => {
    fontsRef.current = fonts;
  }, [fonts]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.lang = lang;
    document.title =
      lang === "id"
        ? "TryFont — Penguji font lokal"
        : "TryFont — Local font tester";

    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute("content", theme === "dark" ? "#0b0b0b" : "#fafafa");
    }
  }, [theme, lang]);

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;

      for (const specimen of fontsRef.current) {
        releaseSpecimen(specimen);
      }
    };
  }, []);

  // Block native dragging of the page's own text/images. Dragging a text
  // selection is what puts Chromium into a stuck drag state where clicks stop
  // working (the page only scrolls). External file drags never fire dragstart
  // on this document, so file drop support is unaffected.
  const blockNativeDrag = useCallback((event: ReactDragEvent<HTMLDivElement>) => {
    event.preventDefault();
  }, []);

  // Keep the browser from navigating to a file dropped outside the dropzone,
  // and make sure a stale "dragging" state can never survive a lost dragend.
  useEffect(() => {
    const blockFileNavigation = (event: DragEvent) => {
      if (hasFilePayload(event.dataTransfer)) {
        event.preventDefault();
      }
    };
    const resetDragging = () => setIsDragging(false);

    window.addEventListener("dragover", blockFileNavigation);
    window.addEventListener("drop", blockFileNavigation);
    window.addEventListener("dragend", resetDragging);
    window.addEventListener("blur", resetDragging);

    return () => {
      window.removeEventListener("dragover", blockFileNavigation);
      window.removeEventListener("drop", blockFileNavigation);
      window.removeEventListener("dragend", resetDragging);
      window.removeEventListener("blur", resetDragging);
    };
  }, []);

  const openPicker = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const addFiles = useCallback(
    async (incoming: File[]) => {
      if (incoming.length === 0) {
        return;
      }

      setPending((count) => count + 1);
      setIssues([]);

      try {
        const outcomes = await Promise.all(
          incoming.map(async (file): Promise<LoadOutcome> => {
            const extension = file.name.split(".").pop()?.toLowerCase();

            if (!extension || !ACCEPTED_EXTENSIONS.has(extension)) {
              return {
                ok: false,
                issue: {
                  id: makeId(),
                  fileName: file.name,
                  message: t.errors.extension,
                },
              };
            }

            try {
              const specimen = await createSpecimen(file, makeId());
              return { ok: true, specimen };
            } catch (error) {
              return {
                ok: false,
                issue: {
                  id: makeId(),
                  fileName: file.name,
                  message: errorMessage(error, t),
                },
              };
            }
          }),
        );

        if (!mountedRef.current) {
          for (const outcome of outcomes) {
            if (outcome.ok) {
              releaseSpecimen(outcome.specimen);
            }
          }

          return;
        }

        const loaded = outcomes.flatMap((outcome) =>
          outcome.ok ? [outcome.specimen] : [],
        );
        const nextIssues = outcomes.flatMap((outcome) =>
          outcome.ok ? [] : [outcome.issue],
        );

        if (loaded.length > 0) {
          setFonts((current) => [...current, ...loaded]);
        }

        setIssues(nextIssues);
      } finally {
        if (mountedRef.current) {
          setPending((count) => Math.max(0, count - 1));
        }
      }
    },
    [t],
  );

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";

    if (files.length > 0) {
      void addFiles(files);
    }
  };

  const handleDragEnter = (event: ReactDragEvent<HTMLDivElement>) => {
    if (!hasFilePayload(event.dataTransfer)) {
      return;
    }

    event.preventDefault();
    setIsDragging(true);
  };

  const handleDragOver = (event: ReactDragEvent<HTMLDivElement>) => {
    if (!hasFilePayload(event.dataTransfer)) {
      return;
    }

    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
    setIsDragging(true);
  };

  const handleDragLeave = (event: ReactDragEvent<HTMLDivElement>) => {
    const relatedTarget = event.relatedTarget;

    if (
      !(relatedTarget instanceof Node) ||
      !event.currentTarget.contains(relatedTarget)
    ) {
      setIsDragging(false);
    }
  };

  const handleDrop = (event: ReactDragEvent<HTMLDivElement>) => {
    if (!hasFilePayload(event.dataTransfer)) {
      return;
    }

    event.preventDefault();
    setIsDragging(false);

    const files = Array.from(event.dataTransfer.files);

    if (files.length > 0) {
      void addFiles(files);
    }
  };

  const removeFont = useCallback((id: string) => {
    const target = fontsRef.current.find((specimen) => specimen.id === id);

    if (target) {
      releaseSpecimen(target);
    }

    setFonts((current) => current.filter((specimen) => specimen.id !== id));
  }, []);

  const clearFonts = useCallback(() => {
    for (const specimen of fontsRef.current) {
      releaseSpecimen(specimen);
    }

    setFonts([]);
  }, []);

  const changeWeight = useCallback((id: string, weight: number) => {
    setFonts((current) =>
      current.map((specimen) =>
        specimen.id === id ? { ...specimen, weight } : specimen,
      ),
    );
  }, []);

  const isPending = pending > 0;
  const countLabel = t.fontCount(fonts.length);

  return (
    <div
      className="min-h-dvh bg-canvas text-ink"
      onDragStart={blockNativeDrag}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept=".ttf,.otf,font/ttf,font/otf,application/font-sfnt,application/x-font-ttf,application/x-font-opentype"
        multiple
        className="hidden"
        onChange={handleInputChange}
      />

      <header className="sticky top-0 z-20 border-b border-line bg-surface">
        <div className="mx-auto flex h-14 max-w-[1200px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <div className="flex items-baseline gap-3">
            <span className="text-[17px] font-semibold leading-none tracking-[-0.035em]">
              TryFont
            </span>
            <span className="hidden text-[12px] text-muted sm:inline">
              {t.tagline}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <div
              role="group"
              aria-label={t.language}
              className="flex items-center border border-line"
            >
              {(["en", "id"] as const).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => writeSettings({ theme, lang: code })}
                  aria-pressed={lang === code}
                  className={`h-8 px-2.5 text-[10px] font-medium uppercase tracking-[0.08em] transition-colors ${
                    lang === code
                      ? "bg-ink text-surface"
                      : "text-muted hover:text-ink"
                  }`}
                >
                  {code}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() =>
                writeSettings({
                  theme: theme === "dark" ? "light" : "dark",
                  lang,
                })
              }
              aria-label={
                theme === "dark" ? t.themeToLight : t.themeToDark
              }
              title={theme === "dark" ? t.themeToLight : t.themeToDark}
              className="flex h-8 w-8 items-center justify-center border border-line text-muted transition-colors hover:border-line-strong hover:text-ink"
            >
              {theme === "dark" ? <SunIcon /> : <MoonIcon />}
            </button>

            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={t.github}
              title={t.github}
              className="flex h-8 w-8 items-center justify-center border border-line text-muted transition-colors hover:border-line-strong hover:text-ink"
            >
              <GithubIcon />
            </a>

            <span className="mx-0.5 hidden h-3 w-px bg-line-strong sm:inline-block" />

            <span
              className="flex items-center gap-1.5 text-[12px] text-muted"
              aria-live="polite"
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  fonts.length > 0 ? "bg-ink" : "bg-line-strong"
                }`}
                aria-hidden="true"
              />
              {isPending ? t.loading : countLabel}
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1200px] px-4 pb-16 pt-6 sm:px-6 sm:pt-8 lg:px-8">
        <div className="grid items-start gap-6 lg:grid-cols-[300px_minmax(0,1fr)] lg:gap-8">
          <aside className="border border-line bg-surface">
            <section aria-labelledby="upload-heading" className="p-4">
              <div className="flex items-baseline justify-between gap-3">
                <h2
                  id="upload-heading"
                  className="text-[13px] font-semibold"
                >
                  {t.uploadHeading}
                </h2>
                <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-muted">
                  {t.uploadFormat}
                </span>
              </div>

              <div
                onDragEnter={handleDragEnter}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onDragEnd={() => setIsDragging(false)}
                className={`mt-3 flex min-h-[104px] flex-col items-center justify-center border border-dashed px-4 py-5 text-center transition-colors ${
                  isDragging
                    ? "border-ink bg-canvas"
                    : "border-line-strong bg-canvas"
                }`}
              >
                <p className="text-[13px] font-medium text-ink">
                  {isDragging ? t.dropActive : t.dropIdle}
                </p>
                <p className="mt-1 text-[12px] leading-5 text-muted">
                  {t.dropHint}
                </p>
              </div>

              <button
                type="button"
                onClick={openPicker}
                className="mt-2 flex h-10 w-full items-center justify-center border border-ink bg-ink px-3 text-[13px] font-medium text-surface transition-colors hover:bg-ink/90"
              >
                {isPending ? t.loadingFiles : t.chooseFiles}
              </button>

              <p className="mt-2 text-[12px] leading-5 text-muted">
                {t.localNote}
              </p>
            </section>

            <section
              aria-labelledby="text-heading"
              className="border-t border-line p-4"
            >
              <div className="flex items-baseline justify-between gap-3">
                <h2 id="text-heading" className="text-[13px] font-semibold">
                  {t.textHeading}
                </h2>
                <button
                  type="button"
                  onClick={() => setText(DEFAULT_TEXT)}
                  className="text-[11px] text-muted underline decoration-line-strong underline-offset-2 transition-colors hover:text-ink hover:decoration-ink"
                >
                  {t.reset}
                </button>
              </div>

              <textarea
                value={text}
                onChange={(event) => setText(event.target.value)}
                rows={4}
                aria-labelledby="text-heading"
                placeholder={t.textPlaceholder}
                className="mt-2 min-h-[96px] w-full resize-y border border-line-strong bg-surface px-2.5 py-2 text-[13px] leading-5 text-ink placeholder:text-faint focus:border-ink"
              />

              <div className="mt-1.5 flex items-baseline justify-between font-mono text-[10px] text-muted">
                <span>{t.characters(formatInteger(text.length))}</span>
                <span>{t.newLineHint}</span>
              </div>
            </section>

            <section
              aria-labelledby="size-heading"
              className="border-t border-line p-4"
            >
              <div className="flex items-baseline justify-between gap-3">
                <h2 id="size-heading" className="text-[13px] font-semibold">
                  {t.sizeHeading}
                </h2>
                <span className="font-mono text-[12px] tabular-nums text-ink">
                  {size} px
                </span>
              </div>

              <input
                type="range"
                min={MIN_SIZE}
                max={MAX_SIZE}
                step="1"
                value={size}
                onChange={(event) => setSize(Number(event.target.value))}
                aria-labelledby="size-heading"
                className="tf-range mt-3"
              />

              <div className="flex justify-between font-mono text-[10px] text-muted">
                <span>{MIN_SIZE} px</span>
                <span>{MAX_SIZE} px</span>
              </div>
            </section>

            <section
              aria-labelledby="files-heading"
              className="border-t border-line p-4"
            >
              <div className="flex items-baseline justify-between gap-3">
                <h2 id="files-heading" className="text-[13px] font-semibold">
                  {t.filesHeading}
                </h2>
                <span className="font-mono text-[11px] tabular-nums text-muted">
                  {String(fonts.length).padStart(2, "0")}
                </span>
              </div>

              {fonts.length === 0 ? (
                <p className="mt-2 text-[12px] leading-5 text-muted">
                  {t.noFiles}
                </p>
              ) : (
                <>
                  <ul className="mt-2 border-y border-line">
                    {fonts.map((specimen) => (
                      <li
                        key={specimen.id}
                        className="flex items-center justify-between gap-2 py-2"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-[12px] font-medium text-ink">
                            {displayName(specimen, t.untitled)}
                          </p>
                          <p className="truncate font-mono text-[11px] text-muted">
                            {shortFormat(specimen.meta)} ·{" "}
                            {formatFileSize(specimen.fileSize)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFont(specimen.id)}
                          className="shrink-0 text-[11px] text-muted underline decoration-transparent underline-offset-2 transition-colors hover:text-ink hover:decoration-ink"
                          aria-label={t.removeNamed(
                            displayName(specimen, t.untitled),
                          )}
                        >
                          {t.remove}
                        </button>
                      </li>
                    ))}
                  </ul>

                  <button
                    type="button"
                    onClick={clearFonts}
                    className="mt-2 text-[11px] text-muted underline decoration-line-strong underline-offset-2 transition-colors hover:text-ink hover:decoration-ink"
                  >
                    {t.removeAll}
                  </button>
                </>
              )}
            </section>
          </aside>

          <section aria-labelledby="preview-heading" className="min-w-0">
            <div className="flex flex-wrap items-end justify-between gap-3 border-b border-line pb-3">
              <div>
                <h1
                  id="preview-heading"
                  className="text-[18px] font-semibold tracking-[-0.02em]"
                >
                  {t.previewHeading}
                </h1>
                <p className="mt-0.5 text-[12px] leading-5 text-muted">
                  {t.previewNote}
                </p>
              </div>
              <span className="font-mono text-[11px] tabular-nums text-muted">
                {countLabel}
              </span>
            </div>

            {fonts.length === 0 ? (
              <div className="mt-4 border border-dashed border-line-strong bg-surface p-6 sm:p-8">
                <p className="text-[14px] font-medium text-ink">
                  {t.emptyTitle}
                </p>
                <p className="mt-1.5 max-w-[52ch] text-[13px] leading-6 text-muted">
                  {t.emptyBody}
                </p>
                <button
                  type="button"
                  onClick={openPicker}
                  className="mt-4 h-10 border border-ink bg-ink px-4 text-[13px] font-medium text-surface transition-colors hover:bg-ink/90"
                >
                  {t.emptyAction}
                </button>
              </div>
            ) : (
              <div className="mt-4 space-y-4">
                {fonts.map((specimen) => (
                  <SpecimenCard
                    key={specimen.id}
                    specimen={specimen}
                    text={text}
                    size={size}
                    t={t}
                    onWeightChange={changeWeight}
                    onRemove={removeFont}
                  />
                ))}
              </div>
            )}
          </section>
        </div>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-2 px-4 py-4 text-[11px] text-muted sm:px-6 lg:px-8">
          <span>{t.footerTagline}</span>
          <span>{t.footerNote}</span>
        </div>
      </footer>

      {issues.length > 0 ? (
        <div
          role="alert"
          aria-live="assertive"
          className="fixed bottom-4 left-4 right-4 z-40 max-h-[calc(100dvh-2rem)] overflow-y-auto border border-line-strong bg-surface p-4 shadow-sm sm:bottom-6 sm:left-auto sm:right-6 sm:w-[380px]"
        >
          <div className="flex items-baseline justify-between gap-4">
            <p className="text-[13px] font-semibold text-danger">
              {t.errorsTitle}
            </p>
            <button
              type="button"
              onClick={() => setIssues([])}
              className="text-[11px] text-muted underline decoration-line-strong underline-offset-2 transition-colors hover:text-ink hover:decoration-ink"
            >
              {t.close}
            </button>
          </div>

          <ul className="mt-2.5 space-y-2">
            {issues.map((issue) => (
              <li key={issue.id} className="text-[12px] leading-5">
                <span className="font-medium text-ink">{issue.fileName}</span>
                <span className="text-muted"> — {issue.message}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
