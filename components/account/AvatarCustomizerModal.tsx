"use client";

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from "react";
import {
  Check,
  ImageUp,
  LoaderCircle,
  Palette,
  RotateCcw,
  Shuffle,
  Smile,
  Trash2,
  Type,
  Upload,
  X,
} from "lucide-react";
import ProfileAvatar from "@/components/account/ProfileAvatar";
import type { ProfileAvatarData } from "@/lib/profile-avatar-store";
import {
  AVATAR_BG_PRESETS,
  BITMOJI_ACCESSORIES,
  BITMOJI_CLOTHES_COLORS,
  BITMOJI_CLOTHING,
  BITMOJI_EYEBROWS,
  BITMOJI_EYES,
  BITMOJI_FACIAL_HAIR,
  BITMOJI_HAIR_COLORS,
  BITMOJI_MOUTHS,
  BITMOJI_PRESETS,
  BITMOJI_SKIN_COLORS,
  BITMOJI_TOP_STYLES,
  DEFAULT_BITMOJI_CONFIG,
  parseBitmojiConfig,
  randomizeBitmojiConfig,
  serializeBitmojiConfig,
  type BitmojiConfig,
} from "@/lib/avatar-presets";

export type AvatarState = ProfileAvatarData;

type AvatarCustomizerModalProps = {
  name: string;
  currentAvatar: AvatarState;
  onClose: () => void;
  onSaved: (nextAvatar: AvatarState) => void;
};

type ActiveTab = "emoji" | "photo";

const MAX_CLIENT_BYTES = 4 * 1024 * 1024;
const ACCEPTED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export default function AvatarCustomizerModal({
  name,
  currentAvatar,
  onClose,
  onSaved,
}: AvatarCustomizerModalProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [tab, setTab] = useState<ActiveTab>(
    currentAvatar.avatarUrl ? "photo" : "emoji"
  );
  const [bitmojiConfig, setBitmojiConfig] = useState<BitmojiConfig>(
    parseBitmojiConfig(currentAvatar.avatarEmoji) ?? DEFAULT_BITMOJI_CONFIG
  );
  const [selectedEmoji, setSelectedEmoji] = useState<string | null>(
    parseBitmojiConfig(currentAvatar.avatarEmoji)
      ? currentAvatar.avatarEmoji
      : serializeBitmojiConfig(DEFAULT_BITMOJI_CONFIG)
  );
  const [useInitialsMode, setUseInitialsMode] = useState<boolean>(
    !currentAvatar.avatarUrl && !currentAvatar.avatarEmoji
  );
  const [selectedBg, setSelectedBg] = useState<string>(
    currentAvatar.avatarBg || AVATAR_BG_PRESETS[0].id
  );

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewObjectUrl, setPreviewObjectUrl] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);

  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (!dialog.open) {
      dialog.showModal();
    }

    const handleClose = () => {
      onClose();
    };

    dialog.addEventListener("close", handleClose);

    // Fallback light-dismiss for browsers without closedBy
    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const rect = dialog.getBoundingClientRect();
      return (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      );
    };
    const handlePointerDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const handlePointerUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) {
        dialog.close();
      }
      pressedOutside = false;
    };

    const supportsClosedBy = "closedBy" in HTMLDialogElement.prototype;
    if (!supportsClosedBy) {
      dialog.addEventListener("pointerdown", handlePointerDown);
      dialog.addEventListener("pointerup", handlePointerUp);
    }

    return () => {
      dialog.removeEventListener("close", handleClose);
      if (!supportsClosedBy) {
        dialog.removeEventListener("pointerdown", handlePointerDown);
        dialog.removeEventListener("pointerup", handlePointerUp);
      }
    };
  }, [onClose]);

  useEffect(() => {
    return () => {
      if (previewObjectUrl) {
        URL.revokeObjectURL(previewObjectUrl);
      }
    };
  }, [previewObjectUrl]);

  function applyChosenFile(file: File | null | undefined) {
    setErrorMsg("");
    if (!file) return;

    if (!ACCEPTED_TYPES.has(file.type)) {
      setErrorMsg("Please choose a JPG, PNG, or WebP image file.");
      return;
    }

    if (file.size > MAX_CLIENT_BYTES) {
      setErrorMsg("Profile picture must be 4 MB or smaller.");
      return;
    }

    if (previewObjectUrl) {
      URL.revokeObjectURL(previewObjectUrl);
    }

    const objectUrl = URL.createObjectURL(file);
    setSelectedFile(file);
    setPreviewObjectUrl(objectUrl);
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    applyChosenFile(event.target.files?.[0]);
    event.target.value = "";
  }

  function handleDrop(event: DragEvent<HTMLButtonElement>) {
    event.preventDefault();
    setDragActive(false);
    applyChosenFile(event.dataTransfer.files?.[0]);
  }

  function updateBitmojiConfig(nextConfig: BitmojiConfig) {
    setBitmojiConfig(nextConfig);
    setUseInitialsMode(false);
    setSelectedEmoji(serializeBitmojiConfig(nextConfig));
  }

  async function handleSavePhoto() {
    if (!selectedFile) {
      setErrorMsg("Choose a photo from your device first.");
      return;
    }

    setSaving(true);
    setErrorMsg("");

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);

      const response = await fetch("/api/account/avatar", {
        method: "POST",
        body: formData,
      });

      const data = (await response.json()) as {
        message?: string;
        avatarUrl?: string | null;
        avatarEmoji?: string | null;
        avatarBg?: string | null;
      };

      if (!response.ok) {
        setErrorMsg(data.message || "Unable to upload profile picture.");
        return;
      }

      onSaved({
        avatarUrl: data.avatarUrl ?? null,
        avatarEmoji: data.avatarEmoji ?? null,
        avatarBg: data.avatarBg ?? selectedBg,
      });
      dialogRef.current?.close();
    } catch {
      setErrorMsg("A network error occurred while uploading your picture.");
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveEmojiOrInitials() {
    setSaving(true);
    setErrorMsg("");

    try {
      const payload =
        !useInitialsMode && selectedEmoji
          ? { mode: "emoji", emoji: selectedEmoji, bg: selectedBg }
          : { mode: "initials", bg: selectedBg };

      const response = await fetch("/api/account/avatar", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await response.json()) as {
        message?: string;
        avatarUrl?: string | null;
        avatarEmoji?: string | null;
        avatarBg?: string | null;
      };

      if (!response.ok) {
        setErrorMsg(data.message || "Unable to save avatar style.");
        return;
      }

      onSaved({
        avatarUrl: data.avatarUrl ?? null,
        avatarEmoji: data.avatarEmoji ?? null,
        avatarBg: data.avatarBg ?? selectedBg,
      });
      dialogRef.current?.close();
    } catch {
      setErrorMsg("A network error occurred while saving your avatar.");
    } finally {
      setSaving(false);
    }
  }

  async function handleResetDefault() {
    setSaving(true);
    setErrorMsg("");

    try {
      const response = await fetch("/api/account/avatar", {
        method: "DELETE",
      });

      const data = (await response.json()) as { message?: string };

      if (!response.ok) {
        setErrorMsg(data.message || "Unable to reset avatar.");
        return;
      }

      onSaved({
        avatarUrl: null,
        avatarEmoji: null,
        avatarBg: null,
      });
      dialogRef.current?.close();
    } catch {
      setErrorMsg("A network error occurred while resetting your avatar.");
    } finally {
      setSaving(false);
    }
  }

  const livePreview: AvatarState =
    tab === "photo"
      ? {
          avatarUrl: previewObjectUrl || currentAvatar.avatarUrl,
          avatarEmoji: null,
          avatarBg: selectedBg,
        }
      : {
          avatarUrl: null,
          avatarEmoji: useInitialsMode
            ? null
            : selectedEmoji?.startsWith("bitmoji:")
              ? selectedEmoji
              : serializeBitmojiConfig(bitmojiConfig),
          avatarBg: selectedBg,
        };

  const hasCustomAvatar = Boolean(
    currentAvatar.avatarUrl ||
      currentAvatar.avatarEmoji ||
      (currentAvatar.avatarBg && currentAvatar.avatarBg !== "navy")
  );

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby="avatar-customizer-title"
      className="m-auto w-[min(94vw,540px)] max-h-[90vh] overflow-hidden rounded-3xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl open:flex open:flex-col"
    >
      {/* Modal Header with Live Preview */}
      <div className="flex items-start justify-between gap-4 border-b border-slate-100 bg-slate-50/70 px-5 py-4 sm:px-6">
        <div className="flex items-center gap-3.5 min-w-0">
          <ProfileAvatar
            name={name}
            avatarUrl={livePreview.avatarUrl}
            avatarEmoji={livePreview.avatarEmoji}
            avatarBg={livePreview.avatarBg}
            size="lg"
          />
          <div className="min-w-0">
            <h1
              id="avatar-customizer-title"
              className="text-base font-extrabold tracking-tight text-slate-900 sm:text-lg"
            >
              Customize Profile Avatar
            </h1>
            <p className="mt-0.5 text-xs text-slate-500">
              Upload a photo or create a custom Bitmoji-style avatar.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          aria-label="Close avatar customizer"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
        >
          <X size={17} />
        </button>
      </div>

      {/* Mode Switcher */}
      <div className="border-b border-slate-100 px-5 pt-4 pb-3 sm:px-6">
        <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => {
              setTab("emoji");
              setErrorMsg("");
            }}
            className={`inline-flex items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-bold transition sm:text-sm ${
              tab === "emoji"
                ? "bg-white text-[#031c43] shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Smile size={16} />
            <span>Bitmoji &amp; Palette</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setTab("photo");
              setErrorMsg("");
            }}
            className={`inline-flex items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-bold transition sm:text-sm ${
              tab === "photo"
                ? "bg-white text-[#031c43] shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <ImageUp size={16} />
            <span>Upload Photo</span>
          </button>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4 sm:px-6">
        {errorMsg && (
          <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800">
            {errorMsg}
          </div>
        )}

        {tab === "emoji" ? (
          <div className="space-y-5">
            {/* Avatar Mode Toggle: Emoji vs Initials */}
            <div
              role="group"
              aria-label="Avatar mode"
              className="flex flex-wrap items-center justify-between gap-2"
            >
              <button
                type="button"
                aria-pressed={!useInitialsMode}
                onClick={() => setUseInitialsMode(false)}
                className={`inline-flex min-h-8 items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-bold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#031c43] ${
                  !useInitialsMode
                    ? "border-[#031c43] bg-blue-50 text-[#031c43]"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                <Smile size={14} className="text-[#031c43]" />
                <span>Choose an Avatar Icon</span>
              </button>

              <button
                type="button"
                aria-pressed={useInitialsMode}
                onClick={() => setUseInitialsMode(true)}
                className={`inline-flex min-h-8 items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-bold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#031c43] ${
                  useInitialsMode
                    ? "border-[#031c43] bg-blue-50 text-[#031c43]"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                <Type size={12} />
                <span>
                  {useInitialsMode ? "Using Initials" : "Use Initials Instead"}
                </span>
              </button>
            </div>

            {!useInitialsMode && (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Bitmoji-Style Presets
                  </p>
                  <button
                    type="button"
                    onClick={() => updateBitmojiConfig(randomizeBitmojiConfig())}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-bold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
                  >
                    <Shuffle size={13} />
                    Shuffle
                  </button>
                </div>

                <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
                  {BITMOJI_PRESETS.map((preset) => {
                    const serialized = serializeBitmojiConfig(preset.config);
                    const active = selectedEmoji === serialized;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          setBitmojiConfig(preset.config);
                          setUseInitialsMode(false);
                          setSelectedEmoji(serialized);
                          setSelectedBg(preset.bg);
                        }}
                        title={preset.label}
                        aria-label={`Choose ${preset.label} avatar`}
                        aria-pressed={active}
                        className={`rounded-xl border p-0.5 transition ${
                          active
                            ? "border-[#031c43] ring-2 ring-[#031c43]/20"
                            : "border-slate-200 hover:border-slate-300"
                        }`}
                      >
                        <ProfileAvatar
                          name={preset.label}
                          avatarEmoji={serialized}
                          avatarBg={preset.bg}
                          size="lg"
                          roundedClass="rounded-[10px]"
                          className="mx-auto"
                        />
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <label className="text-xs font-bold text-slate-600">
                    Skin tone
                    <select
                      value={bitmojiConfig.skinColor}
                      onChange={(event) =>
                        updateBitmojiConfig({
                          ...bitmojiConfig,
                          skinColor: event.target.value as BitmojiConfig["skinColor"],
                        })
                      }
                      className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-800"
                    >
                      {BITMOJI_SKIN_COLORS.map((option) => (
                        <option key={option.id} value={option.id}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="text-xs font-bold text-slate-600">
                    Hairstyle
                    <select
                      value={bitmojiConfig.top}
                      onChange={(event) =>
                        updateBitmojiConfig({
                          ...bitmojiConfig,
                          top: event.target.value as BitmojiConfig["top"],
                        })
                      }
                      className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-800"
                    >
                      {BITMOJI_TOP_STYLES.map((option) => (
                        <option key={option.id} value={option.id}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="text-xs font-bold text-slate-600">
                    Hair color
                    <select
                      value={bitmojiConfig.hairColor}
                      onChange={(event) =>
                        updateBitmojiConfig({
                          ...bitmojiConfig,
                          hairColor: event.target.value as BitmojiConfig["hairColor"],
                        })
                      }
                      className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-800"
                    >
                      {BITMOJI_HAIR_COLORS.map((option) => (
                        <option key={option.id} value={option.id}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="text-xs font-bold text-slate-600">
                    Eyes
                    <select
                      value={bitmojiConfig.eyes}
                      onChange={(event) =>
                        updateBitmojiConfig({
                          ...bitmojiConfig,
                          eyes: event.target.value as BitmojiConfig["eyes"],
                        })
                      }
                      className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-800"
                    >
                      {BITMOJI_EYES.map((option) => (
                        <option key={option.id} value={option.id}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="text-xs font-bold text-slate-600">
                    Expression
                    <select
                      value={bitmojiConfig.mouth}
                      onChange={(event) =>
                        updateBitmojiConfig({
                          ...bitmojiConfig,
                          mouth: event.target.value as BitmojiConfig["mouth"],
                        })
                      }
                      className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-800"
                    >
                      {BITMOJI_MOUTHS.map((option) => (
                        <option key={option.id} value={option.id}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="text-xs font-bold text-slate-600">
                    Eyebrows
                    <select
                      value={bitmojiConfig.eyebrows}
                      onChange={(event) =>
                        updateBitmojiConfig({
                          ...bitmojiConfig,
                          eyebrows: event.target.value as BitmojiConfig["eyebrows"],
                        })
                      }
                      className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-800"
                    >
                      {BITMOJI_EYEBROWS.map((option) => (
                        <option key={option.id} value={option.id}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="text-xs font-bold text-slate-600">
                    Glasses
                    <select
                      value={bitmojiConfig.accessories}
                      onChange={(event) =>
                        updateBitmojiConfig({
                          ...bitmojiConfig,
                          accessories: event.target.value as BitmojiConfig["accessories"],
                        })
                      }
                      className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-800"
                    >
                      {BITMOJI_ACCESSORIES.map((option) => (
                        <option key={option.id} value={option.id}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="text-xs font-bold text-slate-600">
                    Facial hair
                    <select
                      value={bitmojiConfig.facialHair}
                      onChange={(event) =>
                        updateBitmojiConfig({
                          ...bitmojiConfig,
                          facialHair: event.target.value as BitmojiConfig["facialHair"],
                        })
                      }
                      className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-800"
                    >
                      {BITMOJI_FACIAL_HAIR.map((option) => (
                        <option key={option.id} value={option.id}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="text-xs font-bold text-slate-600">
                    Outfit
                    <select
                      value={bitmojiConfig.clothing}
                      onChange={(event) =>
                        updateBitmojiConfig({
                          ...bitmojiConfig,
                          clothing: event.target.value as BitmojiConfig["clothing"],
                        })
                      }
                      className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-800"
                    >
                      {BITMOJI_CLOTHING.map((option) => (
                        <option key={option.id} value={option.id}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="text-xs font-bold text-slate-600">
                    Outfit color
                    <select
                      value={bitmojiConfig.clothesColor}
                      onChange={(event) =>
                        updateBitmojiConfig({
                          ...bitmojiConfig,
                          clothesColor: event.target.value as BitmojiConfig["clothesColor"],
                        })
                      }
                      className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-800"
                    >
                      {BITMOJI_CLOTHES_COLORS.map((option) => (
                        <option key={option.id} value={option.id}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              </div>
            )}

            {/* Background Palette Selector */}
            <div className="border-t border-slate-100 pt-4">
              <div className="mb-2.5 flex items-center gap-1.5 text-xs font-bold text-slate-700">
                <Palette size={14} className="text-[#031c43]" />
                <span>Background Palette</span>
              </div>

              <div className="grid grid-cols-5 gap-2.5 sm:grid-cols-10">
                {AVATAR_BG_PRESETS.map((preset) => {
                  const active = selectedBg === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setSelectedBg(preset.id)}
                      title={preset.label}
                      aria-label={`Background ${preset.label}`}
                      aria-pressed={active}
                      className={`relative flex h-9 w-full items-center justify-center rounded-xl transition ${
                        preset.swatchClass
                      } ${
                        active
                          ? "ring-2 ring-[#031c43] ring-offset-2 scale-105"
                          : "hover:scale-105"
                      }`}
                    >
                      {active && (
                        <Check
                          size={15}
                          className={
                            preset.tone === "dark"
                              ? "text-white"
                              : "text-slate-900"
                          }
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              className="hidden"
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDrop}
              className={`flex w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-8 text-center transition ${
                dragActive
                  ? "border-[#031c43] bg-blue-50/70"
                  : "border-slate-200 bg-slate-50/60 hover:border-slate-300 hover:bg-slate-50"
              }`}
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-[#031c43] shadow-xs ring-1 ring-slate-200">
                <Upload size={20} />
              </div>
              <p className="mt-3 text-sm font-bold text-slate-900">
                {selectedFile
                  ? selectedFile.name
                  : "Click to choose or drag a photo here"}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                JPG, PNG, or WebP up to 4 MB. Square portraits work best.
              </p>
            </button>

            {currentAvatar.avatarUrl && !selectedFile && (
              <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50/70 px-4 py-3">
                <span className="text-xs font-medium text-slate-600">
                  Your current profile picture is active.
                </span>
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleResetDefault}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-bold text-rose-700 transition hover:bg-rose-50 disabled:opacity-50"
                >
                  <Trash2 size={13} />
                  <span>Remove</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Footer Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/70 px-5 py-3.5 sm:px-6">
        <div>
          {hasCustomAvatar && (
            <button
              type="button"
              disabled={saving}
              onClick={handleResetDefault}
              className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-200/70 hover:text-slate-900 disabled:opacity-50"
            >
              <RotateCcw size={13} />
              <span>Reset to Initials</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            disabled={saving}
            onClick={() => dialogRef.current?.close()}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50 sm:text-sm"
          >
            Cancel
          </button>

          {tab === "photo" ? (
            <button
              type="button"
              disabled={saving || !selectedFile}
              onClick={handleSavePhoto}
              className="inline-flex items-center gap-2 rounded-xl bg-[#031c43] px-4 py-2 text-xs font-bold text-white shadow-2xs transition hover:bg-blue-950 disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
            >
              {saving && <LoaderCircle size={15} className="animate-spin" />}
              <span>{saving ? "Uploading..." : "Save Photo"}</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={saving}
              onClick={handleSaveEmojiOrInitials}
              className="inline-flex items-center gap-2 rounded-xl bg-[#031c43] px-4 py-2 text-xs font-bold text-white shadow-2xs transition hover:bg-blue-950 disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
            >
              {saving && <LoaderCircle size={15} className="animate-spin" />}
              <span>{saving ? "Saving..." : "Save Avatar"}</span>
            </button>
          )}
        </div>
      </div>
    </dialog>
  );
}
