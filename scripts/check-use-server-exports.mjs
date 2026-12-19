import fs from "node:fs";
import path from "node:path";

import ts from "typescript";

const root = process.cwd();
const ignoredDirectories = new Set([
  ".git",
  ".next",
  "node_modules",
  "out",
  "playwright-report",
  "test-results",
]);
const sourceExtensions = new Set([
  ".ts",
  ".tsx",
  ".mts",
  ".cts",
  ".js",
  ".jsx",
  ".mjs",
  ".cjs",
]);

function collectSourceFiles(directory, files = []) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!ignoredDirectories.has(entry.name)) {
        collectSourceFiles(path.join(directory, entry.name), files);
      }
      continue;
    }
    if (sourceExtensions.has(path.extname(entry.name))) {
      files.push(path.join(directory, entry.name));
    }
  }
  return files;
}

function isUseServerStatement(node) {
  return (
    ts.isExpressionStatement(node) &&
    ts.isStringLiteral(node.expression) &&
    node.expression.text === "use server"
  );
}

function getUseServerInfo(sourceFile) {
  const fileLevel = sourceFile.statements.some(isUseServerStatement);
  const inlineFunctions = [];

  function visit(node) {
    if (
      ts.isFunctionLike(node) &&
      node.body &&
      ts.isBlock(node.body) &&
      node.body.statements.some(isUseServerStatement)
    ) {
      inlineFunctions.push(node);
    }
    ts.forEachChild(node, visit);
  }
  visit(sourceFile);
  return { fileLevel, inlineFunctions };
}

function hasModifier(node, kind) {
  return ts.canHaveModifiers(node)
    ? Boolean(ts.getModifiers(node)?.some((modifier) => modifier.kind === kind))
    : false;
}

function isAsyncFunctionNode(node) {
  return (
    (ts.isFunctionDeclaration(node) ||
      ts.isFunctionExpression(node) ||
      ts.isArrowFunction(node) ||
      ts.isMethodDeclaration(node)) &&
    hasModifier(node, ts.SyntaxKind.AsyncKeyword)
  );
}

function resolvedSymbol(symbol, checker) {
  if (!symbol) return null;
  if (symbol.flags & ts.SymbolFlags.Alias) {
    try {
      return checker.getAliasedSymbol(symbol);
    } catch {
      return symbol;
    }
  }
  return symbol;
}

function isAsyncFunctionSymbol(symbol, checker) {
  const target = resolvedSymbol(symbol, checker);
  if (!target || !(target.flags & ts.SymbolFlags.Value)) return false;
  const declaration =
    target.valueDeclaration ??
    target.declarations?.find(
      (candidate) =>
        ts.isFunctionDeclaration(candidate) ||
        ts.isVariableDeclaration(candidate),
    );
  if (!declaration) return false;
  if (isAsyncFunctionNode(declaration)) return true;
  return (
    ts.isVariableDeclaration(declaration) &&
    Boolean(declaration.initializer) &&
    isAsyncFunctionNode(declaration.initializer)
  );
}

function lineOf(sourceFile, node) {
  return (
    sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile)).line + 1
  );
}

function exportName(node) {
  if ("name" in node && node.name) return node.name.getText();
  return "default";
}

function inspectExports(sourceFile, checker) {
  const failures = [];
  const fail = (node, name, reason) => {
    failures.push({ line: lineOf(sourceFile, node), name, reason });
  };

  for (const statement of sourceFile.statements) {
    if (ts.isExportDeclaration(statement)) {
      if (statement.isTypeOnly) continue;
      if (statement.exportClause && ts.isNamedExports(statement.exportClause)) {
        for (const specifier of statement.exportClause.elements) {
          if (specifier.isTypeOnly) continue;
          const symbol = checker.getSymbolAtLocation(specifier.name);
          if (!isAsyncFunctionSymbol(symbol, checker)) {
            fail(
              specifier,
              specifier.name.text,
              "runtime re-export is not an async function",
            );
          }
        }
        continue;
      }

      if (statement.moduleSpecifier) {
        const moduleSymbol = checker.getSymbolAtLocation(
          statement.moduleSpecifier,
        );
        const exports = moduleSymbol
          ? checker.getExportsOfModule(moduleSymbol)
          : [];
        if (!moduleSymbol) {
          fail(statement, "*", "could not resolve runtime export *");
          continue;
        }
        for (const symbol of exports) {
          const target = resolvedSymbol(symbol, checker);
          if (target && !(target.flags & ts.SymbolFlags.Value)) continue;
          if (!isAsyncFunctionSymbol(symbol, checker)) {
            fail(
              statement,
              symbol.name,
              "export * includes a non-async runtime value",
            );
          }
        }
      }
      continue;
    }

    if (ts.isExportAssignment(statement)) {
      if (!isAsyncFunctionNode(statement.expression)) {
        const symbol = checker.getSymbolAtLocation(statement.expression);
        if (!isAsyncFunctionSymbol(symbol, checker)) {
          fail(statement, "default", "default export is not an async function");
        }
      }
      continue;
    }

    if (!hasModifier(statement, ts.SyntaxKind.ExportKeyword)) continue;
    if (
      ts.isInterfaceDeclaration(statement) ||
      ts.isTypeAliasDeclaration(statement)
    ) {
      continue;
    }
    if (ts.isFunctionDeclaration(statement)) {
      if (!isAsyncFunctionNode(statement)) {
        fail(
          statement,
          exportName(statement),
          "exported function is not async",
        );
      }
      continue;
    }
    if (ts.isVariableStatement(statement)) {
      for (const declaration of statement.declarationList.declarations) {
        if (
          !declaration.initializer ||
          !isAsyncFunctionNode(declaration.initializer)
        ) {
          fail(
            declaration,
            exportName(declaration),
            "exported value is not an async function",
          );
        }
      }
      continue;
    }
    fail(
      statement,
      exportName(statement),
      "exported runtime declaration is not an async function",
    );
  }
  return failures;
}

const files = collectSourceFiles(root);
const program = ts.createProgram(files, {
  allowJs: true,
  checkJs: false,
  jsx: ts.JsxEmit.ReactJSX,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  skipLibCheck: true,
  target: ts.ScriptTarget.ESNext,
});
const checker = program.getTypeChecker();
const problems = [];
let checkedFiles = 0;

for (const sourceFile of program.getSourceFiles()) {
  if (!files.includes(sourceFile.fileName)) continue;
  const info = getUseServerInfo(sourceFile);
  if (!info.fileLevel && info.inlineFunctions.length === 0) continue;
  checkedFiles += 1;

  for (const inlineFunction of info.inlineFunctions) {
    if (!isAsyncFunctionNode(inlineFunction)) {
      problems.push({
        file: sourceFile.fileName,
        line: lineOf(sourceFile, inlineFunction),
        name: inlineFunction.name?.getText() ?? "inline server function",
        reason: 'function containing "use server" is not async',
      });
    }
  }
  for (const failure of inspectExports(sourceFile, checker)) {
    problems.push({ file: sourceFile.fileName, ...failure });
  }
}

if (problems.length > 0) {
  console.error('Invalid exports in files containing "use server":');
  for (const problem of problems) {
    console.error(
      `- ${path.relative(root, problem.file)}:${problem.line} ${problem.name}: ${problem.reason}`,
    );
  }
  process.exitCode = 1;
} else {
  console.log(
    `Checked ${checkedFiles} file${checkedFiles === 1 ? "" : "s"} containing \"use server\": exports are async functions or types only.`,
  );
}
