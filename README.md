# compact-encoding-rs

Rust port of [compact-encoding](https://github.com/holepunchto/compact-encoding), byte-compatible
with the npm package. It holds only the wire primitives; each protocol crate owns its messages.

```rust
use compact_encoding::{decode, encode};

let names = vec!["a".to_string(), "bcd".to_string()];
let bytes = encode(&names);
assert_eq!(&bytes[..], b"\x02\x01a\x03bcd");
assert_eq!(decode::<Vec<String>>(bytes).unwrap(), names);
```

- `Writer` / `Reader`: every primitive (`uint`, fixed-width ints, zig-zag ints, floats, `bool`,
  `buffer`, `optionalBuffer`, `raw`, `string`, `fixed(n)`, `uint32array`, `bitarray`, `array`,
  `frame`, `ipv4`/`ipv6`/`ip`/`ipAddress`).
- `Codec`: positional encoding for a type. Implemented for `u64` (uint), `bool`, `String`,
  `Bytes` (buffer), `[u8; N]` (fixed) and `Vec<T>` (array).

Protocol messages live with their protocols: `hypercore::messages` in `hypercore-rs`, `Manifest`
and `Node` in `hypercore-storage-rs`, and `protomux::control` in `protomux-rs`.

Decoding reads from `bytes::Bytes`, so buffer fields are zero-copy slices of the input. As in JS,
decoders accept non-minimal uints, ignore trailing bytes and treat any `bool` byte other than `1`
as `false`.

Not ported: `json`, `ndjson`, `any`, `date`, `biguint`/`bigint`, `lexint` and the non-UTF-8
string encodings.

## Deviations from npm

`Writer` remains infallible. npm accepts `uint`, `uint56`, `uint64`, and `uint64be`
only through 2^53-1, and `int` and `int64` only from -2^52 through 2^52-1; larger
Rust values produce bytes no JS peer can decode.

## Compatibility

`fixtures/golden.json` holds 180+ cases encoded by npm `compact-encoding` 3.5.2. `cargo test`
decodes every case to the JS value and re-encodes it to identical bytes. Regenerate with:

```sh
cd fixtures/gen && npm install && npm run gen
```

`tests/allocations.rs` checks that 10,000 shared-buffer decodes allocate nothing
and return pointers into the input, while 10,000 buffer encodes allocate one
output each. The counter is local to the test thread, excluding test-harness
activity. This already uses zero-copy `Bytes` slices; no pool or new codec API
is needed.

## License

MIT OR Apache-2.0
