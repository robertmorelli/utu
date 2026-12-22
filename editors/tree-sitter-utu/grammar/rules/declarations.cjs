exports.buildDeclarationRules = function buildDeclarationRules() {
  return {
    // Nominal qualifier: bare `tag`, `rec`, or `tag rec` prefix on struct/enum.
    // (Prior surface was `nom[tag, rec]`; flattened per the_future.md "use simpler
    // surface syntax for the common cases".)  IR shape unchanged: ir-nom-qualifier
    // with a `tags` attribute listing the markers in source order.
    nom_qualifier: ($) => repeat1($.nom_tag),
    nom_tag: (_) => choice('tag', 'rec'),

    // & refers to the promoted type inside a module body
    promoted_type: (_) => '&',

    // Modules
    module_decl: ($) =>
      seq('mod', $.module_name, optional($.module_type_param_list), '{', repeat($._module_item), '}'),
    module_name: ($) => choice($.identifier, $.type_ident),
    module_type_param_list: ($) =>
      seq('[', $.module_type_param, repeat(seq(',', $.module_type_param)), optional(','), ']'),
    // `T[Ord, Hash]`: T must implement the protocols listed, as a struct lists them.
    module_type_param: ($) => seq(optional(choice('in', 'out')), $.type_ident, optional($.impl_list)),
    module_ref: ($) => $.module_name,
    instantiated_module_ref: ($) => prec(2, seq($.module_name, $.module_type_arg_list)),
    module_type_arg_list: ($) => seq('[', $._type, repeat(seq(',', $._type)), optional(','), ']'),
    inline_module_type_path: ($) =>
      prec(3, seq($.module_name, $.module_type_arg_list, '.', $.type_ident)),

    // Protocol/type implementation list: [P1, P2], [&], or []
    impl_list: ($) =>
      seq(
        '[',
        optional(seq(
          $._impl_name,
          repeat(seq(',', $._impl_name)),
          optional(','),
        )),
        ']',
      ),
    // `P`, `&`, or `m.P` from module m.
    _impl_name: ($) => choice($.type_ident, alias($.identifier, $.type_ident), $.promoted_type, alias($._module_qualified_name, $.qualified_type_ref)),
    _module_qualified_name: ($) => seq($.module_ref, '.', $.type_ident),

    // Structs: nom? struct (TypeIdent | &) impl_list? : | field ...
    struct_decl: ($) =>
      seq(
        optional($.nom_qualifier),
        'struct',
        choice($.type_ident, $.promoted_type),
        optional($.impl_list),
        ':',
        repeat(seq('|', $.field)),
      ),
    field: ($) => seq($.identifier, ':', $._type),
    field_list: ($) => seq($.field, repeat(seq(',', $.field)), optional(',')),

    // Protocols: proto (TypeIdent | &) : | member ...
    proto_decl: ($) =>
      seq(
        'proto',
        choice($.type_ident, $.promoted_type),
        ':',
        repeat(seq('|', $.proto_member)),
      ),
    proto_member: ($) => choice($.proto_get_setter, $.proto_getter, $.proto_setter, $.proto_method),
    proto_getter: ($) => seq('get', $.identifier, ':', $._type),
    proto_setter: ($) => seq('set', $.identifier, ':', $._type),
    proto_get_setter: ($) => seq('get', 'set', $.identifier, ':', $._type),
    proto_method: ($) => seq($.identifier, '(', optional($.type_list), ')', $.return_type),

    // Enums (replaces type): nom? enum (TypeIdent | &) impl_list? : | Variant { fields }? ...
    enum_decl: ($) =>
      seq(
        optional($.nom_qualifier),
        'enum',
        // `enum(U8) Tag:` is an integer enum: field-less variants stored as U8.
        optional(seq('(', field('repr', $.type_ident), ')')),
        choice($.type_ident, $.promoted_type),
        optional($.impl_list),
        ':',
        repeat(seq('|', $.variant)),
      ),
    variant: ($) => seq($.type_ident, optional(choice(
      seq('{', optional($.field_list), '}'),
      // An integer enum's variant may set its value: `| Eof = 255`.
      seq('=', field('value', seq(optional('-'), $.int_lit))),
    ))),

    // Functions: fn name self? ( params? ) return_type (block | => expr)
    fn_decl: ($) => choice(
      seq('fn', $.fn_name, optional($.self_param), '(', optional($.param_list), ')', $.return_type, $._fn_body),
      seq('wn', $.fn_name, optional($.self_param), '(', optional($.param_list), ')', $.wutu_body),
      // `gn g(…) T { … }`: a generator of Ts, as `fn g(…) yield T` is.
      seq('gn', $.fn_name, optional($.self_param), '(', optional($.param_list), ')', alias($._yields, $.return_type), $._fn_body)),
    _yields: ($) => alias($._yielded, $.yield_type),
    _yielded: ($) => $._type,
    // `=> expr`: a block of that one expression, ended as a statement is.
    _fn_body: ($) => choice($.block, alias($._arrow_body, $.block)),
    _arrow_body: ($) => seq('=>', $._expr, $._end),
    fn_name: ($) =>
      choice(
        $.identifier,
        // `fn &(…)`: the mod's promoted function, called as `M[A](…)`
        $.promoted_type,
        seq(
          choice($.type_ident, $.promoted_type),
          optional($.module_type_arg_list),
          '.',
          $.identifier,
        ),
      ),
    self_param: ($) => seq('|', $.identifier, '|'),
    param_list: ($) => seq($.param, repeat(seq(',', $.param)), optional(',')),
    param: ($) => seq($.identifier, ':', $._type),
    return_type: ($) => $._type,
    // (`gn name() T { … yield v … }` declares a generator of T values: fn_decl.)
    type_list: ($) => seq($._type, repeat(seq(',', $._type))),

    // Global constant
    // (No type when the value names it: `let seen = StrMap[Bool].new()`.)
    global_decl: ($) => seq('let', $.identifier, choice(
      seq(':', $._type, '=', $._expr),
      seq('=', choice($.struct_init, $.promoted_module_call_expr, $.call_expr)),
    )),
    // `mem name: U8;` declares a resizable array of scalars that is its own
    // linear memory. `export mem` also exports that memory to the host.
    // `type NodeId = distinct I32;` is a new type with I32's representation:
    // a NodeId is not an I32, and converts only through NodeId(i) and .i32().
    distinct_decl: ($) => seq('type', field('name', $.type_ident), '=', 'distinct', field('base', $.type_ident)),
    // `const mem` rejects writes. An initializer fills it when the module is
    // instantiated: `= [1, 2, 3]`, `= @embed/\ file.bin \/`, or
    // `= @comptime/\ build() \/`, which runs build() during compilation.
    // `vec name: U8;` is the same array as a WasmGC array instead of a
    // memory: a module may have any number, but the host cannot see one, so
    // it is never exported.
    mem_decl: ($) => choice(
      seq(
        optional(field('export', 'export')),
        optional(field('const', 'const')),
        'mem', $.identifier, ':', $.type_ident,
        optional(seq('=', field('init', $._expr))),
      ),
      seq(
        optional(field('const', 'const')),
        field('vec', 'vec'), $.identifier, ':', $.type_ident,
        optional(seq('=', field('init', $._expr))),
      ),
    ),

    // Using: cross-file imports and within-file aliases
    using_decl: ($) =>
      seq(
        'using',
        $.module_name,
        optional($.module_type_arg_list),
        optional($.captured_module_name),
        // `using tour lazy from "./tour.utu"`: the module builds as its own chunk.
        optional(field('lazy', 'lazy')),
        optional(seq('from', $._from_path)),
      ),
    captured_module_name: ($) => seq('|', $.module_name, '|'),

    // Import path: either a quoted string or a platform:module URI token.
    // platform_path is a single atomic token (no internal whitespace) so it
    // cannot be confused with the ':' used in type annotations.
    // Examples: std:Array, node:fs, browser:dom, vscode_dev:workspace
    _from_path: ($) => choice($.string_lit, $.platform_path),
    platform_path: (_) => /[a-z][a-zA-Z0-9_]*:[A-Za-z][a-zA-Z0-9_]*/,

    // Operator overload: fn TypeIdent:opName |a, b| ReturnType { ... }
    // Unary:  fn TypeIdent:neg |a|    ReturnType { ... }
    // Binary: fn TypeIdent:add |a, b| ReturnType { ... }
    op_decl: ($) =>
      seq('fn', choice($.type_ident, $.promoted_type), ':', $.identifier, $.capture, $.return_type, $._fn_body),

    // Wasm-native type binding: type (TypeIdent | &) = @dsl/\ ... \/
    // Used to declare that the promoted type maps to a wasm intrinsic
    // (e.g. wasm array, externref, i31) rather than a utu struct or enum.
    type_decl: ($) => seq('type', choice($.type_ident, $.promoted_type), '=', $.dsl_expr),

    // Export forms
    // `lib { fn … }`: what JS calls; `main { … }`: the program.
    export_lib_decl: ($) => seq('lib', '{', repeat($._library_item), '}'),
    export_main_decl: ($) => seq('main', $.block),
    export_html_decl: ($) => seq('html', $.wutu_body),
    wutu_body: ($) => seq(alias($._wutu_open, '{'), optional(alias($._wutu_text, 'wutu_text')), alias($._wutu_close, '}')),

    // Tests and benchmarks
    test_decl: ($) => seq('test', $.string_lit, $.block),
    bench_decl: ($) =>
      seq('bench', $.string_lit, '{', repeat($._statement), $.measure_decl, '}'),
    measure_decl: ($) => seq('measure', $.block),
  };
};
