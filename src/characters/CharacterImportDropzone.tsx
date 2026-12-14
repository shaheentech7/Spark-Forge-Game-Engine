import React, { useRef, useState } from "react";
import { AlertCircle, Box, CheckCircle2, FileImage, Upload, X } from "lucide-react";
import { CustomCharacterRecord } from "../types/game";
import { uid } from "../templates/presets";
import { ImportedAssetRecord, saveCustomCharacter, saveImportedAsset } from "./characterStore";

interface CharacterImportDropzoneProps {
  onClose: () => void;
  onImported: (character: CustomCharacterRecord, addToScene: boolean) => void;
}

const IMAGE_EXTENSIONS = ["png", "jpg", "jpeg", "svg", "gif"] as const;
const MODEL_EXTENSIONS = ["glb", "gltf", "obj"] as const;

export const CharacterImportDropzone: React.FC<CharacterImportDropzoneProps> = ({
  onClose,
  onImported,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const processFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setErrorMsg(null);
    setStatusMsg(null);
    setBusy(true);

    try {
      const file = files[0];
      const ext = (file.name.split(".").pop() || "").toLowerCase();
      const baseName = file.name.replace(/\.[^.]+$/, "") || "Imported Character";

      if ((IMAGE_EXTENSIONS as readonly string[]).includes(ext)) {
        const format = ext === "jpeg" ? "jpg" : (ext as "png" | "jpg" | "svg" | "gif");
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ""));
          reader.onerror = () => reject(new Error("Could not read image file."));
          reader.readAsDataURL(file);
        });

        const assetId = uid("asset2d");
        const assetRec: ImportedAssetRecord = {
          id: assetId,
          name: baseName,
          assetKind: "2d-image",
          format,
          mimeType: file.type || `image/${format === "svg" ? "svg+xml" : format}`,
          dataUrl,
          createdAt: Date.now(),
        };
        await saveImportedAsset(assetRec);

        const charRec: CustomCharacterRecord = {
          id: uid("custom_2d"),
          name: baseName,
          category: "custom",
          kind: "player",
          behavior: "player",
          color: "#38bdf8",
          costumes: [
            {
              id: "costume1",
              name: "costume1",
              kind: "image",
              dataUrl,
            },
          ],
          character3D: {
            archetype: "humanoid",
            bodyColor: "#38bdf8",
            accentColor: "#f59e0b",
            headShape: "cube",
            size: 1,
            hat: "none",
            glasses: "none",
            cape: false,
          },
          imported2dAssetId: assetId,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };
        await saveCustomCharacter(charRec);
        setStatusMsg(`Imported "${baseName}" (2D ${format.toUpperCase()}) into My Characters!`);
        onImported(charRec, true);
        return;
      }

      if ((MODEL_EXTENSIONS as readonly string[]).includes(ext)) {
        const format = ext as "glb" | "gltf" | "obj";
        const assetId = uid("asset3d");
        let arrayBuffer: ArrayBuffer | undefined;
        let textContent: string | undefined;

        if (format === "glb") {
          arrayBuffer = await file.arrayBuffer();
          if (arrayBuffer.byteLength < 12) {
            throw new Error("That GLB file looks empty or damaged.");
          }
        } else {
          textContent = await file.text();
          if (!textContent.trim()) {
            throw new Error(`That ${format.toUpperCase()} file looks empty.`);
          }
        }

        const assetRec: ImportedAssetRecord = {
          id: assetId,
          name: baseName,
          assetKind: "3d-model",
          format,
          mimeType: file.type || "model/gltf-binary",
          arrayBuffer,
          textContent,
          createdAt: Date.now(),
        };
        await saveImportedAsset(assetRec);

        const fallbackSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><polygon points="60,16 102,38 102,84 60,104 18,84 18,38" fill="#f59e0b" stroke="#0f172a" stroke-width="4"/><polyline points="18,38 60,58 102,38" fill="none" stroke="#0f172a" stroke-width="3"/><line x1="60" y1="58" x2="60" y2="104" stroke="#0f172a" stroke-width="3"/></svg>`;

        const charRec: CustomCharacterRecord = {
          id: uid("custom_3d"),
          name: baseName,
          category: "custom",
          kind: "player",
          behavior: "player",
          color: "#f59e0b",
          costumes: [
            {
              id: "costume1",
              name: "costume1",
              kind: "svg",
              svgMarkup: fallbackSvg,
            },
          ],
          character3D: {
            archetype: "humanoid",
            bodyColor: "#f59e0b",
            accentColor: "#38bdf8",
            headShape: "cube",
            size: 1,
            hat: "none",
            glasses: "none",
            cape: false,
            importedAssetId: assetId,
            importedFormat: format,
          },
          imported3dAssetId: assetId,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };
        await saveCustomCharacter(charRec);
        setStatusMsg(`Imported "${baseName}" (3D ${format.toUpperCase()}) into My Characters!`);
        onImported(charRec, true);
        return;
      }

      setErrorMsg("Unsupported file type. Please choose PNG, JPG, SVG, GIF (2D) or GLB, GLTF, OBJ (3D).");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not import this file.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      data-testid="character-import-modal"
      className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="bg-[#111621] border border-slate-700 rounded-2xl shadow-2xl w-full max-w-lg p-5 text-slate-100 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display font-bold text-base text-amber-400">
            Import 2D Sprite or 3D Model
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close import modal"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            void processFiles(e.dataTransfer.files);
          }}
          onClick={() => fileInputRef.current?.click()}
          data-testid="character-import-dropzone"
          className={`border-2 border-dashed rounded-xl p-7 text-center cursor-pointer transition-colors space-y-2.5 ${
            dragging
              ? "border-amber-400 bg-amber-500/15"
              : "border-slate-700 bg-slate-900/60 hover:border-amber-500/70"
          }`}
        >
          <Upload className="w-9 h-9 mx-auto text-amber-400" />
          <div className="font-semibold text-sm">
            {busy ? "Saving asset to your browser..." : "Drag & drop a character file here, or click to browse"}
          </div>
          <div className="flex flex-wrap justify-center gap-2 text-[11px] text-slate-300">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-800 border border-slate-700">
              <FileImage className="w-3.5 h-3.5 text-sky-400" />
              2D: PNG, JPG, SVG, GIF
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-800 border border-slate-700">
              <Box className="w-3.5 h-3.5 text-amber-400" />
              3D: GLB, GLTF, OBJ
            </span>
          </div>
          <input
            ref={fileInputRef}
            data-testid="character-import-file-input"
            type="file"
            accept=".png,.jpg,.jpeg,.svg,.gif,.glb,.gltf,.obj"
            onChange={(e) => void processFiles(e.target.files)}
            className="hidden"
          />
        </div>

        {errorMsg && (
          <div className="flex items-start gap-2 p-2.5 rounded-lg bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {statusMsg && (
          <div className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{statusMsg}</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="px-2.5 py-1 rounded bg-emerald-500 text-slate-950 font-bold"
            >
              Done
            </button>
          </div>
        )}

        <p className="text-[11px] text-slate-400">
          Imported characters are saved locally in IndexedDB so they stay in your &ldquo;My Characters&rdquo; library even after refreshing.
        </p>
      </div>
    </div>
  );
};
