#!/usr/bin/env python3
"""Reads the resource section of a Windows .exe and prints its icons and
version strings. Used to verify the build without needing Windows."""
import struct, sys

def main(path):
    d = open(path, 'rb').read()
    pe = struct.unpack_from('<I', d, 0x3C)[0]
    assert d[pe:pe + 4] == b'PE\0\0', 'not a PE file'
    machine, nsec = struct.unpack_from('<HH', d, pe + 4)
    opt_size = struct.unpack_from('<H', d, pe + 20)[0]
    opt = pe + 24
    magic, = struct.unpack_from('<H', d, opt)
    subsystem, = struct.unpack_from('<H', d, opt + 68)
    dd = opt + (112 if magic == 0x20b else 96)
    rsrc_rva, rsrc_size = struct.unpack_from('<II', d, dd + 8 * 2)
    secs = []
    for i in range(nsec):
        o = opt + opt_size + i * 40
        name = d[o:o + 8].rstrip(b'\0').decode()
        vsize, va, rawsize, rawptr = struct.unpack_from('<IIII', d, o + 8)
        secs.append((name, va, vsize, rawptr, rawsize))
    def rva2off(rva):
        for n, va, vs, rp, rs in secs:
            if va <= rva < va + max(vs, rs):
                return rp + rva - va
        raise ValueError(hex(rva))
    print(f'machine=0x{machine:04x} subsystem={"GUI" if subsystem == 2 else subsystem} sections={[s[0] for s in secs]}')
    if not rsrc_rva:
        print('NO RESOURCES'); return 1
    base = rva2off(rsrc_rva)
    def entries(off):
        n1, n2 = struct.unpack_from('<HH', d, base + off + 12)
        for i in range(n1 + n2):
            nid, target = struct.unpack_from('<II', d, base + off + 16 + i * 8)
            yield nid, target
    found = {}
    for t, toff in entries(0):
        for nid, noff in entries(toff & 0x7fffffff):
            for lang, eoff in entries(noff & 0x7fffffff):
                drva, size = struct.unpack_from('<II', d, base + eoff)
                found.setdefault(t, []).append((nid, d[rva2off(drva):rva2off(drva) + size]))
    names = {3: 'RT_ICON', 14: 'RT_GROUP_ICON', 16: 'RT_VERSION', 24: 'RT_MANIFEST'}
    for t, items in sorted(found.items()):
        print(f'{names.get(t, t)}: {len(items)} item(s)')
    ver = found.get(16, [(0, b'')])[0][1]
    txt = ver.decode('utf-16le', errors='ignore')
    for key in ['CompanyName', 'FileDescription', 'FileVersion', 'ProductName', 'ProductVersion', 'OriginalFilename']:
        i = txt.find(key)
        if i >= 0:
            j = i + len(key)
            while j < len(txt) and txt[j] == '\0': j += 1
            k = txt.find('\0', j)
            print(f'  {key} = {txt[j:k]}')
    man = found.get(24, [(0, b'')])[0][1].decode('utf8', 'ignore')
    print('  manifest asInvoker:', 'asInvoker' in man)
    grp = found.get(14, [(0, b'')])[0][1]
    if grp:
        cnt = struct.unpack_from('<H', grp, 4)[0]
        sizes = [grp[6 + i * 14] or 256 for i in range(cnt)]
        print('  icon sizes:', sizes)
    return 0

if __name__ == '__main__':
    sys.exit(main(sys.argv[1]))
