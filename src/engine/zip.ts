export interface ZipEntryInput {
  name: string;
  content: string | Uint8Array;
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

export function crc32Bytes(data: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < data.length; i++) {
    crc = CRC_TABLE[(crc ^ data[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function writeUint16LE(view: DataView, offset: number, val: number) {
  view.setUint16(offset, val & 0xffff, true);
}

function writeUint32LE(view: DataView, offset: number, val: number) {
  view.setUint32(offset, val >>> 0, true);
}

function dosDateTime(date: Date): { time: number; date: number } {
  const year = Math.max(1980, date.getFullYear());
  const time =
    ((date.getHours() & 0x1f) << 11) |
    ((date.getMinutes() & 0x3f) << 5) |
    ((date.getSeconds() >> 1) & 0x1f);
  const dosDate =
    (((year - 1980) & 0x7f) << 9) |
    (((date.getMonth() + 1) & 0x0f) << 5) |
    (date.getDate() & 0x1f);
  return { time, date: dosDate };
}

/**
 * Pure TypeScript PKZIP (STORE method 0) archive generator.
 * Produces standard cross-platform .zip archives with UTF-8 names & valid CRC32.
 */
export function buildZipBytes(entries: ZipEntryInput[], now = new Date()): Uint8Array {
  const encoder = new TextEncoder();
  const { time, date } = dosDateTime(now);

  interface Prepared {
    nameBytes: Uint8Array;
    data: Uint8Array;
    crc: number;
    offset: number;
  }

  const prepared: Prepared[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.name);
    const data =
      typeof entry.content === "string" ? encoder.encode(entry.content) : entry.content;
    const crc = crc32Bytes(data);
    prepared.push({ nameBytes, data, crc, offset });
    offset += 30 + nameBytes.length + data.length;
  }

  const centralStart = offset;
  let centralSize = 0;
  for (const p of prepared) {
    centralSize += 46 + p.nameBytes.length;
  }

  const totalSize = centralStart + centralSize + 22;
  const out = new Uint8Array(totalSize);
  const view = new DataView(out.buffer);

  // Local file headers + payloads
  for (const p of prepared) {
    let cur = p.offset;
    writeUint32LE(view, cur, 0x04034b50); cur += 4; // Local file header signature
    writeUint16LE(view, cur, 20); cur += 2;         // Version needed (2.0)
    writeUint16LE(view, cur, 0x0800); cur += 2;     // UTF-8 filename flag
    writeUint16LE(view, cur, 0); cur += 2;          // Compression method: STORE
    writeUint16LE(view, cur, time); cur += 2;       // Mod time
    writeUint16LE(view, cur, date); cur += 2;       // Mod date
    writeUint32LE(view, cur, p.crc); cur += 4;      // CRC-32
    writeUint32LE(view, cur, p.data.length); cur += 4; // Compressed size
    writeUint32LE(view, cur, p.data.length); cur += 4; // Uncompressed size
    writeUint16LE(view, cur, p.nameBytes.length); cur += 2; // Filename length
    writeUint16LE(view, cur, 0); cur += 2;          // Extra field length
    out.set(p.nameBytes, cur); cur += p.nameBytes.length;
    out.set(p.data, cur);
  }

  // Central directory headers
  let cdCursor = centralStart;
  for (const p of prepared) {
    writeUint32LE(view, cdCursor, 0x02014b50); cdCursor += 4; // Central dir sig
    writeUint16LE(view, cdCursor, 20); cdCursor += 2;         // Version made by
    writeUint16LE(view, cdCursor, 20); cdCursor += 2;         // Version needed
    writeUint16LE(view, cdCursor, 0x0800); cdCursor += 2;     // UTF-8 flag
    writeUint16LE(view, cdCursor, 0); cdCursor += 2;          // Method: STORE
    writeUint16LE(view, cdCursor, time); cdCursor += 2;       // Mod time
    writeUint16LE(view, cdCursor, date); cdCursor += 2;       // Mod date
    writeUint32LE(view, cdCursor, p.crc); cdCursor += 4;      // CRC-32
    writeUint32LE(view, cdCursor, p.data.length); cdCursor += 4; // Comp size
    writeUint32LE(view, cdCursor, p.data.length); cdCursor += 4; // Uncomp size
    writeUint16LE(view, cdCursor, p.nameBytes.length); cdCursor += 2; // Name len
    writeUint16LE(view, cdCursor, 0); cdCursor += 2;          // Extra len
    writeUint16LE(view, cdCursor, 0); cdCursor += 2;          // Comment len
    writeUint16LE(view, cdCursor, 0); cdCursor += 2;          // Disk number
    writeUint16LE(view, cdCursor, 0); cdCursor += 2;          // Internal attrs
    writeUint32LE(view, cdCursor, 0); cdCursor += 4;          // External attrs
    writeUint32LE(view, cdCursor, p.offset); cdCursor += 4;   // Local header offset
    out.set(p.nameBytes, cdCursor); cdCursor += p.nameBytes.length;
  }

  // End of central directory record
  writeUint32LE(view, cdCursor, 0x06054b50); cdCursor += 4;
  writeUint16LE(view, cdCursor, 0); cdCursor += 2;
  writeUint16LE(view, cdCursor, 0); cdCursor += 2;
  writeUint16LE(view, cdCursor, prepared.length); cdCursor += 2;
  writeUint16LE(view, cdCursor, prepared.length); cdCursor += 2;
  writeUint32LE(view, cdCursor, centralSize); cdCursor += 4;
  writeUint32LE(view, cdCursor, centralStart); cdCursor += 4;
  writeUint16LE(view, cdCursor, 0);

  return out;
}

export function createZipBlob(entries: ZipEntryInput[]): Blob {
  const bytes = buildZipBytes(entries);
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return new Blob([copy.buffer], { type: "application/zip" });
}
