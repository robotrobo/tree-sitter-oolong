/**
 * Tree-sitter grammar for the oolong language. Source files end in `.tea`.
 *
 * Mirrors the surface grammar in src/parser.rs (chumsky combinators).
 * Differences:
 *   - Tree-sitter is whitespace-insensitive by default; we don't need
 *     newline separators between items because items start with `def`,
 *     `data`, or are a final expression with no leading keyword.
 *   - Application is left-associative juxtaposition, expressed via
 *     prec.left.
 *   - Comments and whitespace are skipped via `extras`.
 */

module.exports = grammar({
  name: 'oolong',

  extras: $ => [
    /\s+/,
    $.line_comment,
  ],

  word: $ => $.lower_ident,

  conflicts: $ => [
    [$.ctor_decl],
    [$._expr, $.application],
  ],

  rules: {
    source_file: $ => seq(
      repeat($._item),
      optional(field('main', $._expr)),
    ),

    // ────── Items ──────────────────────────────────────────────────────────

    _item: $ => choice(
      $.data_decl,
      $.def_rec,
      $.def,
    ),

    data_decl: $ => seq(
      'data',
      field('name', $.upper_ident),
      field('params', repeat($.lower_ident)),
      '=',
      sep1($.ctor_decl, '|'),
    ),

    ctor_decl: $ => seq(
      field('name', $.upper_ident),
      field('fields', repeat($._type_atom)),
    ),

    def: $ => seq(
      'def',
      field('name', $.lower_ident),
      '=',
      field('body', $._expr),
    ),

    def_rec: $ => seq(
      'def',
      'rec',
      field('binding', $.binding),
      repeat(seq('and', field('binding', $.binding))),
    ),

    binding: $ => seq(
      field('name', $.lower_ident),
      '=',
      field('body', $._expr),
    ),

    // ────── Type expressions ──────────────────────────────────────────────

    _type: $ => choice(
      $.type_arrow,
      $._type_app_or_atom,
    ),

    _type_app_or_atom: $ => choice(
      $.type_app,
      $._type_atom,
    ),

    type_arrow: $ => prec.right(seq(
      field('from', $._type_app_or_atom),
      '->',
      field('to', $._type),
    )),

    type_app: $ => seq(
      field('head', $.upper_ident),
      field('args', repeat1($._type_atom)),
    ),

    _type_atom: $ => choice(
      $.type_var,
      $.type_con_nullary,
      seq('(', $._type, ')'),
    ),

    type_var: $ => $.lower_ident,
    type_con_nullary: $ => $.upper_ident,

    // ────── Expressions ──────────────────────────────────────────────────
    //
    // Layered to handle "lambda body extends rightward":
    //   _expr        = the longest expression form (lambda, let, case, fix)
    //                  or a fall-through to applications.
    //   _app_or_atom = a left-associative chain of applications, or just an atom.
    //   _atom        = paren-wrapped expr, literals, vars, ctors, primitives.
    //
    // Lambdas, let, case, fix can only appear at the top of an expression
    // OR inside parens. Application chains cannot have those as head — they
    // must be parenthesised first. This matches the language's surface rule.

    _expr: $ => choice(
      $.lambda,
      $.let_rec_in,
      $.let_in,
      $.case_expr,
      $.fix_expr,
      $._app_or_atom,
    ),

    _app_or_atom: $ => choice(
      $.application,
      $._atom,
    ),

    application: $ => prec.left(seq(
      field('fn', $._app_or_atom),
      field('arg', $._atom),
    )),

    _atom: $ => choice(
      $.unit_lit,
      $.char_lit,
      $.string_lit,
      $.nat_lit,
      $.constructor,
      $.primitive,
      $.variable,
      seq('(', $._expr, ')'),
    ),

    lambda: $ => seq(
      '\\',
      field('param', $.lower_ident),
      '.',
      field('body', $._expr),
    ),

    let_in: $ => prec.right(seq(
      'let',
      field('binding', $.binding),
      repeat(seq('and', field('binding', $.binding))),
      'in',
      field('body', $._expr),
    )),

    let_rec_in: $ => prec.right(seq(
      'let',
      'rec',
      field('binding', $.binding),
      repeat(seq('and', field('binding', $.binding))),
      'in',
      field('body', $._expr),
    )),

    case_expr: $ => prec.right(seq(
      'case',
      field('scrutinee', $._expr),
      'of',
      sep1($.case_arm, ';'),
    )),

    case_arm: $ => seq(
      field('pat', $._pattern),
      '->',
      field('body', $._expr),
    ),

    fix_expr: $ => seq(
      'fix',
      field('inner', $._atom),
    ),

    // ────── Patterns ─────────────────────────────────────────────────────

    _pattern: $ => choice(
      $.pat_wild,
      $.pat_lit,
      $.pat_ctor,
      $.pat_var,
      seq('(', $._pattern, ')'),
    ),

    pat_wild: $ => '_',
    pat_lit: $ => $.nat_lit,
    pat_var: $ => $.lower_ident,
    pat_ctor: $ => seq(
      field('name', $.upper_ident),
      field('args', repeat($._pat_atom)),
    ),

    _pat_atom: $ => choice(
      $.pat_wild,
      $.pat_lit,
      $.pat_var,
      $.upper_ident,                        // nullary ctor as atom
      seq('(', $._pattern, ')'),
    ),

    // ────── Atoms / literals ─────────────────────────────────────────────

    unit_lit: $ => seq('(', ')'),

    nat_lit: $ => /[0-9]+/,

    char_lit: $ => seq(
      '\'',
      choice($._char_escape, /[^'\\\n]/),
      '\'',
    ),

    string_lit: $ => seq(
      '"',
      repeat(choice($._char_escape, /[^"\\\n]/)),
      '"',
    ),

    _char_escape: $ => /\\[ntr\\'"0]/,

    constructor: $ => $.upper_ident,
    variable: $ => $.lower_ident,

    primitive: $ => choice(
      'succ', 'pred', 'add', 'sub', 'mul', 'ifz',
      'pure', 'bind', 'print', 'readNat',
      'printChar', 'readChar', 'charToNat', 'natToChar', 'eqChar',
    ),

    // ────── Identifiers ──────────────────────────────────────────────────

    lower_ident: $ => /[a-z_][a-zA-Z0-9_]*/,
    upper_ident: $ => /[A-Z][a-zA-Z0-9_]*/,

    // ────── Comments ─────────────────────────────────────────────────────

    line_comment: $ => /--[^\n]*/,
  },
});

/**
 * Helper: separated list of `rule` by `separator`, at least one occurrence.
 */
function sep1(rule, separator) {
  return seq(rule, repeat(seq(separator, rule)));
}
