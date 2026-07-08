const major = Number(process.versions.node.split(".")[0]);

if (major < 20) {
  console.error(
    `Node.js ${process.versions.node} はサポート対象外です。Wrangler 4 は Node 20 以上が必要です。`,
  );
  console.error("次を実行してください: nvm use");
  process.exit(1);
}
