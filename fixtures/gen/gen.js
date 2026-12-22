// Emits [{ codec, hex, value }] cases encoded by the npm reference codecs.
// Buffers in `value` are hex strings; Uint32Arrays are plain number arrays.
const c = require('compact-encoding')

let seed = 0x9e3779b9
function rand() {
  // mulberry32: deterministic so the fixtures are reproducible
  seed = (seed + 0x6d2b79f5) | 0
  let t = seed
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const int = (n) => Math.floor(rand() * n)
const bytes = (n) => Buffer.from(Array.from({ length: n }, () => int(256)))
const pick = (a) => a[int(a.length)]

const cases = []
function add(codec, enc, value) {
  cases.push({ codec, hex: Buffer.from(c.encode(enc, value)).toString('hex'), value: c.decode(enc, c.encode(enc, value)) })
}

const uintEdges = [0, 1, 0xfc, 0xfd, 0xfe, 0xff, 0xffff, 0x10000, 0xffffffff, 0x100000000, 2 ** 53 - 1]
for (const n of uintEdges) add('uint', c.uint, n)
for (let i = 0; i < 20; i++) add('uint', c.uint, int(2 ** int(53)))

const widths = { uint8: 8, uint16: 16, uint24: 24, uint32: 32, uint32be: 32, uint40: 40, uint48: 48, uint56: 53, uint64: 53, uint64be: 53 }
for (const [name, bits] of Object.entries(widths)) {
  for (const n of [0, 1, 2 ** bits - 1, Math.floor(2 ** bits / 3)]) add(name, c[name], n)
}

for (const n of [0, -1, 1, -2, 2, 126, -127, 2 ** 51, -(2 ** 52), 2 ** 52 - 1]) add('int', c.int, n)
for (const n of [0, -1, 1, 63, -64]) add('int8', c.int8, n)
for (const n of [0, -1, 32767, -32768]) add('int16', c.int16, n)
for (const n of [0, -1, 2147483647, -2147483648]) add('int32', c.int32, n)
for (const n of [0, -1, 8388607, -8388608]) add('int24', c.int24, n)
for (const [name, bits] of [['int40', 40], ['int48', 48], ['int56', 53]]) {
  for (const n of [0, -1, 2 ** (bits - 1) - 1, -(2 ** (bits - 1))]) add(name, c[name], n)
}
for (const n of [0, -1, 2 ** 52 - 1, -(2 ** 52)]) add('int64', c.int64, n)

for (const n of [0, 1.5, -0.25, 3.4028234663852886e38, 1e-10]) add('float32', c.float32, n)
for (const n of [0, 1.5, -0.25, Math.PI, 1e300, -5e-324]) add('float64', c.float64, n)

add('bool', c.bool, true)
add('bool', c.bool, false)

for (const n of [0, 1, 252, 253, 300, 70000]) add('buffer', c.buffer, bytes(n))
add('optionalBuffer', c.optionalBuffer, null)
add('optionalBuffer', c.optionalBuffer, bytes(9))
for (const n of [0, 5, 400]) add('raw', c.raw, bytes(n))

for (const s of ['', 'hello', 'héllo wörld 🚀', 'x'.repeat(300), 'αβγ'.repeat(40)]) add('string', c.string, s)

add('fixed32', c.fixed32, bytes(32))
add('fixed64', c.fixed64, bytes(64))

for (const n of [0, 1, 7, 300]) add('uint32array', c.uint32array, new Uint32Array(Array.from({ length: n }, () => int(2 ** 32))))
for (const n of [0, 1, 8, 9, 70]) add('bitarray', c.bitarray, Array.from({ length: n }, () => rand() < 0.5))
add('array(uint)', c.array(c.uint), [0, 300, 70000, 2 ** 40])
add('array(string)', c.array(c.string), ['a', '', 'bcd'])
add('frame(string)', c.frame(c.string), 'framed')
add('frame(uint)', c.frame(c.uint), 0x123456)

for (const ip of ['127.0.0.1', '255.255.255.255', '10.0.40.100']) {
  add('ipv4', c.ipv4, ip)
  add('ip', c.ip, ip)
  add('ipAddress', c.ipAddress, { host: ip, port: int(65536) })
  add('ipv4Address', c.ipv4Address, { host: ip, port: int(65536) })
}
for (const ip of ['1:2:3:4:5:6:7:8', 'fe80::1', '::1', '2001:db8::ff00:42:8329']) {
  add('ipv6', c.ipv6, ip)
  add('ip', c.ip, ip)
  add('ipAddress', c.ipAddress, { host: ip, port: int(65536) })
  add('ipv6Address', c.ipv6Address, { host: ip, port: int(65536) })
}

process.stdout.write(
  JSON.stringify(
    cases,
    (k, v) => {
      if (v && v.type === 'Buffer' && Array.isArray(v.data)) return Buffer.from(v.data).toString('hex')
      if (v instanceof Uint32Array) return Array.from(v)
      if (v instanceof Uint8Array) return Buffer.from(v).toString('hex')
      return v
    },
    1
  ) + '\n'
)
