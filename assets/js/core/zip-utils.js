/* Dependency-free ZIP archive creation for browser Blob exports. */
export function crc32(bytes) {
      let crc = -1;

      for (const byte of bytes) {
        crc ^= byte;
        for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
      }

      return (crc ^ -1) >>> 0;
    }

export async function createZIP(entries) {
      const local = [];
      const central = [];
      const encoder = new TextEncoder();
      let offset = 0;

      for (const entry of entries) {
        const name = encoder.encode(entry.name);
        const data = new Uint8Array(await entry.blob.arrayBuffer());
        const checksum = crc32(data);

        const header = new Uint8Array(30 + name.length);
        const view = new DataView(header.buffer);
        view.setUint32(0, 0x04034b50, true);
        view.setUint16(4, 20, true);
        view.setUint16(6, 0x800, true);
        view.setUint16(12, 33, true);
        view.setUint32(14, checksum, true);
        view.setUint32(18, data.length, true);
        view.setUint32(22, data.length, true);
        view.setUint16(26, name.length, true);
        header.set(name, 30);
        local.push(header, data);
const directory = new Uint8Array(46 + name.length);
        const directoryView = new DataView(directory.buffer);
        directoryView.setUint32(0, 0x02014b50, true);
        directoryView.setUint16(4, 20, true);
        directoryView.setUint16(6, 20, true);
        directoryView.setUint16(8, 0x800, true);
        directoryView.setUint16(14, 33, true);
        directoryView.setUint32(16, checksum, true);
        directoryView.setUint32(20, data.length, true);
        directoryView.setUint32(24, data.length, true);
        directoryView.setUint16(28, name.length, true);
        directoryView.setUint32(42, offset, true);
        directory.set(name, 46);
        central.push(directory);

        offset += header.length + data.length;
      }
const end = new Uint8Array(22);
      const endView = new DataView(end.buffer);
      endView.setUint32(0, 0x06054b50, true);
      endView.setUint16(8, entries.length, true);
      endView.setUint16(10, entries.length, true);
      endView.setUint32(12, central.reduce((total, item) => total + item.length, 0), true);
      endView.setUint32(16, offset, true);

      return new Blob([...local, ...central, end], { type: "application/zip" });
    }
export function textEntry(name, content) {
      return { name, blob: new Blob([content], { type: "text/plain" }) };
     }
