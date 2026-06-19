// src/tokens.ts
var KEYWORDS = {
  onyesha: "ONYESHA" /* ONYESHA */,
  weka: "WEKA" /* WEKA */,
  kuwa: "KUWA" /* KUWA */,
  uliza: "ULIZA" /* ULIZA */,
  ikiwa: "IKIWA" /* IKIWA */,
  basi: "BASI" /* BASI */,
  vinginevyo: "VINGINEVYO" /* VINGINEVYO */,
  mwisho: "MWISHO" /* MWISHO */,
  kwa: "KWA" /* KWA */,
  kila: "KILA" /* KILA */,
  katika: "KATIKA" /* KATIKA */,
  kutoka: "KUTOKA" /* KUTOKA */,
  hadi: "HADI" /* HADI */,
  wakati: "WAKATI" /* WAKATI */,
  kazi: "KAZI" /* KAZI */,
  rudisha: "RUDISHA" /* RUDISHA */,
  leta: "LETA" /* LETA */,
  soma: "SOMA" /* SOMA */,
  andika: "ANDIKA" /* ANDIKA */,
  jaribu: "JARIBU" /* JARIBU */,
  kosa: "KOSA" /* KOSA */,
  kweli: "KWELI" /* KWELI */,
  si_kweli: "SIKWELI" /* SIKWELI */,
  tupu: "TUPU" /* TUPU */,
  na: "NA" /* NA */,
  au: "AU" /* AU */,
  sio: "SIO" /* SIO */,
  ongeza: "ONGEZA" /* ONGEZA */,
  ondoa: "ONDOA" /* ONDOA */,
  kwenye: "KWENYE" /* KWENYE */
};
var isKeyword = (word) => Object.prototype.hasOwnProperty.call(KEYWORDS, word);

// src/errors.ts
var SnilError = class extends Error {
  constructor(ujumbe, line, awamu, dokezo) {
    super(ujumbe);
    this.ujumbe = ujumbe;
    this.line = line;
    this.awamu = awamu;
    this.dokezo = dokezo;
    this.name = "SnilError";
  }
  /** Human-facing rendering, e.g. "Mstari 3: Neno halijatambulika 'jna'. dokezo: ..." */
  toString() {
    const loc = this.line > 0 ? `Mstari ${this.line}: ` : "";
    return `${loc}${this.ujumbe}${this.dokezo ? ` (dokezo: ${this.dokezo})` : ""}`;
  }
};
var Makosa = {
  herufiTatanishi: (ch, line) => new SnilError(`Herufi isiyotambulika "${ch}".`, line, "kupima"),
  maandishiHayajafungwa: (line) => new SnilError('Maandishi hayajafungwa kwa alama ya nukuu (").', line, "kupima"),
  ilitarajiwa: (nini, badala, line) => new SnilError(`Ilitarajiwa ${nini} lakini kumepatikana "${badala}".`, line, "kuchanganua"),
  nenoHalijatambulika: (name, line) => new SnilError(`Neno "${name}" halijatambulika.`, line, "kutekeleza", 'umelitangaza kwa "weka"?'),
  kaziHaijulikani: (name, line) => new SnilError(`Kazi "${name}" haijulikani.`, line, "kutekeleza"),
  ainaMbaya: (ujumbe, line) => new SnilError(ujumbe, line, "kutekeleza"),
  kugawanyaNaSifuri: (line) => new SnilError("Huwezi kugawanya kwa sifuri.", line, "kutekeleza")
};

// src/lexer.ts
function tokenize(source) {
  const tokens = [];
  let i = 0;
  let line = 1;
  let col = 1;
  const n = source.length;
  const advance = () => {
    const ch = source[i++];
    if (ch === "\n") {
      line++;
      col = 1;
    } else {
      col++;
    }
    return ch;
  };
  const peek = (k = 0) => source[i + k] ?? "";
  const pushNewline = (ln, c) => {
    const last = tokens[tokens.length - 1];
    if (!last || last.type === "NEWLINE" /* NEWLINE */) return;
    tokens.push({ type: "NEWLINE" /* NEWLINE */, value: "", line: ln, col: c });
  };
  const isDigit = (ch) => ch >= "0" && ch <= "9";
  const isAlpha = (ch) => ch >= "a" && ch <= "z" || ch >= "A" && ch <= "Z" || ch === "_";
  const isAlphaNum = (ch) => isAlpha(ch) || isDigit(ch);
  while (i < n) {
    const ch = peek();
    const startCol = col;
    const startLine = line;
    if (ch === "\n") {
      advance();
      pushNewline(startLine, startCol);
      continue;
    }
    if (ch === " " || ch === "	" || ch === "\r") {
      advance();
      continue;
    }
    if (ch === "#") {
      if (peek(1) === "#" && peek(2) === "#") {
        advance();
        advance();
        advance();
        while (i < n) {
          if (peek() === "#" && peek(1) === "#" && peek(2) === "#") {
            advance();
            advance();
            advance();
            break;
          }
          advance();
        }
        continue;
      }
      while (i < n && peek() !== "\n") advance();
      continue;
    }
    if (isDigit(ch)) {
      let num = "";
      while (i < n && isDigit(peek())) num += advance();
      if (peek() === "." && isDigit(peek(1))) {
        num += advance();
        while (i < n && isDigit(peek())) num += advance();
      }
      tokens.push({ type: "NUMBER" /* NUMBER */, value: num, line: startLine, col: startCol });
      continue;
    }
    if (ch === '"') {
      advance();
      let str = "";
      let closed = false;
      while (i < n) {
        const c = peek();
        if (c === "\n") break;
        if (c === '"') {
          advance();
          closed = true;
          break;
        }
        if (c === "\\") {
          advance();
          const esc = peek();
          switch (esc) {
            case "n":
              str += "\n";
              advance();
              break;
            case "t":
              str += "	";
              advance();
              break;
            case '"':
              str += '"';
              advance();
              break;
            case "\\":
              str += "\\";
              advance();
              break;
            default:
              str += "\\";
              break;
          }
          continue;
        }
        str += advance();
      }
      if (!closed) throw Makosa.maandishiHayajafungwa(startLine);
      tokens.push({ type: "STRING" /* STRING */, value: str, line: startLine, col: startCol });
      continue;
    }
    if (isAlpha(ch)) {
      let word = "";
      while (i < n && isAlphaNum(peek())) word += advance();
      const type = isKeyword(word) ? KEYWORDS[word] : "IDENT" /* IDENT */;
      tokens.push({ type, value: word, line: startLine, col: startCol });
      continue;
    }
    if (ch === "=" && peek(1) === "=") {
      advance();
      advance();
      tokens.push(mk("EQ" /* EQ */, "==", startLine, startCol));
      continue;
    }
    if (ch === "!" && peek(1) === "=") {
      advance();
      advance();
      tokens.push(mk("NEQ" /* NEQ */, "!=", startLine, startCol));
      continue;
    }
    if (ch === "<" && peek(1) === "=") {
      advance();
      advance();
      tokens.push(mk("LTE" /* LTE */, "<=", startLine, startCol));
      continue;
    }
    if (ch === ">" && peek(1) === "=") {
      advance();
      advance();
      tokens.push(mk("GTE" /* GTE */, ">=", startLine, startCol));
      continue;
    }
    advance();
    switch (ch) {
      case "+":
        tokens.push(mk("PLUS" /* PLUS */, "+", startLine, startCol));
        break;
      case "-":
        tokens.push(mk("MINUS" /* MINUS */, "-", startLine, startCol));
        break;
      case "*":
        tokens.push(mk("STAR" /* STAR */, "*", startLine, startCol));
        break;
      case "/":
        tokens.push(mk("SLASH" /* SLASH */, "/", startLine, startCol));
        break;
      case "%":
        tokens.push(mk("PERCENT" /* PERCENT */, "%", startLine, startCol));
        break;
      case "=":
        tokens.push(mk("ASSIGN" /* ASSIGN */, "=", startLine, startCol));
        break;
      case "<":
        tokens.push(mk("LT" /* LT */, "<", startLine, startCol));
        break;
      case ">":
        tokens.push(mk("GT" /* GT */, ">", startLine, startCol));
        break;
      case "(":
        tokens.push(mk("LPAREN" /* LPAREN */, "(", startLine, startCol));
        break;
      case ")":
        tokens.push(mk("RPAREN" /* RPAREN */, ")", startLine, startCol));
        break;
      case "[":
        tokens.push(mk("LBRACKET" /* LBRACKET */, "[", startLine, startCol));
        break;
      case "]":
        tokens.push(mk("RBRACKET" /* RBRACKET */, "]", startLine, startCol));
        break;
      case "{":
        tokens.push(mk("LBRACE" /* LBRACE */, "{", startLine, startCol));
        break;
      case "}":
        tokens.push(mk("RBRACE" /* RBRACE */, "}", startLine, startCol));
        break;
      case ",":
        tokens.push(mk("COMMA" /* COMMA */, ",", startLine, startCol));
        break;
      case ":":
        tokens.push(mk("COLON" /* COLON */, ":", startLine, startCol));
        break;
      case ".":
        tokens.push(mk("DOT" /* DOT */, ".", startLine, startCol));
        break;
      default:
        throw Makosa.herufiTatanishi(ch, startLine);
    }
  }
  while (tokens.length && tokens[tokens.length - 1].type === "NEWLINE" /* NEWLINE */) tokens.pop();
  tokens.push({ type: "EOF" /* EOF */, value: "", line, col });
  return tokens;
}
var mk = (type, value, line, col) => ({ type, value, line, col });

// src/parser.ts
function parse(tokens) {
  let pos = 0;
  const peek = () => tokens[pos];
  const at = (type) => peek().type === type;
  const isEnd = () => at("EOF" /* EOF */);
  const next = () => tokens[pos++];
  const describe = (t) => t.type === "EOF" /* EOF */ ? "mwisho wa programu" : t.value || t.type;
  const expect = (type, nini) => {
    if (!at(type)) throw Makosa.ilitarajiwa(nini, describe(peek()), peek().line);
    return next();
  };
  const skipNewlines = () => {
    while (at("NEWLINE" /* NEWLINE */)) next();
  };
  const expectIdent = (nini = "kitambulishi") => expect("IDENT" /* IDENT */, nini).value;
  const program = [];
  skipNewlines();
  while (!isEnd()) {
    program.push(statement());
    skipNewlines();
  }
  return { kind: "Program", body: program };
  function statement() {
    const t = peek();
    switch (t.type) {
      case "WEKA" /* WEKA */:
        return varDecl();
      case "ONYESHA" /* ONYESHA */:
        return print();
      case "ULIZA" /* ULIZA */:
        return input();
      case "IKIWA" /* IKIWA */:
        return ifStmt();
      case "KWA" /* KWA */:
        return forStmt();
      case "WAKATI" /* WAKATI */:
        return whileStmt();
      case "KAZI" /* KAZI */:
        return funcDecl();
      case "RUDISHA" /* RUDISHA */:
        return returnStmt();
      case "JARIBU" /* JARIBU */:
        return tryStmt();
      case "LETA" /* LETA */:
        return importStmt();
      case "ONGEZA" /* ONGEZA */:
        return listAdd();
      case "ONDOA" /* ONDOA */:
        return listRemove();
      case "ANDIKA" /* ANDIKA */:
        return fileWrite();
      case "SOMA" /* SOMA */:
        return fileRead();
      default:
        return assignOrExpr();
    }
  }
  function varDecl() {
    const line = next().line;
    const name = expectIdent('jina la kigeu baada ya "weka"');
    expect("KUWA" /* KUWA */, '"kuwa"');
    const value = expression();
    return { kind: "VarDecl", name, value, line };
  }
  function print() {
    const line = next().line;
    const value = expression();
    return { kind: "Print", value, line };
  }
  function input() {
    const line = next().line;
    const prompt = expression();
    expect("KUWA" /* KUWA */, '"kuwa"');
    const name = expectIdent('jina la kigeu baada ya "kuwa"');
    return { kind: "Input", prompt, name, line };
  }
  function ifStmt() {
    const line = next().line;
    const cond = expression();
    expect("BASI" /* BASI */, '"basi"');
    const then = block(["VINGINEVYO" /* VINGINEVYO */, "MWISHO" /* MWISHO */]);
    let otherwise = null;
    if (at("VINGINEVYO" /* VINGINEVYO */)) {
      next();
      otherwise = block(["MWISHO" /* MWISHO */]);
    }
    expect("MWISHO" /* MWISHO */, '"mwisho"');
    return { kind: "If", cond, then, otherwise, line };
  }
  function forStmt() {
    const line = next().line;
    expect("KILA" /* KILA */, '"kila"');
    const varName = expectIdent('jina la kigeu baada ya "kila"');
    if (at("KATIKA" /* KATIKA */)) {
      next();
      const iterable = expression();
      const body = block(["MWISHO" /* MWISHO */]);
      expect("MWISHO" /* MWISHO */, '"mwisho"');
      return { kind: "ForEach", varName, iterable, body, line };
    }
    if (at("KUTOKA" /* KUTOKA */)) {
      next();
      const from = expression();
      expect("HADI" /* HADI */, '"hadi"');
      const to = expression();
      const body = block(["MWISHO" /* MWISHO */]);
      expect("MWISHO" /* MWISHO */, '"mwisho"');
      return { kind: "ForRange", varName, from, to, body, line };
    }
    throw Makosa.ilitarajiwa('"katika" au "kutoka"', describe(peek()), peek().line);
  }
  function whileStmt() {
    const line = next().line;
    const cond = expression();
    const body = block(["MWISHO" /* MWISHO */]);
    expect("MWISHO" /* MWISHO */, '"mwisho"');
    return { kind: "While", cond, body, line };
  }
  function funcDecl() {
    const line = next().line;
    const name = expectIdent('jina la kazi baada ya "kazi"');
    expect("LPAREN" /* LPAREN */, '"("');
    const params = [];
    if (!at("RPAREN" /* RPAREN */)) {
      params.push(expectIdent("jina la kigezo"));
      while (at("COMMA" /* COMMA */)) {
        next();
        params.push(expectIdent("jina la kigezo"));
      }
    }
    expect("RPAREN" /* RPAREN */, '")"');
    const body = block(["MWISHO" /* MWISHO */]);
    expect("MWISHO" /* MWISHO */, '"mwisho"');
    return { kind: "FuncDecl", name, params, body, line };
  }
  function returnStmt() {
    const line = next().line;
    if (at("NEWLINE" /* NEWLINE */) || at("MWISHO" /* MWISHO */) || isEnd()) {
      return { kind: "Return", value: null, line };
    }
    const value = expression();
    return { kind: "Return", value, line };
  }
  function tryStmt() {
    const line = next().line;
    const body = block(["KOSA" /* KOSA */]);
    expect("KOSA" /* KOSA */, '"kosa"');
    const handler = block(["MWISHO" /* MWISHO */]);
    expect("MWISHO" /* MWISHO */, '"mwisho"');
    return { kind: "Try", body, handler, line };
  }
  function importStmt() {
    const line = next().line;
    if (at("STRING" /* STRING */)) {
      const module2 = next().value;
      return { kind: "Import", module: module2, isFile: true, line };
    }
    const module = expectIdent('jina la moduli au "faili" baada ya "leta"');
    return { kind: "Import", module, isFile: false, line };
  }
  function listAdd() {
    const line = next().line;
    const item = expression();
    expect("KWENYE" /* KWENYE */, '"kwenye"');
    const list = expression();
    return { kind: "ListAdd", item, list, line };
  }
  function listRemove() {
    const line = next().line;
    const item = expression();
    expect("KUTOKA" /* KUTOKA */, '"kutoka"');
    const list = expression();
    return { kind: "ListRemove", item, list, line };
  }
  function fileWrite() {
    const line = next().line;
    const data = expression();
    expect("KWENYE" /* KWENYE */, '"kwenye"');
    const path = expression();
    return { kind: "FileWrite", data, path, line };
  }
  function fileRead() {
    const line = next().line;
    const path = expression();
    expect("KUWA" /* KUWA */, '"kuwa"');
    const name = expectIdent('jina la kigeu baada ya "kuwa"');
    return { kind: "FileRead", path, name, line };
  }
  function assignOrExpr() {
    const line = peek().line;
    const left = expression();
    if (at("ASSIGN" /* ASSIGN */)) {
      next();
      const value = expression();
      if (left.kind !== "Ident" && left.kind !== "Index" && left.kind !== "Member") {
        throw new SnilError(
          'Upande wa kushoto wa "=" lazima uwe kigeu, kipengele cha orodha, au sehemu ya kamusi.',
          line,
          "kuchanganua"
        );
      }
      return { kind: "Assign", target: left, value, line };
    }
    return { kind: "ExprStmt", expr: left, line };
  }
  function block(closers) {
    const body = [];
    skipNewlines();
    while (!isEnd() && !closers.includes(peek().type)) {
      body.push(statement());
      skipNewlines();
    }
    if (isEnd() && !closers.includes("EOF" /* EOF */)) {
      const nini = closers.map((c) => `"${closerWord(c)}"`).join(" au ");
      throw Makosa.ilitarajiwa(nini, describe(peek()), peek().line);
    }
    return body;
  }
  function expression() {
    return orExpr();
  }
  function orExpr() {
    let left = andExpr();
    while (at("AU" /* AU */)) {
      const line = next().line;
      const right = andExpr();
      left = bin("au", left, right, line);
    }
    return left;
  }
  function andExpr() {
    let left = comparison();
    while (at("NA" /* NA */)) {
      const line = next().line;
      const right = comparison();
      left = bin("na", left, right, line);
    }
    return left;
  }
  function comparison() {
    let left = addition();
    while (at("EQ" /* EQ */) || at("NEQ" /* NEQ */) || at("LT" /* LT */) || at("GT" /* GT */) || at("LTE" /* LTE */) || at("GTE" /* GTE */)) {
      const tok = next();
      const right = addition();
      left = bin(cmpOp(tok.type), left, right, tok.line);
    }
    return left;
  }
  function addition() {
    let left = multiplication();
    while (at("PLUS" /* PLUS */) || at("MINUS" /* MINUS */)) {
      const tok = next();
      const right = multiplication();
      left = bin(tok.type === "PLUS" /* PLUS */ ? "+" : "-", left, right, tok.line);
    }
    return left;
  }
  function multiplication() {
    let left = unary();
    while (at("STAR" /* STAR */) || at("SLASH" /* SLASH */) || at("PERCENT" /* PERCENT */)) {
      const tok = next();
      const right = unary();
      const op = tok.type === "STAR" /* STAR */ ? "*" : tok.type === "SLASH" /* SLASH */ ? "/" : "%";
      left = bin(op, left, right, tok.line);
    }
    return left;
  }
  function unary() {
    if (at("SIO" /* SIO */)) {
      const line = next().line;
      const operand = unary();
      const u = { kind: "Unary", op: "sio", operand, line };
      return u;
    }
    if (at("MINUS" /* MINUS */)) {
      const line = next().line;
      const operand = unary();
      const u = { kind: "Unary", op: "-", operand, line };
      return u;
    }
    return postfix();
  }
  function postfix() {
    let expr = primary();
    for (; ; ) {
      if (at("LPAREN" /* LPAREN */)) {
        const line = peek().line;
        if (expr.kind !== "Ident") {
          throw Makosa.ilitarajiwa('jina la kazi kabla ya "("', describe(peek()), line);
        }
        next();
        const args = [];
        if (!at("RPAREN" /* RPAREN */)) {
          args.push(expression());
          while (at("COMMA" /* COMMA */)) {
            next();
            args.push(expression());
          }
        }
        expect("RPAREN" /* RPAREN */, '")"');
        const call = { kind: "Call", callee: expr.name, args, line };
        expr = call;
        continue;
      }
      if (at("LBRACKET" /* LBRACKET */)) {
        const line = next().line;
        const index = expression();
        expect("RBRACKET" /* RBRACKET */, '"]"');
        const idx = { kind: "Index", target: expr, index, line };
        expr = idx;
        continue;
      }
      if (at("DOT" /* DOT */)) {
        const line = next().line;
        const name = expectIdent('jina la sehemu baada ya "."');
        const mem = { kind: "Member", target: expr, name, line };
        expr = mem;
        continue;
      }
      break;
    }
    return expr;
  }
  function primary() {
    const t = peek();
    switch (t.type) {
      case "NUMBER" /* NUMBER */: {
        next();
        const lit = { kind: "NumberLit", value: Number(t.value), line: t.line };
        return lit;
      }
      case "STRING" /* STRING */: {
        next();
        const lit = { kind: "StringLit", value: t.value, line: t.line };
        return lit;
      }
      case "KWELI" /* KWELI */: {
        next();
        const lit = { kind: "BoolLit", value: true, line: t.line };
        return lit;
      }
      case "SIKWELI" /* SIKWELI */: {
        next();
        const lit = { kind: "BoolLit", value: false, line: t.line };
        return lit;
      }
      case "TUPU" /* TUPU */: {
        next();
        const lit = { kind: "NullLit", line: t.line };
        return lit;
      }
      case "IDENT" /* IDENT */: {
        next();
        const id = { kind: "Ident", name: t.value, line: t.line };
        return id;
      }
      case "LPAREN" /* LPAREN */: {
        next();
        const e = expression();
        expect("RPAREN" /* RPAREN */, '")"');
        return e;
      }
      case "LBRACKET" /* LBRACKET */:
        return listLit();
      case "LBRACE" /* LBRACE */:
        return dictLit();
      default:
        throw Makosa.ilitarajiwa("msemo (namba, maandishi, kigeu, n.k.)", describe(t), t.line);
    }
  }
  function listLit() {
    const line = next().line;
    const items = [];
    if (!at("RBRACKET" /* RBRACKET */)) {
      items.push(expression());
      while (at("COMMA" /* COMMA */)) {
        next();
        if (at("RBRACKET" /* RBRACKET */)) break;
        items.push(expression());
      }
    }
    expect("RBRACKET" /* RBRACKET */, '"]"');
    return { kind: "ListLit", items, line };
  }
  function dictLit() {
    const line = next().line;
    const entries = [];
    if (!at("RBRACE" /* RBRACE */)) {
      entries.push(dictEntry());
      while (at("COMMA" /* COMMA */)) {
        next();
        if (at("RBRACE" /* RBRACE */)) break;
        entries.push(dictEntry());
      }
    }
    expect("RBRACE" /* RBRACE */, '"}"');
    return { kind: "DictLit", entries, line };
  }
  function dictEntry() {
    let key;
    if (at("IDENT" /* IDENT */)) key = next().value;
    else if (at("STRING" /* STRING */)) key = next().value;
    else throw Makosa.ilitarajiwa("funguo la kamusi (jina au maandishi)", describe(peek()), peek().line);
    expect("COLON" /* COLON */, '":"');
    const value = expression();
    return { key, value };
  }
  function bin(op, left, right, line) {
    return { kind: "Binary", op, left, right, line };
  }
  function cmpOp(t) {
    switch (t) {
      case "EQ" /* EQ */:
        return "==";
      case "NEQ" /* NEQ */:
        return "!=";
      case "LT" /* LT */:
        return "<";
      case "GT" /* GT */:
        return ">";
      case "LTE" /* LTE */:
        return "<=";
      default:
        return ">=";
    }
  }
  function closerWord(t) {
    switch (t) {
      case "MWISHO" /* MWISHO */:
        return "mwisho";
      case "VINGINEVYO" /* VINGINEVYO */:
        return "vinginevyo";
      case "KOSA" /* KOSA */:
        return "kosa";
      default:
        return t;
    }
  }
}

// src/stdlib.ts
function asNumber(v, fnName) {
  if (typeof v !== "number") {
    throw Makosa.ainaMbaya(`Kazi "${fnName}" inahitaji namba.`, 0);
  }
  return v;
}
function asString(v, fnName) {
  if (typeof v !== "string") {
    throw Makosa.ainaMbaya(`Kazi "${fnName}" inahitaji maandishi.`, 0);
  }
  return v;
}
function numberList(args, fnName) {
  let raw;
  if (args.length === 1 && Array.isArray(args[0])) {
    raw = args[0];
  } else {
    raw = args;
  }
  return raw.map((x) => asNumber(x, fnName));
}
var STDLIB = {
  hisabati: {
    // jumla: sum of a list OR of args.
    jumla: (args) => numberList(args, "jumla").reduce((a, b) => a + b, 0),
    // wastani: arithmetic mean.
    wastani: (args) => {
      const nums = numberList(args, "wastani");
      if (nums.length === 0) throw Makosa.ainaMbaya('Kazi "wastani" inahitaji angalau namba moja.', 0);
      return nums.reduce((a, b) => a + b, 0) / nums.length;
    },
    kiwango_cha_juu: (args) => {
      const nums = numberList(args, "kiwango_cha_juu");
      if (nums.length === 0) throw Makosa.ainaMbaya('Kazi "kiwango_cha_juu" inahitaji angalau namba moja.', 0);
      return Math.max(...nums);
    },
    kiwango_cha_chini: (args) => {
      const nums = numberList(args, "kiwango_cha_chini");
      if (nums.length === 0) throw Makosa.ainaMbaya('Kazi "kiwango_cha_chini" inahitaji angalau namba moja.', 0);
      return Math.min(...nums);
    },
    mzizi: (args) => {
      const n = asNumber(args[0], "mzizi");
      if (n < 0) throw Makosa.ainaMbaya('Kazi "mzizi" haiwezi kuchukua mzizi wa namba hasi.', 0);
      return Math.sqrt(n);
    },
    // kipeo(msingi, kipeo) → msingi ^ kipeo (power).
    kipeo: (args) => {
      const base = asNumber(args[0], "kipeo");
      const exp = asNumber(args[1], "kipeo");
      return Math.pow(base, exp);
    }
  },
  maandishi: {
    herufi_kubwa: (args) => asString(args[0], "herufi_kubwa").toUpperCase(),
    herufi_ndogo: (args) => asString(args[0], "herufi_ndogo").toLowerCase(),
    // unganisha(orodha, kitenganishi) → join.
    unganisha: (args) => {
      const list = args[0];
      if (!Array.isArray(list)) throw Makosa.ainaMbaya('Kazi "unganisha" inahitaji orodha.', 0);
      const sep = args.length > 1 ? asString(args[1], "unganisha") : "";
      return list.map((x) => stringifyForJoin(x)).join(sep);
    },
    // gawanya(maandishi, kitenganishi) → split.
    gawanya: (args) => {
      const s = asString(args[0], "gawanya");
      const sep = args.length > 1 ? asString(args[1], "gawanya") : "";
      return sep === "" ? s.split("") : s.split(sep);
    },
    // ina(maneno, sehemu) → je, maneno yana sehemu? (contains, bool).
    ina: (args) => {
      const s = asString(args[0], "ina");
      const part = asString(args[1], "ina");
      return s.includes(part);
    },
    // badilisha(maneno, ya_zamani, mpya) → badilisha matukio yote (replace all).
    badilisha: (args) => {
      const s = asString(args[0], "badilisha");
      const old = asString(args[1], "badilisha");
      const neu = asString(args[2], "badilisha");
      return s.split(old).join(neu);
    },
    // ondoa_nafasi(maneno) → ondoa nafasi za mwanzo na mwisho (trim).
    ondoa_nafasi: (args) => asString(args[0], "ondoa_nafasi").trim()
  },
  orodha: {
    // panga(orodha) → nakala iliyopangwa kwa kupanda (sorted copy, ascending).
    // Namba hupangwa kihisabati; maandishi hupangwa kialfabeti. Orodha lazima iwe
    // ya aina moja (yote namba AU yote maandishi).
    panga: (args) => {
      const list = args[0];
      if (!Array.isArray(list)) throw Makosa.ainaMbaya('Kazi "panga" inahitaji orodha.', 0);
      const copy = list.slice();
      const allNum = copy.every((x) => typeof x === "number");
      const allStr = copy.every((x) => typeof x === "string");
      if (!allNum && !allStr) {
        throw Makosa.ainaMbaya('Kazi "panga" inahitaji orodha ya namba pekee au maandishi pekee.', 0);
      }
      if (allNum) {
        copy.sort((a, b) => a - b);
      } else {
        copy.sort((a, b) => a < b ? -1 : a > b ? 1 : 0);
      }
      return copy;
    },
    // geuza(orodha) → nakala iliyopinduliwa (reversed copy).
    geuza: (args) => {
      const list = args[0];
      if (!Array.isArray(list)) throw Makosa.ainaMbaya('Kazi "geuza" inahitaji orodha.', 0);
      return list.slice().reverse();
    },
    // ina(orodha, kitu) → je, orodha ina kitu? (contains, bool).
    ina: (args) => {
      const list = args[0];
      if (!Array.isArray(list)) throw Makosa.ainaMbaya('Kazi "ina" inahitaji orodha.', 0);
      return list.includes(args[1]);
    }
  },
  // NOTE: muda reads the real clock — non-deterministic, so golden tests avoid it.
  muda: {
    sasa: () => (/* @__PURE__ */ new Date()).toISOString(),
    leo: () => (/* @__PURE__ */ new Date()).toISOString().slice(0, 10),
    mwaka: () => (/* @__PURE__ */ new Date()).getFullYear(),
    mwezi: () => (/* @__PURE__ */ new Date()).getMonth() + 1,
    // 1-based month
    siku: () => (/* @__PURE__ */ new Date()).getDate()
  },
  faili: {
    soma: (args, io) => {
      const path = asString(args[0], "soma");
      if (!io.somaFaili) throw new SnilError("Usomaji wa faili haupatikani katika mazingira haya.", 0, "kutekeleza");
      return io.somaFaili(path);
    },
    andika: (args, io) => {
      const path = asString(args[0], "andika");
      const data = args.length > 1 ? String(args[1]) : "";
      if (!io.andikaFaili) throw new SnilError("Uandishi wa faili haupatikani katika mazingira haya.", 0, "kutekeleza");
      io.andikaFaili(path, data);
      return null;
    },
    ipo: (args, io) => {
      const path = asString(args[0], "ipo");
      if (!io.somaFaili) return false;
      try {
        io.somaFaili(path);
        return true;
      } catch {
        return false;
      }
    },
    futa: (args, io) => {
      const path = asString(args[0], "futa");
      if (io.andikaFaili) io.andikaFaili(path, "");
      return null;
    }
  }
};
var BUILTINS = {
  idadi: (args) => {
    const v = args[0];
    if (Array.isArray(v) || typeof v === "string") return v.length;
    throw Makosa.ainaMbaya('Kazi "idadi" inahitaji orodha au maandishi.', 0);
  },
  // namba(x) → geuza kuwa namba (string/number → number).
  namba: (args) => {
    const v = args[0];
    if (typeof v === "number") return v;
    if (typeof v === "string") {
      const t = v.trim();
      const n = Number(t);
      if (t === "" || Number.isNaN(n)) {
        throw Makosa.ainaMbaya(`Kazi "namba" haiwezi kugeuza "${v}" kuwa namba.`, 0);
      }
      return n;
    }
    throw Makosa.ainaMbaya('Kazi "namba" inahitaji maandishi au namba.', 0);
  },
  // maandishi(x) → mfuatano wa kuonyesha wa SNIL (SNIL display string of x).
  maandishi: (args) => snilDisplay(args[0]),
  // mzunguko(x) → karibu na nambari kamili (round to nearest integer).
  mzunguko: (args) => Math.round(asNumber(args[0], "mzunguko")),
  // kamili(x) → thamani kamili / chanya (absolute value).
  kamili: (args) => Math.abs(asNumber(args[0], "kamili"))
};
function snilDisplay(v) {
  if (v === null || v === void 0) return "tupu";
  if (v === true) return "kweli";
  if (v === false) return "si_kweli";
  if (typeof v === "number") return String(v);
  if (typeof v === "string") return v;
  if (Array.isArray(v)) return "[" + v.map(snilDisplay).join(", ") + "]";
  if (typeof v === "object") {
    const entries = Object.entries(v);
    return "{" + entries.map(([k, val]) => `${k}: ${snilDisplay(val)}`).join(", ") + "}";
  }
  return String(v);
}
function stringifyForJoin(v) {
  return snilDisplay(v);
}

// src/interpreter.ts
function isSnilFunction(v) {
  return typeof v === "object" && v !== null && v.__snilFn === true;
}
var Environment = class {
  constructor(parent = null) {
    this.parent = parent;
    this.vars = /* @__PURE__ */ new Map();
  }
  /** Declare/overwrite in the current scope (weka). */
  declare(name, value) {
    this.vars.set(name, value);
  }
  /** Look up a variable through the scope chain. */
  has(name) {
    if (this.vars.has(name)) return true;
    return this.parent ? this.parent.has(name) : false;
  }
  get(name, line) {
    if (this.vars.has(name)) return this.vars.get(name);
    if (this.parent) return this.parent.get(name, line);
    throw Makosa.nenoHalijatambulika(name, line);
  }
  /** Assign to an existing binding (walking outward); declare locally if new. */
  assign(name, value) {
    let env = this;
    while (env) {
      if (env.hasOwn(name)) {
        env.set(name, value);
        return;
      }
      env = env.parent;
    }
    this.vars.set(name, value);
  }
  hasOwn(name) {
    return this.vars.has(name);
  }
  set(name, value) {
    this.vars.set(name, value);
  }
  /** Snapshot of this scope's OWN bindings — a module's top-level kazi + weka. */
  exportTopLevel() {
    return new Map(this.vars);
  }
};
var ReturnSignal = class {
  constructor(value) {
    this.value = value;
  }
};
function interpret(program, io) {
  const global = new Environment();
  const builtins = /* @__PURE__ */ new Map();
  for (const [name, fn] of Object.entries(BUILTINS)) builtins.set(name, fn);
  const ctx = {
    io,
    builtins,
    moduleCache: /* @__PURE__ */ new Map(),
    loadingModules: /* @__PURE__ */ new Set()
  };
  execBlock(program.body, global, ctx);
}
function loadModule(name, line, ctx) {
  const cached = ctx.moduleCache.get(name);
  if (cached) return cached;
  if (ctx.loadingModules.has(name)) {
    throw new SnilError(`Mzunguko wa kuagiza moduli: ${name}`, line, "kutekeleza");
  }
  const source = ctx.io.somaModuli?.(name);
  if (source == null) {
    throw new SnilError(`Moduli "${name}" haijapatikana.`, line, "kutekeleza");
  }
  ctx.loadingModules.add(name);
  try {
    const program = parse(tokenize(source));
    const moduleEnv = new Environment();
    execBlock(program.body, moduleEnv, ctx);
    const exports = moduleEnv.exportTopLevel();
    ctx.moduleCache.set(name, exports);
    return exports;
  } finally {
    ctx.loadingModules.delete(name);
  }
}
function execBlock(body, env, ctx) {
  for (const stmt of body) exec(stmt, env, ctx);
}
function exec(stmt, env, ctx) {
  switch (stmt.kind) {
    case "VarDecl": {
      env.declare(stmt.name, evaluate(stmt.value, env, ctx));
      return;
    }
    case "Assign": {
      const value = evaluate(stmt.value, env, ctx);
      assignTo(stmt.target, value, env, ctx);
      return;
    }
    case "Print": {
      ctx.io.andika(displayString(evaluate(stmt.value, env, ctx)));
      return;
    }
    case "Input": {
      const prompt = displayString(evaluate(stmt.prompt, env, ctx));
      const raw = ctx.io.uliza(prompt);
      env.declare(stmt.name, parseInput(raw));
      return;
    }
    case "If": {
      if (isTruthy(evaluate(stmt.cond, env, ctx))) {
        execBlock(stmt.then, new Environment(env), ctx);
      } else if (stmt.otherwise) {
        execBlock(stmt.otherwise, new Environment(env), ctx);
      }
      return;
    }
    case "ForEach": {
      const iterable = evaluate(stmt.iterable, env, ctx);
      const items = iterableToArray(iterable, stmt.line);
      for (const item of items) {
        const loopEnv = new Environment(env);
        loopEnv.declare(stmt.varName, item);
        execBlock(stmt.body, loopEnv, ctx);
      }
      return;
    }
    case "ForRange": {
      const from = evaluate(stmt.from, env, ctx);
      const to = evaluate(stmt.to, env, ctx);
      if (typeof from !== "number" || typeof to !== "number") {
        throw Makosa.ainaMbaya('Mipaka ya "kutoka ... hadi" lazima iwe namba.', stmt.line);
      }
      if (from <= to) {
        for (let i = from; i <= to; i++) {
          const loopEnv = new Environment(env);
          loopEnv.declare(stmt.varName, i);
          execBlock(stmt.body, loopEnv, ctx);
        }
      } else {
        for (let i = from; i >= to; i--) {
          const loopEnv = new Environment(env);
          loopEnv.declare(stmt.varName, i);
          execBlock(stmt.body, loopEnv, ctx);
        }
      }
      return;
    }
    case "While": {
      while (isTruthy(evaluate(stmt.cond, env, ctx))) {
        execBlock(stmt.body, new Environment(env), ctx);
      }
      return;
    }
    case "FuncDecl": {
      const fn = {
        __snilFn: true,
        name: stmt.name,
        params: stmt.params,
        body: stmt.body,
        closure: env
      };
      env.declare(stmt.name, fn);
      return;
    }
    case "Return": {
      const value = stmt.value ? evaluate(stmt.value, env, ctx) : null;
      throw new ReturnSignal(value);
    }
    case "Try": {
      try {
        execBlock(stmt.body, new Environment(env), ctx);
      } catch (e) {
        if (e instanceof ReturnSignal) throw e;
        if (e instanceof SnilError) {
          execBlock(stmt.handler, new Environment(env), ctx);
        } else {
          throw e;
        }
      }
      return;
    }
    case "Import": {
      if (!stmt.isFile) {
        const mod = STDLIB[stmt.module];
        if (!mod) {
          throw new SnilError(
            `Moduli "${stmt.module}" haipatikani.`,
            stmt.line,
            "kutekeleza",
            "moduli zinazopatikana: hisabati, maandishi, muda, faili"
          );
        }
        for (const [name, fn] of Object.entries(mod)) ctx.builtins.set(name, fn);
        return;
      }
      const exports = loadModule(stmt.module, stmt.line, ctx);
      for (const [name, value] of exports) env.declare(name, value);
      return;
    }
    case "ListAdd": {
      const list = evaluate(stmt.list, env, ctx);
      const item = evaluate(stmt.item, env, ctx);
      if (!Array.isArray(list)) {
        throw Makosa.ainaMbaya('"ongeza ... kwenye" inahitaji orodha.', stmt.line);
      }
      list.push(item);
      return;
    }
    case "ListRemove": {
      const list = evaluate(stmt.list, env, ctx);
      const item = evaluate(stmt.item, env, ctx);
      if (!Array.isArray(list)) {
        throw Makosa.ainaMbaya('"ondoa ... kutoka" inahitaji orodha.', stmt.line);
      }
      const idx = list.findIndex((x) => valuesEqual(x, item));
      if (idx >= 0) list.splice(idx, 1);
      return;
    }
    case "FileWrite": {
      const data = displayString(evaluate(stmt.data, env, ctx));
      const path = displayString(evaluate(stmt.path, env, ctx));
      if (!ctx.io.andikaFaili) {
        throw new SnilError("Uandishi wa faili haupatikani katika mazingira haya.", stmt.line, "kutekeleza");
      }
      ctx.io.andikaFaili(path, data);
      return;
    }
    case "FileRead": {
      const path = displayString(evaluate(stmt.path, env, ctx));
      if (!ctx.io.somaFaili) {
        throw new SnilError("Usomaji wa faili haupatikani katika mazingira haya.", stmt.line, "kutekeleza");
      }
      env.declare(stmt.name, ctx.io.somaFaili(path));
      return;
    }
    case "ExprStmt": {
      evaluate(stmt.expr, env, ctx);
      return;
    }
    default: {
      const _exhaustive = stmt;
      throw new SnilError(`Aina ya kauli haijulikani: ${_exhaustive.kind}`, stmt.line, "kutekeleza");
    }
  }
}
function assignTo(target, value, env, ctx) {
  switch (target.kind) {
    case "Ident": {
      env.assign(target.name, value);
      return;
    }
    case "Index": {
      const container = evaluate(target.target, env, ctx);
      const key = evaluate(target.index, env, ctx);
      if (Array.isArray(container)) {
        if (typeof key !== "number" || !Number.isInteger(key)) {
          throw Makosa.ainaMbaya("Faharasa ya orodha lazima iwe namba kamili.", target.line);
        }
        if (key < 0 || key >= container.length) {
          throw Makosa.ainaMbaya(`Faharasa ${key} iko nje ya mipaka ya orodha.`, target.line);
        }
        container[key] = value;
        return;
      }
      if (container instanceof Map) {
        container.set(String(key), value);
        return;
      }
      throw Makosa.ainaMbaya("Huwezi kuweka thamani kwa faharasa kwenye aina hii.", target.line);
    }
    case "Member": {
      const container = evaluate(target.target, env, ctx);
      if (container instanceof Map) {
        container.set(target.name, value);
        return;
      }
      throw Makosa.ainaMbaya("Huwezi kuweka thamani kwa kiungo kwenye aina isiyo kamusi.", target.line);
    }
  }
}
function evaluate(expr, env, ctx) {
  switch (expr.kind) {
    case "NumberLit":
      return expr.value;
    case "StringLit":
      return expr.value;
    case "BoolLit":
      return expr.value;
    case "NullLit":
      return null;
    case "ListLit":
      return expr.items.map((it) => evaluate(it, env, ctx));
    case "DictLit": {
      const map = /* @__PURE__ */ new Map();
      for (const { key, value } of expr.entries) map.set(key, evaluate(value, env, ctx));
      return map;
    }
    case "Ident":
      return env.get(expr.name, expr.line);
    case "Unary":
      return evalUnary(expr.op, evaluate(expr.operand, env, ctx), expr.line);
    case "Binary":
      return evalBinary(expr, env, ctx);
    case "Call":
      return evalCall(expr, env, ctx);
    case "Index": {
      const target = evaluate(expr.target, env, ctx);
      const index = evaluate(expr.index, env, ctx);
      return indexValue(target, index, expr.line);
    }
    case "Member": {
      const target = evaluate(expr.target, env, ctx);
      if (target instanceof Map) {
        if (!target.has(expr.name)) {
          throw Makosa.ainaMbaya(`Kamusi haina kiungo "${expr.name}".`, expr.line);
        }
        return target.get(expr.name);
      }
      throw Makosa.ainaMbaya("Kiungo (.) kinaweza kutumika kwenye kamusi tu.", expr.line);
    }
    default: {
      const _exhaustive = expr;
      throw new SnilError(`Aina ya usemi haijulikani: ${_exhaustive.kind}`, expr.line, "kutekeleza");
    }
  }
}
function evalUnary(op, operand, line) {
  if (op === "-") {
    if (typeof operand !== "number") {
      throw Makosa.ainaMbaya("Alama ya kuondoa (-) inahitaji namba.", line);
    }
    return -operand;
  }
  return !isTruthy(operand);
}
function evalBinary(expr, env, ctx) {
  const { op, line } = expr;
  if (op === "na") {
    const l = evaluate(expr.left, env, ctx);
    if (!isTruthy(l)) return false;
    return isTruthy(evaluate(expr.right, env, ctx));
  }
  if (op === "au") {
    const l = evaluate(expr.left, env, ctx);
    if (isTruthy(l)) return true;
    return isTruthy(evaluate(expr.right, env, ctx));
  }
  const left = evaluate(expr.left, env, ctx);
  const right = evaluate(expr.right, env, ctx);
  switch (op) {
    case "+": {
      if (typeof left === "string" || typeof right === "string") {
        return displayString(left) + displayString(right);
      }
      requireNumbers(left, right, line, "+");
      return left + right;
    }
    case "-":
      requireNumbers(left, right, line, "-");
      return left - right;
    case "*":
      requireNumbers(left, right, line, "*");
      return left * right;
    case "/": {
      requireNumbers(left, right, line, "/");
      if (right === 0) throw Makosa.kugawanyaNaSifuri(line);
      return left / right;
    }
    case "%": {
      requireNumbers(left, right, line, "%");
      if (right === 0) throw Makosa.kugawanyaNaSifuri(line);
      return left % right;
    }
    case "==":
      return valuesEqual(left, right);
    case "!=":
      return !valuesEqual(left, right);
    case "<":
      requireNumbers(left, right, line, "<");
      return left < right;
    case ">":
      requireNumbers(left, right, line, ">");
      return left > right;
    case "<=":
      requireNumbers(left, right, line, "<=");
      return left <= right;
    case ">=":
      requireNumbers(left, right, line, ">=");
      return left >= right;
    default:
      throw new SnilError(`Opereta "${op}" haijulikani.`, line, "kutekeleza");
  }
}
function evalCall(expr, env, ctx) {
  const args = expr.args.map((a) => evaluate(a, env, ctx));
  if (env.has(expr.callee)) {
    const target = env.get(expr.callee, expr.line);
    if (isSnilFunction(target)) {
      return callFunction(target, args, expr.line, ctx);
    }
  }
  const builtin = ctx.builtins.get(expr.callee);
  if (builtin) {
    return builtin(args, ctx.io);
  }
  throw Makosa.kaziHaijulikani(expr.callee, expr.line);
}
function callFunction(fn, args, line, ctx) {
  if (args.length !== fn.params.length) {
    throw Makosa.ainaMbaya(
      `Kazi "${fn.name}" inahitaji hoja ${fn.params.length} lakini imepewa ${args.length}.`,
      line
    );
  }
  const fnEnv = new Environment(fn.closure);
  fn.params.forEach((p, i) => fnEnv.declare(p, args[i]));
  try {
    execBlock(fn.body, fnEnv, ctx);
  } catch (e) {
    if (e instanceof ReturnSignal) return e.value;
    throw e;
  }
  return null;
}
function indexValue(target, index, line) {
  if (typeof target === "string") {
    if (typeof index !== "number" || !Number.isInteger(index)) {
      throw Makosa.ainaMbaya("Faharasa ya maandishi lazima iwe namba kamili.", line);
    }
    if (index < 0 || index >= target.length) {
      throw Makosa.ainaMbaya(`Faharasa ${index} iko nje ya mipaka ya maandishi.`, line);
    }
    return target[index];
  }
  if (Array.isArray(target)) {
    if (typeof index !== "number" || !Number.isInteger(index)) {
      throw Makosa.ainaMbaya("Faharasa ya orodha lazima iwe namba kamili.", line);
    }
    if (index < 0 || index >= target.length) {
      throw Makosa.ainaMbaya(`Faharasa ${index} iko nje ya mipaka ya orodha.`, line);
    }
    return target[index];
  }
  if (target instanceof Map) {
    const key = String(index);
    if (!target.has(key)) throw Makosa.ainaMbaya(`Kamusi haina ufunguo "${key}".`, line);
    return target.get(key);
  }
  throw Makosa.ainaMbaya("Aina hii haiwezi kufikiwa kwa faharasa [ ].", line);
}
function iterableToArray(value, line) {
  if (Array.isArray(value)) return value;
  if (typeof value === "string") return value.split("");
  throw Makosa.ainaMbaya('"kwa kila ... katika" inahitaji orodha au maandishi.', line);
}
function isTruthy(v) {
  if (v === false || v === null) return false;
  if (v === 0) return false;
  if (v === "") return false;
  if (Array.isArray(v) && v.length === 0) return false;
  return true;
}
function valuesEqual(a, b) {
  if (a === b) return true;
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    return a.every((x, i) => valuesEqual(x, b[i]));
  }
  if (a instanceof Map && b instanceof Map) {
    if (a.size !== b.size) return false;
    for (const [k, v] of a) {
      if (!b.has(k) || !valuesEqual(v, b.get(k))) return false;
    }
    return true;
  }
  return false;
}
function requireNumbers(a, b, line, op) {
  if (typeof a !== "number" || typeof b !== "number") {
    throw Makosa.ainaMbaya(`Opereta "${op}" inahitaji namba pande zote mbili.`, line);
  }
}
function displayString(v) {
  if (v === null) return "tupu";
  if (v === true) return "kweli";
  if (v === false) return "si_kweli";
  if (typeof v === "number") return formatNumber(v);
  if (typeof v === "string") return v;
  if (Array.isArray(v)) return "[" + v.map(displayString).join(", ") + "]";
  if (v instanceof Map) {
    const parts = [];
    for (const [k, val] of v) parts.push(`${k}: ${displayString(val)}`);
    return "{" + parts.join(", ") + "}";
  }
  if (isSnilFunction(v)) return `<kazi ${v.name}>`;
  if (typeof v === "function") return "<kazi-asili>";
  return String(v);
}
function formatNumber(n) {
  return String(n);
}
function parseInput(raw) {
  const trimmed = raw.trim();
  if (trimmed === "") return raw;
  const n = Number(trimmed);
  if (!Number.isNaN(n) && Number.isFinite(n)) return n;
  return raw;
}

// src/codegen_python.ts
var PRELUDE = `# -*- coding: utf-8 -*-
# Auto-generated by SNIL \u2192 Python codegen. Do not edit.
import math as _math

def _str(x):
    if x is None:
        return "tupu"
    if x is True:
        return "kweli"
    if x is False:
        return "si_kweli"
    if isinstance(x, float):
        if x.is_integer():
            return str(int(x))
        return repr(x)
    if isinstance(x, int):
        return str(x)
    if isinstance(x, str):
        return x
    if isinstance(x, list):
        return "[" + ", ".join(_str(i) for i in x) + "]"
    if isinstance(x, dict):
        return "{" + ", ".join(_str(k) + ": " + _str(v) for k, v in x.items()) + "}"
    return str(x)

def _onyesha(x):
    return _str(x)

def _jumla(a, b):
    if isinstance(a, str) or isinstance(b, str):
        return _str(a) + _str(b)
    return a + b

def _gawanya(a, b):
    if b == 0:
        raise ZeroDivisionError("Huwezi kugawanya kwa sifuri.")
    return a / b

def _idadi(x):
    return len(x)

# \u2500\u2500 Global builtins (no leta): namba, maandishi, mzunguko, kamili \u2500\u2500
def namba(x):
    if isinstance(x, bool):
        raise Exception('Kazi "namba" inahitaji maandishi au namba.')
    if isinstance(x, (int, float)):
        return x
    if isinstance(x, str):
        t = x.strip()
        try:
            v = float(t)
        except ValueError:
            raise Exception('Kazi "namba" haiwezi kugeuza "' + x + '" kuwa namba.')
        if v.is_integer():
            return int(v)
        return v
    raise Exception('Kazi "namba" inahitaji maandishi au namba.')

def _maandishi(x):
    return _str(x)

def mzunguko(x):
    if isinstance(x, bool) or not isinstance(x, (int, float)):
        raise Exception('Kazi "mzunguko" inahitaji namba.')
    # Round half toward +infinity to match SNIL/JS Math.round semantics.
    import math as _m
    return int(_m.floor(x + 0.5))

def kamili(x):
    if isinstance(x, bool) or not isinstance(x, (int, float)):
        raise Exception('Kazi "kamili" inahitaji namba.')
    return abs(x)

# \u2500\u2500 SNIL stdlib (leta hisabati / maandishi / muda / faili) \u2500\u2500
class _Hisabati:
    def jumla(self, xs): return sum(xs)
    def wastani(self, xs): return sum(xs) / len(xs)
    def kiwango_cha_juu(self, xs): return max(xs)
    def kiwango_cha_chini(self, xs): return min(xs)
    def mzizi(self, x): return _math.sqrt(x)
    def kipeo(self, base, exp): return base ** exp
hisabati = _Hisabati()

class _Maandishi:
    def herufi_kubwa(self, s): return s.upper()
    def herufi_ndogo(self, s): return s.lower()
    def unganisha(self, xs, sep=""): return sep.join(_str(i) for i in xs)
    def gawanya(self, s, sep=" "): return s.split(sep)
    def ina(self, s, part): return part in s
    def badilisha(self, s, old, neu): return s.replace(old, neu)
    def ondoa_nafasi(self, s): return s.strip()
maandishi = _Maandishi()

class _Orodha:
    def panga(self, xs):
        copy = list(xs)
        all_num = all(isinstance(x, (int, float)) and not isinstance(x, bool) for x in copy)
        all_str = all(isinstance(x, str) for x in copy)
        if not all_num and not all_str:
            raise Exception('Kazi "panga" inahitaji orodha ya namba pekee au maandishi pekee.')
        return sorted(copy)
    def geuza(self, xs): return list(xs)[::-1]
    def ina(self, xs, kitu): return kitu in xs
orodha = _Orodha()

class _Muda:
    def sasa(self):
        import datetime as _dt; return _dt.datetime.now().isoformat()
    def leo(self):
        import datetime as _dt; return _dt.date.today().isoformat()
    def mwaka(self):
        import datetime as _dt; return _dt.date.today().year
    def mwezi(self):
        import datetime as _dt; return _dt.date.today().month
    def siku(self):
        import datetime as _dt; return _dt.date.today().day
muda = _Muda()

class _Faili:
    def soma(self, path):
        with open(path, "r", encoding="utf-8") as f: return f.read()
    def andika(self, path, data=""):
        with open(path, "w", encoding="utf-8") as f: f.write(_str(data))
        return None
    def ipo(self, path):
        import os as _os; return _os.path.exists(path)
    def futa(self, path):
        import os as _os
        if _os.path.exists(path): _os.remove(path)
        return None
faili = _Faili()
`;
var PY_RESERVED = /* @__PURE__ */ new Set([
  "False",
  "None",
  "True",
  "and",
  "as",
  "assert",
  "async",
  "await",
  "break",
  "class",
  "continue",
  "def",
  "del",
  "elif",
  "else",
  "except",
  "finally",
  "for",
  "from",
  "global",
  "if",
  "import",
  "in",
  "is",
  "lambda",
  "nonlocal",
  "not",
  "or",
  "pass",
  "raise",
  "return",
  "try",
  "while",
  "with",
  "yield",
  "match",
  "case"
]);
function safeName(name) {
  if (PY_RESERVED.has(name)) return name + "_";
  return name;
}
function generatePython(program, somaModuli) {
  const out = [];
  function line(text, depth) {
    out.push("    ".repeat(depth) + text);
  }
  function block(stmts, depth) {
    if (stmts.length === 0) {
      line("pass", depth);
      return;
    }
    for (const s of stmts) emitStmt(s, depth);
  }
  function emitStmt(s, depth) {
    switch (s.kind) {
      case "VarDecl": {
        const n = s;
        line(`${safeName(n.name)} = ${expr(n.value)}`, depth);
        return;
      }
      case "Assign": {
        const n = s;
        line(`${lvalue(n.target)} = ${expr(n.value)}`, depth);
        return;
      }
      case "Print": {
        const n = s;
        line(`print(_onyesha(${expr(n.value)}))`, depth);
        return;
      }
      case "Input": {
        const n = s;
        line(`${safeName(n.name)} = input(_str(${expr(n.prompt)}))`, depth);
        return;
      }
      case "If": {
        const n = s;
        line(`if ${expr(n.cond)}:`, depth);
        block(n.then, depth + 1);
        if (n.otherwise !== null) {
          line("else:", depth);
          block(n.otherwise, depth + 1);
        }
        return;
      }
      case "ForEach": {
        const n = s;
        line(`for ${safeName(n.varName)} in ${expr(n.iterable)}:`, depth);
        block(n.body, depth + 1);
        return;
      }
      case "ForRange": {
        const n = s;
        line(`for ${safeName(n.varName)} in range(${expr(n.from)}, (${expr(n.to)}) + 1):`, depth);
        block(n.body, depth + 1);
        return;
      }
      case "While": {
        const n = s;
        line(`while ${expr(n.cond)}:`, depth);
        block(n.body, depth + 1);
        return;
      }
      case "FuncDecl": {
        const n = s;
        const params = n.params.map(safeName).join(", ");
        line(`def ${safeName(n.name)}(${params}):`, depth);
        block(n.body, depth + 1);
        return;
      }
      case "Return": {
        const n = s;
        line(n.value === null ? "return" : `return ${expr(n.value)}`, depth);
        return;
      }
      case "Try": {
        const n = s;
        line("try:", depth);
        block(n.body, depth + 1);
        line("except Exception:", depth);
        block(n.handler, depth + 1);
        return;
      }
      case "Import": {
        const n = s;
        if (n.isFile) {
          line(`# leta "${n.module}"`, depth);
          return;
        }
        const mod = STDLIB[n.module];
        if (mod) {
          for (const fn of Object.keys(mod)) line(`${safeName(fn)} = ${n.module}.${fn}`, depth);
        } else {
          line(`# leta ${n.module}`, depth);
        }
        return;
      }
      case "ListAdd": {
        const n = s;
        line(`(${expr(n.list)}).append(${expr(n.item)})`, depth);
        return;
      }
      case "ListRemove": {
        const n = s;
        line(`(${expr(n.list)}).remove(${expr(n.item)})`, depth);
        return;
      }
      case "FileWrite": {
        const n = s;
        line(`with open(${expr(n.path)}, "w", encoding="utf-8") as _f:`, depth);
        line(`_f.write(_str(${expr(n.data)}))`, depth + 1);
        return;
      }
      case "FileRead": {
        const n = s;
        line(`with open(${expr(n.path)}, "r", encoding="utf-8") as _f:`, depth);
        line(`${safeName(n.name)} = _f.read()`, depth + 1);
        return;
      }
      case "ExprStmt": {
        const n = s;
        line(expr(n.expr), depth);
        return;
      }
      default: {
        const _exhaustive = s;
        throw new Error(`SNIL codegen: aina ya sentensi haijatekelezwa: ${_exhaustive.kind}`);
      }
    }
  }
  function lvalue(target) {
    switch (target.kind) {
      case "Ident":
        return safeName(target.name);
      case "Index":
        return `${expr(target.target)}[${expr(target.index)}]`;
      case "Member":
        return `${expr(target.target)}[${str(target.name)}]`;
    }
  }
  function str(s) {
    return JSON.stringify(s);
  }
  function expr(e) {
    switch (e.kind) {
      case "NumberLit": {
        const v = e.value;
        return Number.isInteger(v) ? String(v) : String(v);
      }
      case "StringLit":
        return str(e.value);
      case "BoolLit":
        return e.value ? "True" : "False";
      case "NullLit":
        return "None";
      case "ListLit":
        return `[${e.items.map(expr).join(", ")}]`;
      case "DictLit":
        return `{${e.entries.map((en) => `${str(en.key)}: ${expr(en.value)}`).join(", ")}}`;
      case "Ident":
        return safeName(e.name);
      case "Binary":
        return binary(e);
      case "Unary":
        return unary(e);
      case "Call":
        return call(e);
      case "Index":
        return `${expr(e.target)}[${expr(e.index)}]`;
      case "Member":
        return `${expr(e.target)}[${str(e.name)}]`;
      default: {
        const _exhaustive = e;
        throw new Error(`SNIL codegen: aina ya msemo haijatekelezwa: ${_exhaustive.kind}`);
      }
    }
  }
  function binary(e) {
    const l = expr(e.left);
    const r = expr(e.right);
    switch (e.op) {
      case "+":
        return `_jumla(${l}, ${r})`;
      case "-":
        return `(${l} - ${r})`;
      case "*":
        return `(${l} * ${r})`;
      case "/":
        return `_gawanya(${l}, ${r})`;
      case "%":
        return `(${l} % ${r})`;
      case "==":
        return `(${l} == ${r})`;
      case "!=":
        return `(${l} != ${r})`;
      case "<":
        return `(${l} < ${r})`;
      case ">":
        return `(${l} > ${r})`;
      case "<=":
        return `(${l} <= ${r})`;
      case ">=":
        return `(${l} >= ${r})`;
      case "na":
        return `(${l} and ${r})`;
      case "au":
        return `(${l} or ${r})`;
    }
  }
  function unary(e) {
    const v = expr(e.operand);
    if (e.op === "sio") return `(not ${v})`;
    return `(-${v})`;
  }
  function call(e) {
    const args = e.args.map(expr).join(", ");
    if (e.callee === "idadi") return `_idadi(${args})`;
    if (e.callee === "maandishi") return `_maandishi(${args})`;
    return `${safeName(e.callee)}(${args})`;
  }
  function fileImportsOf(body) {
    const found = [];
    for (const s of body) {
      if (s.kind === "Import" && s.isFile) found.push(s);
    }
    return found;
  }
  const moduleOrder = [];
  const emitted = /* @__PURE__ */ new Set();
  const visiting = /* @__PURE__ */ new Set();
  function visitModule(imp) {
    const name = imp.module;
    if (emitted.has(name)) return;
    if (visiting.has(name)) return;
    if (!somaModuli) {
      throw new SnilError(
        `Moduli "${name}" haijapatikana.`,
        imp.line,
        "kutekeleza",
        "mazingira haya hayana kisuluhishi cha moduli (somaModuli)"
      );
    }
    const source = somaModuli(name);
    if (source == null) {
      throw new SnilError(`Moduli "${name}" haijapatikana.`, imp.line, "kutekeleza");
    }
    const modProgram = parse(tokenize(source));
    visiting.add(name);
    for (const dep of fileImportsOf(modProgram.body)) visitModule(dep);
    visiting.delete(name);
    if (!emitted.has(name)) {
      emitted.add(name);
      moduleOrder.push({ name, body: modProgram.body });
    }
  }
  for (const imp of fileImportsOf(program.body)) visitModule(imp);
  for (const mod of moduleOrder) {
    out.push(`# \u2500\u2500 moduli "${mod.name}" (imeingizwa moja kwa moja) \u2500\u2500`);
    for (const s of mod.body) emitStmt(s, 0);
  }
  for (const s of program.body) emitStmt(s, 0);
  return PRELUDE + "\n" + (out.length ? out.join("\n") + "\n" : "");
}

// src/codegen_js.ts
var PRELUDE2 = `// Auto-generated by SNIL \u2192 JavaScript codegen. Do not edit.
"use strict";
const _out = [];

function _str(x) {
  if (x === null || x === undefined) return "tupu";
  if (x === true) return "kweli";
  if (x === false) return "si_kweli";
  if (typeof x === "number") {
    if (Number.isInteger(x)) return String(x);
    return String(x);
  }
  if (typeof x === "string") return x;
  if (Array.isArray(x)) return "[" + x.map(_str).join(", ") + "]";
  if (typeof x === "object") {
    return "{" + Object.keys(x).map((k) => _str(k) + ": " + _str(x[k])).join(", ") + "}";
  }
  return String(x);
}

function _onyesha(x) { _out.push(_str(x)); }

function _kweli(x) {
  if (x === false || x === null || x === undefined) return false;
  if (x === 0) return false;
  if (x === "") return false;
  if (Array.isArray(x) && x.length === 0) return false;
  return true;
}

function _eq(a, b) {
  if (a === b) return true;
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    return a.every((x, i) => _eq(x, b[i]));
  }
  if (a && b && typeof a === "object" && typeof b === "object" && !Array.isArray(a) && !Array.isArray(b)) {
    const ka = Object.keys(a), kb = Object.keys(b);
    if (ka.length !== kb.length) return false;
    return ka.every((k) => Object.prototype.hasOwnProperty.call(b, k) && _eq(a[k], b[k]));
  }
  return false;
}

function _jumla(a, b) {
  if (typeof a === "string" || typeof b === "string") return _str(a) + _str(b);
  return a + b;
}

function _gawanya(a, b) {
  if (b === 0) throw new Error("Huwezi kugawanya kwa sifuri.");
  return a / b;
}

function _idadi(x) {
  if (Array.isArray(x) || typeof x === "string") return x.length;
  throw new Error('Kazi "idadi" inahitaji orodha au maandishi.');
}

function _ondoa(list, item) {
  const i = list.findIndex((x) => _eq(x, item));
  if (i >= 0) list.splice(i, 1);
}

// uliza (input) is not meaningful headless. Emit a polite stub that returns "".
function _uliza(prompt) {
  // In a Node/web headless context there is no interactive stdin; SNIL's default
  // io.uliza also returns "". Returning "" keeps behaviour deterministic.
  return "";
}

// \u2500\u2500 Global builtins (no leta): namba, maandishi, mzunguko, kamili \u2500\u2500
function namba(x) {
  if (typeof x === "boolean") throw new Error('Kazi "namba" inahitaji maandishi au namba.');
  if (typeof x === "number") return x;
  if (typeof x === "string") {
    const t = x.trim();
    const n = Number(t);
    if (t === "" || Number.isNaN(n)) throw new Error('Kazi "namba" haiwezi kugeuza "' + x + '" kuwa namba.');
    return n;
  }
  throw new Error('Kazi "namba" inahitaji maandishi au namba.');
}

function _maandishi(x) { return _str(x); }

function mzunguko(x) {
  if (typeof x !== "number") throw new Error('Kazi "mzunguko" inahitaji namba.');
  return Math.round(x);
}

function kamili(x) {
  if (typeof x !== "number") throw new Error('Kazi "kamili" inahitaji namba.');
  return Math.abs(x);
}

function _numList(args, fn) {
  let raw = (args.length === 1 && Array.isArray(args[0])) ? args[0] : args;
  for (const v of raw) if (typeof v !== "number") throw new Error('Kazi "' + fn + '" inahitaji namba.');
  return raw;
}

// \u2500\u2500 SNIL stdlib (leta hisabati / maandishi / orodha / muda / faili) \u2500\u2500
const hisabati = {
  jumla: (...a) => _numList(a, "jumla").reduce((x, y) => x + y, 0),
  wastani: (...a) => { const n = _numList(a, "wastani"); if (n.length === 0) throw new Error('Kazi "wastani" inahitaji angalau namba moja.'); return n.reduce((x, y) => x + y, 0) / n.length; },
  kiwango_cha_juu: (...a) => { const n = _numList(a, "kiwango_cha_juu"); if (n.length === 0) throw new Error('Kazi "kiwango_cha_juu" inahitaji angalau namba moja.'); return Math.max(...n); },
  kiwango_cha_chini: (...a) => { const n = _numList(a, "kiwango_cha_chini"); if (n.length === 0) throw new Error('Kazi "kiwango_cha_chini" inahitaji angalau namba moja.'); return Math.min(...n); },
  mzizi: (x) => { if (typeof x !== "number") throw new Error('Kazi "mzizi" inahitaji namba.'); if (x < 0) throw new Error('Kazi "mzizi" haiwezi kuchukua mzizi wa namba hasi.'); return Math.sqrt(x); },
  kipeo: (b, e) => { if (typeof b !== "number" || typeof e !== "number") throw new Error('Kazi "kipeo" inahitaji namba.'); return Math.pow(b, e); },
};

const maandishi = {
  herufi_kubwa: (s) => String(s).toUpperCase(),
  herufi_ndogo: (s) => String(s).toLowerCase(),
  unganisha: (list, sep) => { if (!Array.isArray(list)) throw new Error('Kazi "unganisha" inahitaji orodha.'); return list.map(_str).join(sep === undefined ? "" : sep); },
  gawanya: (s, sep) => { s = String(s); if (sep === undefined || sep === "") return s.split(""); return s.split(sep); },
  ina: (s, part) => String(s).includes(String(part)),
  badilisha: (s, oldS, neu) => String(s).split(String(oldS)).join(String(neu)),
  ondoa_nafasi: (s) => String(s).trim(),
};

const orodha = {
  panga: (list) => {
    if (!Array.isArray(list)) throw new Error('Kazi "panga" inahitaji orodha.');
    const copy = list.slice();
    const allNum = copy.every((x) => typeof x === "number");
    const allStr = copy.every((x) => typeof x === "string");
    if (!allNum && !allStr) throw new Error('Kazi "panga" inahitaji orodha ya namba pekee au maandishi pekee.');
    if (allNum) copy.sort((a, b) => a - b);
    else copy.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
    return copy;
  },
  geuza: (list) => { if (!Array.isArray(list)) throw new Error('Kazi "geuza" inahitaji orodha.'); return list.slice().reverse(); },
  ina: (list, kitu) => { if (!Array.isArray(list)) throw new Error('Kazi "ina" inahitaji orodha.'); return list.some((x) => _eq(x, kitu)); },
};

const muda = {
  sasa: () => new Date().toISOString(),
  leo: () => new Date().toISOString().slice(0, 10),
  mwaka: () => new Date().getFullYear(),
  mwezi: () => new Date().getMonth() + 1,
  siku: () => new Date().getDate(),
};

const faili = {
  soma: (path) => { const fs = require("fs"); return fs.readFileSync(String(path), "utf-8"); },
  andika: (path, data) => { const fs = require("fs"); fs.writeFileSync(String(path), _str(data === undefined ? "" : data), "utf-8"); return null; },
  ipo: (path) => { const fs = require("fs"); return fs.existsSync(String(path)); },
  futa: (path) => { const fs = require("fs"); if (fs.existsSync(String(path))) fs.unlinkSync(String(path)); return null; },
};

function _flush() { if (_out.length) console.log(_out.join("\\n")); }
`;
var JS_RESERVED = /* @__PURE__ */ new Set([
  "break",
  "case",
  "catch",
  "class",
  "const",
  "continue",
  "debugger",
  "default",
  "delete",
  "do",
  "else",
  "export",
  "extends",
  "false",
  "finally",
  "for",
  "function",
  "if",
  "import",
  "in",
  "instanceof",
  "new",
  "null",
  "return",
  "super",
  "switch",
  "this",
  "throw",
  "true",
  "try",
  "typeof",
  "var",
  "void",
  "while",
  "with",
  "yield",
  "let",
  "static",
  "enum",
  "await",
  "async",
  "implements",
  "interface",
  "package",
  "private",
  "protected",
  "public",
  "arguments",
  "eval"
]);
function safeName2(name) {
  if (JS_RESERVED.has(name)) return name + "_";
  return name;
}
function generateJS(program, somaModuli) {
  const out = [];
  function line(text, depth) {
    out.push("  ".repeat(depth) + text);
  }
  function block(stmts, depth) {
    for (const s of stmts) emitStmt(s, depth);
  }
  function emitStmt(s, depth) {
    switch (s.kind) {
      case "VarDecl": {
        const n = s;
        line(`var ${safeName2(n.name)} = ${expr(n.value)};`, depth);
        return;
      }
      case "Assign": {
        const n = s;
        line(`${lvalue(n.target)} = ${expr(n.value)};`, depth);
        return;
      }
      case "Print": {
        const n = s;
        line(`_onyesha(${expr(n.value)});`, depth);
        return;
      }
      case "Input": {
        const n = s;
        line(`var ${safeName2(n.name)} = _uliza(_str(${expr(n.prompt)}));`, depth);
        return;
      }
      case "If": {
        const n = s;
        line(`if (_kweli(${expr(n.cond)})) {`, depth);
        block(n.then, depth + 1);
        if (n.otherwise !== null) {
          line("} else {", depth);
          block(n.otherwise, depth + 1);
          line("}", depth);
        } else {
          line("}", depth);
        }
        return;
      }
      case "ForEach": {
        const n = s;
        line(`for (const ${safeName2(n.varName)} of ${expr(n.iterable)}) {`, depth);
        block(n.body, depth + 1);
        line("}", depth);
        return;
      }
      case "ForRange": {
        const n = s;
        const v = safeName2(n.varName);
        const from = `_from_${depth}_${v}`;
        const to = `_to_${depth}_${v}`;
        line(`{ const ${from} = ${expr(n.from)}, ${to} = ${expr(n.to)};`, depth);
        line(`if (${from} <= ${to}) {`, depth);
        line(`for (let ${v} = ${from}; ${v} <= ${to}; ${v}++) {`, depth + 1);
        block(n.body, depth + 2);
        line("}", depth + 1);
        line("} else {", depth);
        line(`for (let ${v} = ${from}; ${v} >= ${to}; ${v}--) {`, depth + 1);
        block(n.body, depth + 2);
        line("}", depth + 1);
        line("} }", depth);
        return;
      }
      case "While": {
        const n = s;
        line(`while (_kweli(${expr(n.cond)})) {`, depth);
        block(n.body, depth + 1);
        line("}", depth);
        return;
      }
      case "FuncDecl": {
        const n = s;
        const params = n.params.map(safeName2).join(", ");
        line(`function ${safeName2(n.name)}(${params}) {`, depth);
        block(n.body, depth + 1);
        line("}", depth);
        return;
      }
      case "Return": {
        const n = s;
        line(n.value === null ? "return;" : `return ${expr(n.value)};`, depth);
        return;
      }
      case "Try": {
        const n = s;
        line("try {", depth);
        block(n.body, depth + 1);
        line("} catch (_e) {", depth);
        block(n.handler, depth + 1);
        line("}", depth);
        return;
      }
      case "Import": {
        const n = s;
        if (n.isFile) {
          line(`// leta "${n.module}"`, depth);
          return;
        }
        const mod = STDLIB[n.module];
        if (mod) {
          for (const fn of Object.keys(mod)) line(`var ${safeName2(fn)} = ${n.module}.${fn};`, depth);
        } else {
          line(`// leta ${n.module}`, depth);
        }
        return;
      }
      case "ListAdd": {
        const n = s;
        line(`(${expr(n.list)}).push(${expr(n.item)});`, depth);
        return;
      }
      case "ListRemove": {
        const n = s;
        line(`_ondoa(${expr(n.list)}, ${expr(n.item)});`, depth);
        return;
      }
      case "FileWrite": {
        const n = s;
        line(`require("fs").writeFileSync(${expr(n.path)}, _str(${expr(n.data)}), "utf-8");`, depth);
        return;
      }
      case "FileRead": {
        const n = s;
        line(`var ${safeName2(n.name)} = require("fs").readFileSync(${expr(n.path)}, "utf-8");`, depth);
        return;
      }
      case "ExprStmt": {
        const n = s;
        line(`${expr(n.expr)};`, depth);
        return;
      }
      default: {
        const _exhaustive = s;
        throw new Error(`SNIL codegen: aina ya sentensi haijatekelezwa: ${_exhaustive.kind}`);
      }
    }
  }
  function lvalue(target) {
    switch (target.kind) {
      case "Ident":
        return safeName2(target.name);
      case "Index":
        return `${expr(target.target)}[${expr(target.index)}]`;
      case "Member":
        return `${expr(target.target)}[${str(target.name)}]`;
    }
  }
  function str(s) {
    return JSON.stringify(s);
  }
  function expr(e) {
    switch (e.kind) {
      case "NumberLit":
        return String(e.value);
      case "StringLit":
        return str(e.value);
      case "BoolLit":
        return e.value ? "true" : "false";
      case "NullLit":
        return "null";
      case "ListLit":
        return `[${e.items.map(expr).join(", ")}]`;
      case "DictLit":
        return `{${e.entries.map((en) => `${str(en.key)}: ${expr(en.value)}`).join(", ")}}`;
      case "Ident":
        return safeName2(e.name);
      case "Binary":
        return binary(e);
      case "Unary":
        return unary(e);
      case "Call":
        return call(e);
      case "Index":
        return `${expr(e.target)}[${expr(e.index)}]`;
      case "Member":
        return `${expr(e.target)}[${str(e.name)}]`;
      default: {
        const _exhaustive = e;
        throw new Error(`SNIL codegen: aina ya msemo haijatekelezwa: ${_exhaustive.kind}`);
      }
    }
  }
  function binary(e) {
    const l = expr(e.left);
    const r = expr(e.right);
    switch (e.op) {
      case "+":
        return `_jumla(${l}, ${r})`;
      case "-":
        return `(${l} - ${r})`;
      case "*":
        return `(${l} * ${r})`;
      case "/":
        return `_gawanya(${l}, ${r})`;
      case "%":
        return `(${l} % ${r})`;
      case "==":
        return `_eq(${l}, ${r})`;
      case "!=":
        return `(!_eq(${l}, ${r}))`;
      case "<":
        return `(${l} < ${r})`;
      case ">":
        return `(${l} > ${r})`;
      case "<=":
        return `(${l} <= ${r})`;
      case ">=":
        return `(${l} >= ${r})`;
      // na/au short-circuit AND return a boolean (matches interpreter, which
      // returns isTruthy of the deciding operand). Wrap operands in _kweli.
      case "na":
        return `(_kweli(${l}) ? _kweli(${r}) : false)`;
      case "au":
        return `(_kweli(${l}) ? true : _kweli(${r}))`;
    }
  }
  function unary(e) {
    const v = expr(e.operand);
    if (e.op === "sio") return `(!_kweli(${v}))`;
    return `(-${v})`;
  }
  function call(e) {
    const args = e.args.map(expr).join(", ");
    if (e.callee === "idadi") return `_idadi(${args})`;
    if (e.callee === "maandishi") return `_maandishi(${args})`;
    return `${safeName2(e.callee)}(${args})`;
  }
  function fileImportsOf(body) {
    const found = [];
    for (const s of body) {
      if (s.kind === "Import" && s.isFile) found.push(s);
    }
    return found;
  }
  const moduleOrder = [];
  const emitted = /* @__PURE__ */ new Set();
  const visiting = /* @__PURE__ */ new Set();
  function visitModule(imp) {
    const name = imp.module;
    if (emitted.has(name)) return;
    if (visiting.has(name)) return;
    if (!somaModuli) {
      throw new SnilError(
        `Moduli "${name}" haijapatikana.`,
        imp.line,
        "kutekeleza",
        "mazingira haya hayana kisuluhishi cha moduli (somaModuli)"
      );
    }
    const source = somaModuli(name);
    if (source == null) {
      throw new SnilError(`Moduli "${name}" haijapatikana.`, imp.line, "kutekeleza");
    }
    const modProgram = parse(tokenize(source));
    visiting.add(name);
    for (const dep of fileImportsOf(modProgram.body)) visitModule(dep);
    visiting.delete(name);
    if (!emitted.has(name)) {
      emitted.add(name);
      moduleOrder.push({ name, body: modProgram.body });
    }
  }
  for (const imp of fileImportsOf(program.body)) visitModule(imp);
  for (const mod of moduleOrder) {
    out.push(`// \u2500\u2500 moduli "${mod.name}" (imeingizwa moja kwa moja) \u2500\u2500`);
    for (const s of mod.body) emitStmt(s, 0);
  }
  for (const s of program.body) emitStmt(s, 0);
  out.push("_flush();");
  return PRELUDE2 + "\n" + out.join("\n") + "\n";
}

// src/index.ts
function parse2(source) {
  return parse(tokenize(source));
}
function run(source, io = {}) {
  const lines = [];
  const fullIO = {
    andika: io.andika ?? ((t) => lines.push(t)),
    uliza: io.uliza ?? (() => ""),
    somaFaili: io.somaFaili,
    andikaFaili: io.andikaFaili,
    somaModuli: io.somaModuli
  };
  try {
    interpret(parse2(source), fullIO);
    return { output: lines.join("\n"), error: null };
  } catch (e) {
    const err = e instanceof SnilError ? e : new SnilError(String(e?.message ?? e), 0, "kutekeleza");
    return { output: lines.join("\n"), error: err };
  }
}
function toPython(source, somaModuli) {
  return generatePython(parse2(source), somaModuli);
}
function toJS(source, somaModuli) {
  return generateJS(parse2(source), somaModuli);
}
export {
  SnilError,
  parse2 as parse,
  run,
  toJS,
  toPython,
  tokenize
};
//# sourceMappingURL=index.js.map