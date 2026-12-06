// Generates the Windows resources linked into BL.exe (icon, version info,
// manifest) as COFF .syso objects, plus PNG/ICO icons for the web app.
// Usage: node scripts/make-resources.mjs <version>
import sharp from 'sharp';
import fs from 'node:fs';

const version = process.argv[2] ?? '0.1.0';
const svg = fs.readFileSync('web/icon.svg');
const SIZES = [16, 24, 32, 48, 64, 128, 256];

// ---------------------------------------------------------------- icon images
async function iconImage(n) {
  if (n >= 128) return sharp(svg, { density: 384 }).resize(n, n).png().toBuffer();
  const { data } = await sharp(svg, { density: 384 }).resize(n, n).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const hdr = Buffer.alloc(40);
  hdr.writeUInt32LE(40, 0); hdr.writeInt32LE(n, 4); hdr.writeInt32LE(n * 2, 8); hdr.writeUInt16LE(1, 12); hdr.writeUInt16LE(32, 14);
  hdr.writeUInt32LE(0, 16); hdr.writeUInt32LE(n * n * 4, 20);
  const xor = Buffer.alloc(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const s = (y * n + x) * 4, d = ((n - 1 - y) * n + x) * 4; // bottom-up BGRA
    xor[d] = data[s + 2]; xor[d + 1] = data[s + 1]; xor[d + 2] = data[s]; xor[d + 3] = data[s + 3];
  }
  const andRow = Math.ceil(n / 32) * 4;
  return Buffer.concat([hdr, xor, Buffer.alloc(andRow * n)]);
}
const images = await Promise.all(SIZES.map(iconImage));

function groupIcon(ids) {
  const b = Buffer.alloc(6 + 14 * SIZES.length);
  b.writeUInt16LE(0, 0); b.writeUInt16LE(1, 2); b.writeUInt16LE(SIZES.length, 4);
  SIZES.forEach((n, i) => {
    const o = 6 + i * 14;
    b.writeUInt8(n >= 256 ? 0 : n, o); b.writeUInt8(n >= 256 ? 0 : n, o + 1); b.writeUInt8(0, o + 2); b.writeUInt8(0, o + 3);
    b.writeUInt16LE(1, o + 4); b.writeUInt16LE(32, o + 6); b.writeUInt32LE(images[i].length, o + 8); b.writeUInt16LE(ids[i], o + 12);
  });
  return b;
}

// .ico file (for the README/assets folder)
{
  const head = Buffer.alloc(6 + 16 * SIZES.length);
  head.writeUInt16LE(0, 0); head.writeUInt16LE(1, 2); head.writeUInt16LE(SIZES.length, 4);
  let off = head.length;
  SIZES.forEach((n, i) => {
    const o = 6 + i * 16;
    head.writeUInt8(n >= 256 ? 0 : n, o); head.writeUInt8(n >= 256 ? 0 : n, o + 1); head.writeUInt16LE(1, o + 4); head.writeUInt16LE(32, o + 6);
    head.writeUInt32LE(images[i].length, o + 8); head.writeUInt32LE(off, o + 12); off += images[i].length;
  });
  fs.mkdirSync('assets', { recursive: true });
  fs.writeFileSync('assets/BL.ico', Buffer.concat([head, ...images]));
  fs.writeFileSync('web/icon-256.png', images[SIZES.indexOf(256)]);
}

// ---------------------------------------------------------------- version info
const u16 = (s) => Buffer.from(s + '\0', 'utf16le');
const pad4 = (b) => (b.length % 4 ? Buffer.concat([b, Buffer.alloc(4 - (b.length % 4))]) : b);
function block(key, value, valueLength, type, children = []) {
  // header: wLength, wValueLength, wType, szKey, padding, value, padding, children
  let body = pad4(Buffer.concat([Buffer.alloc(6), u16(key)]));
  if (value) body = pad4(Buffer.concat([body, value]));
  for (const c of children) body = Buffer.concat([pad4(body), c]);
  body.writeUInt16LE(body.length, 0); body.writeUInt16LE(valueLength, 2); body.writeUInt16LE(type, 4);
  return body;
}
const [maj, min, pat] = version.split('.').map((x) => Number(x) || 0);
const ffi = Buffer.alloc(52);
ffi.writeUInt32LE(0xfeef04bd, 0); ffi.writeUInt32LE(0x00010000, 4);
ffi.writeUInt32LE((maj << 16) | min, 8); ffi.writeUInt32LE((pat << 16) | 0, 12);
ffi.writeUInt32LE((maj << 16) | min, 16); ffi.writeUInt32LE((pat << 16) | 0, 20);
ffi.writeUInt32LE(0x3f, 24); ffi.writeUInt32LE(0, 28); ffi.writeUInt32LE(0x00040004, 32); ffi.writeUInt32LE(1, 36);
const strings = { CompanyName: 'BL Project', FileDescription: 'BL - The Life Simulator', FileVersion: version, InternalName: 'BL', LegalCopyright: 'Original work. Released under the MIT licence.', OriginalFilename: 'BL.exe', ProductName: 'BL - The Life Simulator', ProductVersion: version };
const strBlocks = Object.entries(strings).map(([k, v]) => block(k, u16(v), v.length + 1, 1));
const translation = Buffer.alloc(4); translation.writeUInt16LE(0x0409, 0); translation.writeUInt16LE(1200, 2);
const versionInfo = block('VS_VERSION_INFO', ffi, 52, 0, [
  block('StringFileInfo', null, 0, 1, [block('040904B0', null, 0, 1, strBlocks)]),
  block('VarFileInfo', null, 0, 1, [block('Translation', translation, 4, 0)]),
]);

const manifest = Buffer.from(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<assembly xmlns="urn:schemas-microsoft-com:asm.v1" manifestVersion="1.0">
  <assemblyIdentity type="win32" name="BL.LifeSimulator" version="${maj}.${min}.${pat}.0"/>
  <description>BL - The Life Simulator</description>
  <trustInfo xmlns="urn:schemas-microsoft-com:asm.v3"><security><requestedPrivileges><requestedExecutionLevel level="asInvoker" uiAccess="false"/></requestedPrivileges></security></trustInfo>
  <compatibility xmlns="urn:schemas-microsoft-com:compatibility.v1"><application><supportedOS Id="{8e0f7a12-bfb3-4fe8-b9a5-48fd50a15a9a}"/></application></compatibility>
  <application xmlns="urn:schemas-microsoft-com:asm.v3"><windowsSettings><dpiAware xmlns="http://schemas.microsoft.com/SMI/2005/WindowsSettings">true/pm</dpiAware><dpiAwareness xmlns="http://schemas.microsoft.com/SMI/2016/WindowsSettings">PerMonitorV2</dpiAwareness></windowsSettings></application>
</assembly>
`, 'utf8');

// ---------------------------------------------------------------- resource tree → COFF
const RT_ICON = 3, RT_GROUP_ICON = 14, RT_VERSION = 16, RT_MANIFEST = 24;
const iconIds = SIZES.map((_, i) => i + 1);
const resources = [
  ...images.map((data, i) => ({ type: RT_ICON, id: iconIds[i], data })),
  { type: RT_GROUP_ICON, id: 1, data: groupIcon(iconIds) },
  { type: RT_VERSION, id: 1, data: versionInfo },
  { type: RT_MANIFEST, id: 1, data: manifest },
];

function buildRsrc() {
  const types = [...new Set(resources.map((r) => r.type))].sort((a, b) => a - b);
  // layout: root dir, type dirs, name dirs, lang dirs, data entries, data
  const dirSize = (n) => 16 + 8 * n;
  let off = dirSize(types.length);
  const typeOff = {}; for (const t of types) { typeOff[t] = off; off += dirSize(resources.filter((r) => r.type === t).length); }
  const nameOff = new Map(); for (const r of resources) { nameOff.set(r, off); off += dirSize(1); }
  const entryOff = new Map(); for (const r of resources) { entryOff.set(r, off); off += 16; }
  const dataOff = new Map(); for (const r of resources) { off = (off + 7) & ~7; dataOff.set(r, off); off += r.data.length; }
  const buf = Buffer.alloc((off + 7) & ~7);
  const dir = (at, ids, targets, isDir) => {
    buf.writeUInt16LE(ids.length, at + 14);
    ids.forEach((id, i) => { buf.writeUInt32LE(id, at + 16 + i * 8); buf.writeUInt32LE((targets[i] | (isDir ? 0x80000000 : 0)) >>> 0, at + 20 + i * 8); });
  };
  dir(0, types, types.map((t) => typeOff[t]), true);
  for (const t of types) {
    const rs = resources.filter((r) => r.type === t).sort((a, b) => a.id - b.id);
    dir(typeOff[t], rs.map((r) => r.id), rs.map((r) => nameOff.get(r)), true);
  }
  const relocs = [];
  for (const r of resources) {
    dir(nameOff.get(r), [0x0409], [entryOff.get(r)], false);
    const e = entryOff.get(r);
    buf.writeUInt32LE(dataOff.get(r), e); buf.writeUInt32LE(r.data.length, e + 4);
    relocs.push(e);
    r.data.copy(buf, dataOff.get(r));
  }
  return { buf, relocs };
}

function coff(machine, relType) {
  const { buf, relocs } = buildRsrc();
  const header = Buffer.alloc(20), section = Buffer.alloc(40);
  const rawOff = 20 + 40, relOff = rawOff + buf.length, symOff = relOff + relocs.length * 10;
  header.writeUInt16LE(machine, 0); header.writeUInt16LE(1, 2); header.writeUInt32LE(0, 4);
  header.writeUInt32LE(symOff, 8); header.writeUInt32LE(1, 12); header.writeUInt16LE(0, 16); header.writeUInt16LE(0, 18);
  section.write('.rsrc', 0, 'ascii'); section.writeUInt32LE(buf.length, 16); section.writeUInt32LE(rawOff, 20);
  section.writeUInt32LE(relOff, 24); section.writeUInt16LE(relocs.length, 32); section.writeUInt32LE(0x40000040, 36);
  const rel = Buffer.alloc(relocs.length * 10);
  relocs.forEach((r, i) => { rel.writeUInt32LE(r, i * 10); rel.writeUInt32LE(0, i * 10 + 4); rel.writeUInt16LE(relType, i * 10 + 8); });
  const sym = Buffer.alloc(18);
  sym.write('.rsrc', 0, 'ascii'); sym.writeUInt32LE(0, 8); sym.writeInt16LE(1, 12); sym.writeUInt16LE(0, 14); sym.writeUInt8(3, 16); sym.writeUInt8(0, 17);
  const strtab = Buffer.alloc(4); strtab.writeUInt32LE(4, 0);
  return Buffer.concat([header, section, buf, rel, sym, strtab]);
}

fs.writeFileSync('launcher/rsrc_windows_amd64.syso', coff(0x8664, 3));  // IMAGE_REL_AMD64_ADDR32NB
fs.writeFileSync('launcher/rsrc_windows_arm64.syso', coff(0xaa64, 2));  // IMAGE_REL_ARM64_ADDR32NB
console.log(`resources written for v${version}: ${resources.length} entries`);
