interface Node {
    line: number;
}
interface NumberLit extends Node {
    kind: 'NumberLit';
    value: number;
}
interface StringLit extends Node {
    kind: 'StringLit';
    value: string;
}
interface BoolLit extends Node {
    kind: 'BoolLit';
    value: boolean;
}
interface NullLit extends Node {
    kind: 'NullLit';
}
interface ListLit extends Node {
    kind: 'ListLit';
    items: Expr[];
}
interface DictLit extends Node {
    kind: 'DictLit';
    entries: {
        key: string;
        value: Expr;
    }[];
}
interface Ident extends Node {
    kind: 'Ident';
    name: string;
}
/** Binary op. op ∈ + - * / %  ==  !=  <  >  <=  >=  na  au  */
interface Binary extends Node {
    kind: 'Binary';
    op: BinOp;
    left: Expr;
    right: Expr;
}
type BinOp = '+' | '-' | '*' | '/' | '%' | '==' | '!=' | '<' | '>' | '<=' | '>=' | 'na' | 'au';
/** Unary op. op ∈ -  sio  */
interface Unary extends Node {
    kind: 'Unary';
    op: '-' | 'sio';
    operand: Expr;
}
/** Function call: salamu("Asha") — also builtins like idadi(x). */
interface Call extends Node {
    kind: 'Call';
    callee: string;
    args: Expr[];
}
/** List/dict index: orodha[0]  (bracket access). */
interface Index extends Node {
    kind: 'Index';
    target: Expr;
    index: Expr;
}
/** Member access: mtu.jina  (dot access on a Kamusi). */
interface Member extends Node {
    kind: 'Member';
    target: Expr;
    name: string;
}
type Expr = NumberLit | StringLit | BoolLit | NullLit | ListLit | DictLit | Ident | Binary | Unary | Call | Index | Member;
interface VarDecl extends Node {
    kind: 'VarDecl';
    name: string;
    value: Expr;
}
interface Assign extends Node {
    kind: 'Assign';
    target: Ident | Index | Member;
    value: Expr;
}
interface Print extends Node {
    kind: 'Print';
    value: Expr;
}
interface Input extends Node {
    kind: 'Input';
    prompt: Expr;
    name: string;
}
interface If extends Node {
    kind: 'If';
    cond: Expr;
    then: Stmt[];
    otherwise: Stmt[] | null;
}
interface ForEach extends Node {
    kind: 'ForEach';
    varName: string;
    iterable: Expr;
    body: Stmt[];
}
interface ForRange extends Node {
    kind: 'ForRange';
    varName: string;
    from: Expr;
    to: Expr;
    body: Stmt[];
}
interface While extends Node {
    kind: 'While';
    cond: Expr;
    body: Stmt[];
}
interface FuncDecl extends Node {
    kind: 'FuncDecl';
    name: string;
    params: string[];
    body: Stmt[];
}
interface Return extends Node {
    kind: 'Return';
    value: Expr | null;
}
interface Try extends Node {
    kind: 'Try';
    body: Stmt[];
    handler: Stmt[];
}
interface Import extends Node {
    kind: 'Import';
    module: string;
    isFile: boolean;
}
interface ListAdd extends Node {
    kind: 'ListAdd';
    item: Expr;
    list: Expr;
}
interface ListRemove extends Node {
    kind: 'ListRemove';
    item: Expr;
    list: Expr;
}
interface FileWrite extends Node {
    kind: 'FileWrite';
    data: Expr;
    path: Expr;
}
interface FileRead extends Node {
    kind: 'FileRead';
    path: Expr;
    name: string;
}
interface ExprStmt extends Node {
    kind: 'ExprStmt';
    expr: Expr;
}
type Stmt = VarDecl | Assign | Print | Input | If | ForEach | ForRange | While | FuncDecl | Return | Try | Import | ListAdd | ListRemove | FileWrite | FileRead | ExprStmt;
interface Program {
    kind: 'Program';
    body: Stmt[];
}

type Awamu = 'kupima' | 'kuchanganua' | 'kutekeleza';
declare class SnilError extends Error {
    ujumbe: string;
    line: number;
    awamu: Awamu;
    dokezo?: string | undefined;
    constructor(ujumbe: string, // the Kiswahili message
    line: number, // 1-based source line (0 = unknown)
    awamu: Awamu, dokezo?: string | undefined);
    /** Human-facing rendering, e.g. "Mstari 3: Neno halijatambulika 'jna'. dokezo: ..." */
    toString(): string;
}

interface SnilIO {
    /** Sink for `onyesha` output (one logical line per call). */
    andika: (text: string) => void;
    /** Source for `uliza` input (synchronous). Default may return ''. */
    uliza: (prompt: string) => string;
    /** Virtual file read for `soma`. */
    somaFaili?: (path: string) => string;
    /** Virtual file write for `andika ... kwenye`. */
    andikaFaili?: (path: string, data: string) => void;
    /** Resolve `leta "jina"` → the imported module's SNIL source (null if missing). */
    somaModuli?: ModuleResolver;
}
/** Resolves a SNIL module name → its source. Browser → in-memory workspace; CLI → filesystem. */
type ModuleResolver = (name: string) => string | null;
interface RunResult {
    output: string;
    error: SnilError | null;
}

declare enum T {
    NUMBER = "NUMBER",
    STRING = "STRING",
    IDENT = "IDENT",
    ONYESHA = "ONYESHA",// print / output
    WEKA = "WEKA",// declare:  weka X kuwa <expr>
    KUWA = "KUWA",// "be" (declaration + input binding)
    ULIZA = "ULIZA",// input:    uliza "..." kuwa X
    IKIWA = "IKIWA",// if
    BASI = "BASI",// then
    VINGINEVYO = "VINGINEVYO",// else
    MWISHO = "MWISHO",// universal block-end
    KWA = "KWA",// for (kwa kila ...)
    KILA = "KILA",// each
    KATIKA = "KATIKA",// in   (for-each over a list)
    KUTOKA = "KUTOKA",// from (range start; also "ondoa X kutoka Y")
    HADI = "HADI",// to   (range end)
    WAKATI = "WAKATI",// while
    KAZI = "KAZI",// function
    RUDISHA = "RUDISHA",// return
    LETA = "LETA",// import module
    JARIBU = "JARIBU",// try
    KOSA = "KOSA",// catch/except
    KWELI = "KWELI",// boolean true
    SIKWELI = "SIKWELI",// boolean false (literal: si_kweli)
    TUPU = "TUPU",// null
    NA = "NA",// logical and
    AU = "AU",// logical or
    SIO = "SIO",// logical not
    ONGEZA = "ONGEZA",// list add:    ongeza X kwenye Y
    ONDOA = "ONDOA",// list remove: ondoa X kutoka Y
    KWENYE = "KWENYE",// "into" (ongeza ... kwenye list; andika ... kwenye file)
    ANDIKA = "ANDIKA",// write file:  andika data kwenye "f.txt"
    SOMA = "SOMA",// read file:   soma "f.txt" kuwa X
    PLUS = "PLUS",
    MINUS = "MINUS",
    STAR = "STAR",
    SLASH = "SLASH",
    PERCENT = "PERCENT",
    ASSIGN = "ASSIGN",// =
    EQ = "EQ",// ==
    NEQ = "NEQ",// !=
    LT = "LT",
    GT = "GT",
    LTE = "LTE",
    GTE = "GTE",
    LPAREN = "LPAREN",
    RPAREN = "RPAREN",
    LBRACKET = "LBRACKET",
    RBRACKET = "RBRACKET",
    LBRACE = "LBRACE",
    RBRACE = "RBRACE",
    COMMA = "COMMA",
    COLON = "COLON",
    DOT = "DOT",
    NEWLINE = "NEWLINE",
    EOF = "EOF"
}
interface Token {
    type: T;
    value: string;
    line: number;
    col: number;
}

declare function tokenize(source: string): Token[];

/** Source → AST (tokenize + parse). Throws SnilError on lexical/syntax errors. */
declare function parse(source: string): Program;
/** Run SNIL source. Captures `onyesha` output; never throws — errors come back in Kiswahili. */
declare function run(source: string, io?: Partial<SnilIO>): RunResult;
/** Source → equivalent Python (first compilation target). Throws SnilError on syntax errors. */
declare function toPython(source: string, somaModuli?: ModuleResolver): string;
/** Source → equivalent JavaScript (ES2020, runnable via `node`). Throws SnilError on syntax errors. */
declare function toJS(source: string, somaModuli?: ModuleResolver): string;

export { type ModuleResolver, type Program, type RunResult, SnilError, type SnilIO, type Token, parse, run, toJS, toPython, tokenize };
