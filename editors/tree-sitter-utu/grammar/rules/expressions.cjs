exports.buildExpressionRules = function buildExpressionRules() {
  return {
    _expr: ($) =>
      choice(
        $.literal,
        $.template_string,
        $.identifier,
        // Pipeline words remain identifiers where an expression starts.
        // In particular, `return count` returns the variable `count`.
        alias($._pipeline_name, $.identifier),
        $.tuple_expr,
        $.array_expr,
        $.paren_expr,
        $.range_expr,
        $.assert_expr,
        $.unary_expr,
        $.binary_expr,
        $.iterator_expr,
        $.else_expr,
        $.promoted_module_call_expr,
        // `M[A]` alone: M's promoted function, as a value. Where brackets
        // read both ways (`m[Array[T]].f()`), they are M's arguments.
        prec.dynamic(-1, $.instantiated_module_ref),
        $.type_member_expr,
        // `Dot`: a variant without fields, as a value.
        prec(-1, prec.dynamic(-2, $.type_ident)),
        $.null_expr,
        $.field_expr,
        $.optional_field_expr,
        $.index_expr,
        $.slice_expr,
        $.call_expr,
        $.new_expr,
        $.if_expr,
        $.promote_expr,
        $.try_expr,
        $.try_result_expr,
        $.match_expr,
        $.loop_match_expr,
        $.alt_expr,
        $.block_expr,
        $.for_expr,
        $.while_expr,
        $.break_expr,
        $.continue_expr,
        $.defer_expr,
        $.errdefer_expr,
        $.yield_expr,
        $.return_expr,
        $.bind_expr,
        $.struct_init,
        $.implicit_struct_init,
        $.assign_expr,
        $.closure_expr,
        $.await_expr,
        alias('fatal', $.fatal_expr),
        alias('prune', $.prune_expr),
        $.dsl_expr,
      ),

    _pipeline_name: _ => choice(
      'map', 'filter', 'flat_map', 'skip_while', 'take_while', 'each', 'any', 'all',
      'count_where', 'first_index', 'last_index', 'fold', 'scan', 'skip', 'take',
      'chain', 'repeat', 'zip', 'sort', 'min_by', 'max_by', 'first_where', 'reduce',
      'partition', 'collect', 'group_by', 'distinct_by', 'batched', 'windows',
      'bisect', 'sum', 'fast_sum', 'product', 'count',
    ),

    // Pipelines bind below arithmetic, above assignment. Parameters are
    // parenthesized so a capture's | can never be parsed as bitwise-or.
    iterator_expr: ($) => prec.left(1, seq(
      field('source', $._expr),
      choice(
        seq(field('op', choice('map', 'filter', 'flat_map', 'skip_while', 'take_while', 'each', 'any', 'all', 'count_where', 'first_index', 'last_index')), $.capture, $.block),
        seq(field('op', choice('fold', 'scan')), '(', field('param', $._expr), ')', $.capture, $.block),
        seq(field('op', choice('skip', 'take', 'chain', 'repeat')), '(', field('param', $._expr), ')'),
        seq(field('op', 'zip'), '(', field('param', $._expr), ')', $.capture, $.block),
        seq(field('op', choice('sort', 'min_by', 'max_by', 'first_where', 'reduce', 'partition')), optional(seq('(', field('element', $._type), ')')), $.capture, $.block),
        // (`collect(` begins its type, not a call of the pipeline.)
        prec(15, seq(field('op', 'collect'), '(', field('element', $._type), ')')),
        field('op', 'collect'),
        seq(field('op', choice('group_by', 'distinct_by')), '(', field('element', $._type), ',', field('key', $._type), ')', $.capture, $.block),
        seq(field('op', choice('batched', 'windows')), '(', field('element', $._type), ',', field('param', $._expr), ')'),
        seq(field('op', 'bisect'), $.capture, $.block),
        field('op', choice('sum', 'fast_sum', 'product', 'count')),
      ),
    )),

    // await p — suspend until the promise settles, then continue with its value.
    // Binds tighter than any binary operator so `await a + b` is `(await a) + b`,
    // matching JS.
    await_expr: ($) => prec.right(13, seq('await', $._expr)),

    // pm(x) { ... }            — one that may await
    // cl(x, y) { ... }         — parameter types come from the expectation
    // cl(x: I32) I32 { ... }   — annotated when there is no expectation to read
    //
    // The leading keyword is what keeps this unambiguous: `|…|` is already the
    // binder form for self-params, alt/promote arms, and `for` captures, and a
    // bare `|` is infix bitwise-or.  Captures are implicit, as in JS — scalars
    // are snapshot by value, GC references share the object.
    //
    // No return type means the next token after `)` is `{`, so one token of
    // lookahead separates "block" from "return type then block".
    closure_expr: ($) =>
      seq(choice('cl', 'pm'), '(', optional($.closure_param_list), ')', optional($.return_type), $.block),
    closure_param_list: ($) =>
      seq($.closure_param, repeat(seq(',', $.closure_param)), optional(',')),
    closure_param: ($) => seq($.identifier, optional(seq(':', $._type))),

    paren_expr: ($) => seq('(', $._expr, ')'),

    // (a..<b), (a...b): the integers in a range, as an iterator source.
    range_expr: ($) => seq('(', field('start', $._expr), field('kind', choice('...', '..<')), field('end', $._expr), ')'),

    // [a, b, c] — a WasmGC array, or a JS array where a declaration expects one
    array_expr: ($) =>
      seq('[', optional(seq($._expr, repeat(seq(',', $._expr)), optional(','))), ']'),

    // .{a, b, c}
    tuple_expr: ($) =>
      seq('.', '{', $._expr, repeat(seq(',', $._expr)), optional(','), '}'),

    new_expr: ($) => prec.right(15, seq('new', $._expr, '(', optional($.arg_list), ')')),

    // `Tag(i)`, `Meters(x)`: a scalar kind made from its base.
    call_expr: ($) => prec.left(14, seq(choice($._expr, $.type_ident), '(', optional($.arg_list), ')')),

    // TypeIdent.method or Module[T].method
    type_member_expr: ($) =>
      prec.left(14, seq(
        choice($.instantiated_module_ref, $.inline_module_type_path, $.qualified_type_ref, $._type_head),
        '.',
        choice($.identifier, $.type_ident),
      )),

    // T1.null — null reference for type T1
    null_expr: ($) => prec(15, seq($._type_head, '.', 'null')),

    promoted_module_call_expr: ($) =>
      prec.left(15, seq(
        $.module_name, $.module_type_arg_list, optional(seq('.', $.identifier)), '(', optional($.arg_list), ')',
      )),

    field_expr: ($) => prec.left(14, seq($._expr, '.', choice($.identifier, $.type_ident))),
    // a?.b — only in statements: the statement runs when `a` is present
    optional_field_expr: ($) => prec.left(14, seq($._expr, '?.', choice($.identifier, $.type_ident))),

    // a[i]
    index_expr: ($) => prec.left(14, seq($._expr, '[', $._expr, ']')),

    // a[start, end] — slice for str and array
    slice_expr: ($) => prec.left(14, seq($._expr, '[', $._expr, ',', $._expr, ']')),

    arg_list: ($) => seq($._expr, repeat(seq(',', $._expr)), optional(',')),

    assert_expr: ($) => prec.right(-2, seq('assert', $._expr)),

    unary_expr: ($) => prec.right(13, seq($.unary_op, $._expr)),
    unary_op: (_) => choice('-', 'not', '~'),

    // Precedence (high to low): ^ · * / % · + - · << >> >>> · & · | · == != < > <= >= · and · xor · or
    binary_expr: ($) =>
      choice(
        prec.right(12, seq($._expr, '^',                                       $._expr)),
        prec.left(11,  seq($._expr, choice('*', '/', '%'),                     $._expr)),
        prec.left(10,  seq($._expr, choice('+', '-'),                          $._expr)),
        prec.left(9,   seq($._expr, choice('<<', '>>', '>>>'),                 $._expr)),
        prec.left(8,   seq($._expr, '&',                                       $._expr)),
        prec.left(6,   seq($._expr, '|',                                       $._expr)),
        prec.left(5,   seq($._expr, choice('==', '!=', '<', '>', '<=', '>='), $._expr)),
        prec.left(4,   seq($._expr, 'and',                                     $._expr)),
        prec.left(3,   seq($._expr, 'xor',                                     $._expr)),
        prec.left(2,   seq($._expr, 'or',                                      $._expr)),
      ),

    // null fallback — `expr orelse default` (was `\` in v1; see the_future.md
    // "replace `\` with `orelse`")
    else_expr: ($) => prec.left(1, seq($._expr, 'orelse', $._expr)),

    global_member_expr: ($) => prec.left(14, seq($._type_head, '.', choice($.identifier, $.type_ident))),

    assign_expr: ($) =>
      prec.right(0, seq(
        choice($.identifier, alias($._pipeline_name, $.identifier), $.field_expr, $.optional_field_expr, $.index_expr, alias($.global_member_expr, $.type_member_expr)),
        choice('=', '+=', '-=', '*=', '/=', '%=', '<<=', '>>=', '>>>=', '&=', '|=', '^=', 'and=', 'or=', 'xor='),
        $._expr,
      )),

    if_expr: ($) =>
      prec.right(seq('if', $._expr, $.block, optional(seq('else', choice($.if_expr, $.block))))),

    // promote expr { |x| => expr, ~> fallback, }
    promote_expr: ($) =>
      seq(
        'promote',
        $._expr,
        '{',
        seq('|', $._binding_name, '|', '=>', $._expr, ','),
        optional(seq('~>', $._expr, ',')),
        '}',
      ),

    // try { ... } catch |e| { ... } — catches exceptions thrown by the host
    try_expr: ($) => seq('try', $.block, 'catch', optional(seq('|', $._binding_name, '|')), $.block),
    // try r — r's value when it is ok; else the function returns its error.
    // Binds like await. `try {…}` without catch is this, on a block's value.
    try_result_expr: ($) => prec.right(13, seq('try', $._expr)),

    // match on scalars; ~> is the default arm
    match_expr: ($) => seq('match', $._expr, '{', repeat($.match_arm), optional($.match_default), '}'),
    match_arm: ($) => seq($.match_lit, repeat(seq(',', $.match_lit)), '=>', $._expr, ','),
    match_default: ($) => seq('~>', $._expr, ','),
    // Zig-style switch loop: `continue v` re-dispatches on v, `break` leaves,
    // and an arm that finishes ends the loop. Lowers to loop + br_table.
    loop_match_expr: ($) => seq('loop', 'match', $._expr, '{', repeat($.match_arm), optional($.match_default), '}'),

    // alt on enum variants; ~> is the default arm
    alt_expr: ($) => seq('alt', $._expr, '{', repeat($.alt_arm), optional($.alt_default), '}'),
    // `A, B => e` binds neither.
    alt_arm: ($) => seq(choice(seq($._alt_pattern, optional(seq('|', $._binding_name, '|'))), seq($._alt_pattern, repeat1(seq(',', $._alt_pattern)))), '=>', $._expr, ','),
    _alt_pattern: ($) => choice($.type_ident, $.qualified_type_ref, alias($._variant_type_ref, $.qualified_type_ref)),
    alt_default: ($) => seq('~>', $._expr, ','),

    // `for (xs) |x| f(x)`: a body of one statement, a block of it.
    for_expr: ($) => prec.right(seq('for', '(', $.for_sources, ')', optional($.capture), choice(prec.dynamic(1, $.block), alias($._loop_line, $.block)))),
    _loop_line: ($) => prec(-100, $._expr),
    while_expr: ($) => seq('while', '(', optional($._expr), ')', $.block),
    for_sources: ($) => seq($.for_source, repeat(seq(',', $.for_source))),
    // `a..<b` / `a...b` count; a lone expression iterates an array's elements.
    for_source: ($) => prec(1, seq($._expr, optional(seq(choice('...', '..<'), $._expr)))),
    capture: ($) => seq('|', $._binding_name, repeat(seq(',', $._binding_name)), '|'),
    // A name a let or capture binds; `_` drops its value.
    _binding_name: ($) => choice($.identifier, alias('_', $.identifier)),

    block_expr: ($) => prec.right(seq(optional(seq($.identifier, ':')), $.block)),
    block: ($) => seq('{', repeat($._statement), '}'),
    // An expression, ended by a `;` or (`_statement_end`, src/scanner.c) a
    // line break the next line does not go on from, a `}`, or the end.
    _statement: ($) => choice(seq($._expr, $._end), ';'),
    _end: ($) => choice(';', $._statement_end),

    // `break` leaves a loop; `break label value` leaves the block `label: { … }` with a value.
    break_expr: ($) => prec.right(seq('break', optional(seq($.identifier, optional($._expr))))),
    continue_expr: ($) => prec.right(seq('continue', optional($._expr))),
    // defer expr — run when the enclosing block exits (end, return, break, continue).
    defer_expr: ($) => prec.right(seq('defer', $._expr)),
    // errdefer expr — like defer, run only when the function returns an error.
    errdefer_expr: ($) => prec.right(seq('errdefer', $._expr)),
    yield_expr: ($) => prec.right(seq('yield', $._expr)),
    // At pipeline precedence, prefer a value to an empty return followed by
    // a pipeline named `count`, `sum`, or `take`.
    return_expr: ($) => prec.right(1, seq('return', optional($._expr))),

    // A let takes the whole expression after `=` (`let x = a orelse b`).
    bind_expr: ($) => prec.right(-1, choice(
      seq('let', $._binding_name, optional(seq(':', $._type)), '=', $._expr),
      // let .{node, ty} = f(); takes a tuple apart.
      seq('let', $.tuple_pattern, '=', $._expr),
    )),
    tuple_pattern: ($) => seq('.', '{', $.identifier, repeat(seq(',', $.identifier)), optional(','), '}'),

    // Explicit struct init: T1 { field: expr, ... }
    struct_init: ($) =>
      choice(
        seq(
          choice($.type_ident, $.qualified_type_ref, alias($._variant_type_ref, $.qualified_type_ref)),
          '{',
          optional(seq($.field_init, repeat(seq(',', $.field_init)), optional(','))),
          '}',
        ),
        // `M.T { x: 1 }` from a capitalized module M: a field at least, since
        // `M.T {}` is the member `M.T` before an empty block.
        seq(
          alias($._capital_qualified_type_ref, $.qualified_type_ref),
          '{',
          seq($.field_init, repeat(seq(',', $.field_init)), optional(',')),
          '}',
        ),
      ),
    _capital_qualified_type_ref: ($) => seq(alias($._capital_module_ref, $.module_ref), '.', $.type_ident, optional(seq('.', $.type_ident))),
    _capital_module_ref: ($) => alias($._capital_module_name, $.module_name),
    _capital_module_name: ($) => prec(1, $.type_ident),
    // `T` before `.member`, `.null`, or a struct's `M.T {`: the conflict waits for `{`.
    _type_head: ($) => prec.dynamic(1, prec(1, $.type_ident)),
    // Implicit struct init (type inferred from &): &{ field: expr, ... }
    implicit_struct_init: ($) =>
      seq(
        $.promoted_type,
        '{',
        optional(seq($.field_init, repeat(seq(',', $.field_init)), optional(','))),
        '}',
      ),
    field_init: ($) => seq($.identifier, ':', $._expr),

    // DSL escape: @name/\ raw body \/
    dsl_expr: ($) => seq('@', $.identifier, $.dsl_body),
    // The payload is an anonymous `dsl_text` token, which editors inject the
    // DSL's own language into. The delimiters are anonymous `/\` and `\/`
    // tokens, so editors can colour them as the DSL's name.
    dsl_body: ($) => seq(alias($._dsl_open, '/\\'), optional(alias($._dsl_text, 'dsl_text')), alias($._dsl_close, '\\/')),
  };
};
