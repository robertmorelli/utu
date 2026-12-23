exports.buildTypeRules = function buildTypeRules() {
  const typeName = ($) => choice($.type_ident, alias($.identifier, $.type_ident));

  return {
    _type: ($) => choice($.nullable_type, $._base_type),
    nullable_type: ($) => seq('?', $._base_type),
    _base_type: ($) => choice($.ref_type, $.func_type, $.closure_type, $.paren_type, $.promoted_type, $.tuple_type, $.type_binder),
    // `fn max(a: $T, b: T) T`: T is the type of the argument for a, at each call.
    type_binder: ($) => seq('$', $.type_ident),
    // .{I32, Tag} — several values at once, as a function's result. Tuples
    // live in locals and wasm results only; they are never stored.
    tuple_type: ($) => seq('.', '{', $._type, repeat(seq(',', $._type)), optional(','), '}'),
    ref_type: ($) =>
      choice(
        typeName($),
        $.qualified_type_ref,
        alias($._variant_type_ref, $.qualified_type_ref),
        $.instantiated_module_ref,
      ),
    qualified_type_ref: ($) =>
      choice(
        seq($.module_ref, '.', typeName($)),
        seq($.instantiated_module_ref, '.', typeName($)),
      ),
    // M.E.V: the variant V of M's enum E, where a type or variant goes.
    _variant_type_ref: ($) =>
      choice(
        seq($.module_ref, '.', typeName($), '.', $.type_ident),
        seq($.instantiated_module_ref, '.', typeName($), '.', $.type_ident),
      ),
    // fun(...) — function pointer.  Has no environment and cannot be written
    // inline; a `fun` value is produced by naming a declared `fn`, or by an
    // @es import declaration.
    func_type: ($) => seq('fun', '(', optional($.type_list), ')', $.return_type),
    // cl(...), or pm(...) for one that may await — closure.  Always an externref to a JS function so that any
    // closure can be handed to any JS callback with no marshalling.  Written
    // inline as `cl(x) { ... }`; see closure_expr.  A `fun` decays to a `cl`
    // implicitly (the only two coercions in the language are this and nullable
    // widening).
    closure_type: ($) => seq(choice('cl', 'pm'), '(', optional($.type_list), ')', $.return_type),
    paren_type: ($) => seq('(', $._type, ')'),
  };
};
