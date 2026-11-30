import { testTmp } from './test-harness.mjs';
const COVERED_STDLIBS = ['I32', 'U32', 'I64', 'U64', 'F32', 'F64', 'M32', 'M64', 'M128', 'Bool', 'Str', 'I31', 'V128'];

export function registerStdlibConformanceTests({ test, makeCompiler, assert, assertEq, assertNoErrors }) {
  test('stdlib conformance: scalar intrinsic golden results', async ({ ROOT }) => {
    const { instance } = await compileCases(ROOT, makeCompiler, assertNoErrors, scalarIntrinsicCases(), 'stdlib_scalar_intrinsics');
    await runCases(instance, scalarIntrinsicCases(), assert, assertEq);
  });

  test('stdlib conformance: mask/ref/Str/V128 intrinsic golden results (real wasm)', async ({ ROOT }) => {
    const cases = extendedIntrinsicCases();
    await assertStdlibCoverage(ROOT, [...scalarIntrinsicCases(), ...cases], assert);
    const compileOnly = cases.filter((c) => c.compileOnly);
    assert(compileOnly.length === 0, `compileOnly stdlib conformance case(s) are not allowed: ${compileOnly.map((c) => c.name).join(', ')}`);
    const executable = cases.filter((c) => !c.compileOnly);
    const { instance } = await compileCases(ROOT, makeCompiler, assertNoErrors, executable, 'stdlib_extended_intrinsics');
    await runCases(instance, executable, assert, assertEq);
  });
}

async function compileCases(ROOT, makeCompiler, assertNoErrors, cases, name, imports = {}) {
  const { instantiateNode } = await import('../src/selfhost/node.js');
  const compiler = await makeCompiler({ ROOT, target: 'normal' });
  const tmp = `${testTmp(ROOT)}/${name}.utu`;
  const { default: fs } = await import('node:fs/promises');
  await fs.mkdir(testTmp(ROOT), { recursive: true });

  const helpers = [...new Set(cases.flatMap((c) => c.helpers ?? []))].join('\n');
  const functions = cases.map((c) => `      fn ${c.name}(${c.params}) ${c.returnType} { return ${c.expr}; }`).join('\n');
  await fs.writeFile(tmp, `${helpers}
lib {
${functions}
    }
`);

  try {
    const doc = await compiler.compileFile(tmp);
    assertNoErrors(doc);
    const { exports } = await instantiateNode(doc.wasm, doc.spec, { root: ROOT });
    return { instance: { exports } };
  } finally {
    if (!process.env.KEEP_TEST_TMP) await fs.unlink(tmp).catch(() => {});
  }
}

async function runCases(instance, cases, assert, assertEq) {
  for (const c of cases) {
    const actual = instance.exports[c.name](...c.args);
    if (c.approx != null) {
      assert(Math.abs(actual - c.expected) <= c.approx, `${c.name}: expected ${c.expected}, got ${actual}`);
    } else {
      assertEq(actual, c.expected, `${c.name}: expected ${String(c.expected)}, got ${String(actual)}`);
    }
  }
}

async function assertStdlibCoverage(ROOT, cases, assert) {
  const { default: fs } = await import('node:fs/promises');
  const malformed = cases.filter((c) => c.stdlib == null || c.op == null);
  assert(malformed.length === 0, `malformed stdlib conformance case(s): ${malformed.map((c) => c.name ?? '<unnamed>').join(', ')}`);
  const covered = new Set(cases.map((c) => `${c.stdlib}:${c.op}`));
  const missing = [];
  for (const stdlib of COVERED_STDLIBS) {
    const src = await fs.readFile(`${ROOT}/std/${stdlib}.utu`, 'utf8');
    for (const op of declaredOps(src)) {
      if (!covered.has(`${stdlib}:${op}`)) missing.push(`${stdlib}:${op}`);
    }
  }
  assert(missing.length === 0, `missing stdlib golden case(s): ${missing.join(', ')}`);
}

function declaredOps(src) {
  const ops = [];
  const re = /\bfn\s+(?:&:)?([A-Za-z_][A-Za-z0-9_]*)\b/g;
  let match;
  while ((match = re.exec(src))) {
    // Build-mode probes are covered by the safe/unsafe compiler suites.
    if (match[1] !== 'checks') ops.push(match[1]);
  }
  return ops;
}

function scalarIntrinsicCases() {
  return [
    ...integerCases({ type: 'I32', signed: true, bigint: false, div: -3, rem: -1, shr: -4, ushr: 2147483644 }),
    ...integerCases({ type: 'U32', signed: false, bigint: false, div: 2000000000, rem: 2, shr: 1073741824, ushr: 1073741824 }),
    ...integerCases({ type: 'I64', signed: true, bigint: true, div: -3n, rem: -1n, shr: -4n, ushr: 9223372036854775804n }),
    ...integerCases({ type: 'U64', signed: false, bigint: true, div: 9223372036854775807n, rem: 1n, shr: 4611686018427387904n, ushr: 4611686018427387904n }),
    ...floatCases('F32', 0),
    ...floatCases('F64'),
    // F64's constants (its math methods are host calls, tested in test-stdlib.mjs).
    ...typedCases('F64', 'F64', [
      ['pi', { params: '', expr: 'F64.pi()', args: [] }, Math.PI],
      ['e', { params: '', expr: 'F64.e()', args: [] }, Math.E],
      ['inf', { params: '', expr: 'F64.inf()', args: [] }, Infinity],
      ['nan', { params: '', expr: 'if F64.nan().is_nan() { 1.0; } else { 0.0; }', args: [] }, 1],
    ], null, 'F64'),
  ];
}

function extendedIntrinsicCases() {
  return [
    ...maskCases32('M32'),
    ...maskCases64('M64'),
    ...boolCases(),
    ...strCases(),
    ...i31Cases(),
    ...v128Cases('V128'),
    ...v128Cases('M128'),
  ];
}

function integerCases({ type, signed, bigint, div, rem, shr, ushr }) {
  const word = (n) => bigint ? BigInt(n) : n;
  const neg = bigint ? -5n : -5;
  const bnot = bigint ? -1n : -1;
  const allOnes = bigint ? '18446744073709551615' : '0xFFFFFFFF';
  const highBit = bigint ? '0x8000000000000000' : '0x80000000';
  const addA = signed ? '10' : (bigint ? '9223372036854775807' : '4000000000');
  const addB = signed ? '-3' : (bigint ? '2' : '7');

  const cases = [
    ['add', bin(type, addA, addB, '+'), signed ? word(7) : (bigint ? -9223372036854775807n : -294967289)],
    ['sub', bin(type, '10', signed ? '-3' : '12', '-'), signed ? word(13) : word(-2)],
    ['mul', bin(type, signed ? '-7' : (bigint ? '4294967296' : '65536'), signed ? '6' : (bigint ? '4294967296' : '65536'), '*'), signed ? word(-42) : word(0)],
    ['div', bin(type, signed ? '-7' : (bigint ? '18446744073709551614' : '4000000000'), '2', '/'), div],
    ['rem', bin(type, signed ? '-7' : (bigint ? allOnes : '4000000001'), signed ? '2' : (bigint ? '2' : '3'), '%'), rem],
    ['band', bin(type, '42', '28', '&'), word(8)],
    ['bor', bin(type, '42', '28', '|'), word(62)],
    ['bxor', bin(type, '42', '28', '^'), word(54)],
    ['shl', bin(type, '3', '4', '<<'), word(48)],
    ['shr', bin(type, signed ? '-8' : highBit, '1', '>>'), shr],
    ['ushr', bin(type, signed ? '-8' : highBit, '1', '>>>'), ushr],
    ['eq', bin(type, '5', '5', '=='), true],
    ['ne', bin(type, '5', '6', '!='), true],
    ['lt', bin(type, signed ? '-1' : '1', signed ? '1' : allOnes, '<'), true],
    ['le', bin(type, signed ? '-1' : allOnes, signed ? '-1' : allOnes, '<='), true],
    ['gt', bin(type, signed ? '2' : allOnes, signed ? '-1' : '1', '>'), true],
    ['ge', bin(type, signed ? '2' : allOnes, signed ? '2' : allOnes, '>='), true],
    ['neg', unary(type, '5', '-a'), neg],
    ['bnot', unary(type, '0', '~a'), bnot],
  ];
  cases.push(
    ['clz', callUnary(type, 'clz', '16'), word(bigint ? 59 : 27)],
    ['ctz', callUnary(type, 'ctz', '16'), word(4)],
    ['popcnt', callUnary(type, 'popcnt', '0xF0F0'), word(8)],
  );
  return typedCases(type, type, cases, null, type);
}

function maskCases32(type) {
  return typedCases(type, type, [
    ['band', bin(type, '42', '28', '&'), 8],
    ['bor', bin(type, '42', '28', '|'), 62],
    ['bxor', bin(type, '42', '28', '^'), 54],
    ['bnot', unary(type, '0', '~a'), -1],
    ['shl', bin(type, '1', '31', '<<'), -2147483648],
    ['shr', bin(type, '0x80000000', '31', '>>'), 1],
    ['ushr', bin(type, '0x80000000', '31', '>>>'), 1],
    ['eq', bin(type, '0xF0F0', '0xF0F0', '=='), true],
    ['ne', bin(type, '0xF0F0', '0x0F0F', '!='), true],
  ], null, type);
}

function maskCases64(type) {
  return typedCases(type, type, [
    ['band', bin(type, '42', '28', '&'), 8n],
    ['bor', bin(type, '42', '28', '|'), 62n],
    ['bxor', bin(type, '42', '28', '^'), 54n],
    ['bnot', unary(type, '0', '~a'), -1n],
    ['shl', bin(type, '1', '63', '<<'), -9223372036854775808n],
    ['shr', bin(type, '0x8000000000000000', '63', '>>'), 1n],
    ['ushr', bin(type, '0x8000000000000000', '63', '>>>'), 1n],
    ['eq', bin(type, '0xF0F0', '0xF0F0', '=='), true],
    ['ne', bin(type, '0xF0F0', '0x0F0F', '!='), true],
  ], null, type);
}

function boolCases() {
  return typedCases('Bool', 'Bool', [
    ['eq', bin('Bool', 'true', 'true', '=='), true],
    ['ne', bin('Bool', 'true', 'false', '!='), true],
    ['and', bin('Bool', 'true', 'false', 'and'), false],
    ['or', bin('Bool', 'true', 'false', 'or'), true],
    ['xor', bin('Bool', 'true', 'false', 'xor'), true],
    ['not', unary('Bool', 'false', 'not a'), true],
  ], null, 'Bool');
}

function strCases() {
  return [
    stdCase('Str', 'add', 'std_str_add_len', '', 'I32', 'Str.len("ut" + "u")', [], 3),
    stdCase('Str', 'add', 'std_str_add_eq', '', 'I32', 'if "a" + "b" == "ab" { 1; } else { 0; }', [], 1),
    stdCase('Str', 'eq', 'std_str_eq', '', 'I32', 'if "same" == "same" { 1; } else { 0; }', [], 1),
    stdCase('Str', 'ne', 'std_str_ne', '', 'I32', 'if "same" != "diff" { 1; } else { 0; }', [], 1),
    stdCase('Str', 'len', 'std_str_len', '', 'I32', 'Str.len("hello")', [], 5),
    stdCase('Str', 'len', 'std_str_len_non_ascii', '', 'I32', 'Str.len("hé")', [], 2),
    stdCase('Str', 'slice', 'std_str_slice_roundtrip', '', 'I32', 'if Str.slice("hello", 1, 3) == "el" { 1; } else { 0; }', [], 1),
    stdCase('Str', 'slice_unchecked', 'std_str_slice_unchecked', '', 'Str', 'Str.slice_unchecked("hello", 1, 3)', [], 'el'),
    stdCase('Str', 'get', 'std_str_get', '', 'I32', 'Str.get("hello", 4)', [], 111),
    stdCase('Str', 'from_code_point', 'std_str_from_code_point', '', 'I32', 'if Str.from_code_point(65) + Str.from_code_point(128512) == "A😀" { 1; } else { 0; }', [], 1),
    stdCase('Str', 'lt', 'std_str_lt', '', 'I32', 'if "B" < "a" and "ab" < "b" and not ("a" < "a") { 1; } else { 0; }', [], 1),
    stdCase('Str', 'le', 'std_str_le', '', 'I32', 'if "a" <= "a" and "a" <= "ab" and not ("b" <= "a") { 1; } else { 0; }', [], 1),
    stdCase('Str', 'gt', 'std_str_gt', '', 'I32', 'if "b" > "ab" and not ("a" > "a") { 1; } else { 0; }', [], 1),
    stdCase('Str', 'ge', 'std_str_ge', '', 'I32', 'if "ab" >= "a" and "a" >= "a" and not ("A" >= "a") { 1; } else { 0; }', [], 1),
    stdCase('Str', 'compare', 'std_str_compare', '', 'I32', 'Str.compare("a", "b") * 100 + Str.compare("b", "b") * 10 + Str.compare("c", "b")', [], -99),
    stdCase('I32', 'min', 'std_i32_min', 'a: I32, b: I32', 'I32', 'I32.min(a, b)', [3, -4], -4),
    stdCase('I32', 'max', 'std_i32_max', 'a: I32, b: I32', 'I32', 'I32.max(a, b)', [3, -4], 3),
    stdCase('I32', 'abs', 'std_i32_abs', 'a: I32', 'I32', 'I32.abs(a)', [-7], 7),
    stdCase('I64', 'min', 'std_i64_min', 'a: I64, b: I64', 'I64', 'I64.min(a, b)', [3n, -4n], -4n),
    stdCase('I64', 'max', 'std_i64_max', 'a: I64, b: I64', 'I64', 'I64.max(a, b)', [3n, -4n], 3n),
    stdCase('I64', 'abs', 'std_i64_abs', 'a: I64', 'I64', 'I64.abs(a)', [-9n], 9n),
    // Unsigned order: all ones (-1 across the boundary) is the greatest.
    stdCase('U32', 'min', 'std_u32_min', 'a: U32, b: U32', 'U32', 'U32.min(a, b)', [-1, 3], 3),
    stdCase('U32', 'max', 'std_u32_max', 'a: U32, b: U32', 'U32', 'U32.max(a, b)', [-1, 3], 4294967295),
    stdCase('U64', 'min', 'std_u64_min', 'a: U64, b: U64', 'U64', 'U64.min(a, b)', [-1n, 3n], 3n),
    stdCase('U64', 'max', 'std_u64_max', 'a: U64, b: U64', 'U64', 'U64.max(a, b)', [-1n, 3n], 18446744073709551615n),
    stdCase('Str', 'from_codes', 'std_str_from_codes', '', 'I32', 'if Str.from_codes([72, 105, 33, 0], 3) == "Hi!" and Str.from_codes([1], 0) == "" { 1; } else { 0; }', [], 1),
  ];
}

function i31Cases() {
  return [
    stdCase('I31', 'from_i32', 'std_i31_from_i32_get_s', 'x: I32', 'I32', 'I31.get_s(I31.from_i32(x))', [123], 123),
    stdCase('I31', 'get_s', 'std_i31_get_s_sign', '', 'I32', 'I31.get_s(I31.from_i32(1073741824))', [], -1073741824),
    stdCase('I31', 'get_u', 'std_i31_get_u_sign', '', 'I32', 'I31.get_u(I31.from_i32(1073741824))', [], 1073741824),
    stdCase('I31', 'eq', 'std_i31_eq', '', 'I32', 'if I31.from_i32(7) == I31.from_i32(7) { 1; } else { 0; }', [], 1),
    stdCase('I31', 'ne', 'std_i31_ne', '', 'I32', 'if I31.from_i32(7) != I31.from_i32(8) { 1; } else { 0; }', [], 1),
  ];
}

function v128Cases(type) {
  const zero = `${type}.zero()`;
  const ones = `${type}.ones()`;
  const anyTrue = `${type}.any_true`;
  return [
    stdCase(type, 'zero', `std_${type}_zero`, '', 'I32', boolExpr(`${anyTrue}(${zero})`), [], 0),
    stdCase(type, 'ones', `std_${type}_ones`, '', 'I32', boolExpr(`${anyTrue}(${ones})`), [], 1),
    stdCase(type, 'band', `std_${type}_band_any`, '', 'I32', boolExpr(`${anyTrue}(${ones} & ${zero})`), [], 0),
    stdCase(type, 'bor', `std_${type}_bor_any`, '', 'I32', boolExpr(`${anyTrue}(${zero} | ${ones})`), [], 1),
    stdCase(type, 'bxor', `std_${type}_bxor_zero`, '', 'I32', boolExpr(`${anyTrue}(${ones} ^ ${ones})`), [], 0),
    stdCase(type, 'bnot', `std_${type}_bnot_zero`, '', 'I32', boolExpr(`${anyTrue}(~${zero})`), [], 1),
    stdCase(type, 'eq', `std_${type}_eq_any`, '', 'I32', boolExpr(`${anyTrue}(${ones} == ${ones})`), [], 1),
    stdCase(type, 'ne', `std_${type}_ne_any`, '', 'I32', boolExpr(`${anyTrue}(${ones} != ${zero})`), [], 1),
    stdCase(type, 'andnot', `std_${type}_andnot`, '', 'I32', boolExpr(`${anyTrue}(${type}.andnot(${ones}, ${ones}))`), [], 0),
    stdCase(type, 'bitselect', `std_${type}_bitselect`, '', 'I32', boolExpr(`${anyTrue}(${type}.bitselect(${ones}, ${zero}, ${ones}))`), [], 1),
    stdCase(type, 'any_true', `std_${type}_any_true`, '', 'I32', boolExpr(`${anyTrue}(${ones})`), [], 1),
  ];
}

function boolExpr(expr) {
  return `if ${expr} { 1; } else { 0; }`;
}

function floatCases(type, approx = null) {
  return typedCases(type, type, [
    ['add', bin(type, '1.5', '2.25', '+'), 3.75],
    ['sub', bin(type, '5.5', '2.25', '-'), 3.25],
    ['mul', bin(type, '-3.0', '2.5', '*'), -7.5],
    ['div', bin(type, '7.5', '2.5', '/'), 3],
    ['eq', bin(type, '1.5', '1.5', '=='), true],
    ['ne', bin(type, '1.5', '2.5', '!='), true],
    ['lt', bin(type, '-1.0', '1.0', '<'), true],
    ['le', bin(type, '-1.0', '-1.0', '<='), true],
    ['gt', bin(type, '2.0', '-1.0', '>'), true],
    ['ge', bin(type, '2.0', '2.0', '>='), true],
    ['neg', unary(type, '5.5', '-a'), -5.5],
    ['abs', callUnary(type, 'abs', '-4.5'), 4.5],
    ['sqrt', callUnary(type, 'sqrt', '9.0'), 3],
    ['ceil', callUnary(type, 'ceil', '2.25'), 3],
    ['floor', callUnary(type, 'floor', '2.75'), 2],
    ['trunc', callUnary(type, 'trunc', '-2.75'), -2],
    ['nearest', callUnary(type, 'nearest', '2.75'), 3],
    ['min', callBinary(type, 'min', '-2.0', '3.0'), -2],
    ['max', callBinary(type, 'max', '-2.0', '3.0'), 3],
    // Through the bits and back: covers bits() and from_bits.
    ['from_bits', { params: `a: ${type}`, expr: `${type}.from_bits(a.bits())`, args: [arg(type, '-2.5')] }, -2.5],
  ], approx, type);
}

function typedCases(type, returnType, cases, approx = null, stdlib = null) {
  return cases.map(([op, body, expected]) => {
    const boolReturn = typeof expected === 'boolean';
    return {
      stdlib,
      op,
      name: `std_${type}_${op}`,
      returnType: boolReturn ? 'I32' : returnType,
      params: body.params,
      expr: boolReturn ? `if ${body.expr} { 1; } else { 0; }` : body.expr,
      args: body.args,
      expected: boolReturn ? (expected ? 1 : 0) : type === 'U32' ? expected >>> 0 : type === 'U64' ? BigInt.asUintN(64, expected) : expected,
      approx,
    };
  });
}

function stdCase(stdlib, op, name, params, returnType, expr, args, expected) {
  return { stdlib, op, name, params, returnType, expr, args, expected };
}

function bin(type, a, b, op) {
  return { params: `a: ${type}, b: ${type}`, expr: `a ${op} b`, args: [arg(type, a), arg(type, b)] };
}

function unary(type, a, expr) {
  return { params: `a: ${type}`, expr, args: [arg(type, a)] };
}

function callUnary(type, op, a) {
  return { params: `a: ${type}`, expr: `${type}.${op}(a)`, args: [arg(type, a)] };
}

function callBinary(type, op, a, b) {
  return { params: `a: ${type}, b: ${type}`, expr: `${type}.${op}(a, b)`, args: [arg(type, a), arg(type, b)] };
}

function arg(type, value) {
  if (type === 'I64' || type === 'U64' || type === 'M64') return intLiteral(value);
  if (type === 'F32' || type === 'F64') return Number(value);
  if (type === 'Bool') return value === 'true' ? 1 : 0;
  return Number(intLiteral(value));
}

function intLiteral(value) {
  const text = String(value);
  const sign = text.startsWith('-') ? -1n : 1n;
  return sign * BigInt(text.startsWith('-') ? text.slice(1) : text);
}
