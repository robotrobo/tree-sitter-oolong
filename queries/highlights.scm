; Tree-sitter highlight queries for lc.
; Maps AST nodes to highlight scopes used by Zed, Neovim, Helix, etc.

; ──── Comments ────────────────────────────────────────────────────────────
(line_comment) @comment

; ──── Keywords ────────────────────────────────────────────────────────────
[
  "def"
  "rec"
  "and"
  "data"
  "let"
  "in"
  "case"
  "of"
  "fix"
] @keyword

; ──── Lambda / arrow / pipe / equals — operators ─────────────────────────
[
  "\\"
  "."
  "->"
  "|"
  "="
  ";"
] @operator

; ──── Primitives ─────────────────────────────────────────────────────────
(primitive) @function.builtin

; ──── Constructors and types ─────────────────────────────────────────────
(constructor) @constructor
(pat_ctor name: (upper_ident) @constructor)
(ctor_decl name: (upper_ident) @constructor)
(type_con_nullary) @type
(type_app head: (upper_ident) @type)
(data_decl name: (upper_ident) @type.definition)

; ──── Type variables ─────────────────────────────────────────────────────
(type_var) @type.parameter
(data_decl params: (lower_ident) @type.parameter)

; ──── Definitions ────────────────────────────────────────────────────────
(def name: (lower_ident) @function)
(binding name: (lower_ident) @function)

; ──── Variables ──────────────────────────────────────────────────────────
(variable) @variable
(pat_var) @variable.parameter
(lambda param: (lower_ident) @variable.parameter)

; ──── Wildcards ──────────────────────────────────────────────────────────
(pat_wild) @variable.builtin

; ──── Literals ───────────────────────────────────────────────────────────
(nat_lit) @number
(char_lit) @character
(string_lit) @string
(_char_escape) @string.escape
(unit_lit) @constant.builtin

; ──── Punctuation ────────────────────────────────────────────────────────
[ "(" ")" ] @punctuation.bracket
