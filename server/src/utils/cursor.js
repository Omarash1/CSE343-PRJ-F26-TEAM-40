// A cursor remembers where the last page ended: { v: sort value, id: post _id }.
// It is sent to the client as one base64 string, and the client just sends it back.
function encodeCursor(value, id) {
  return Buffer.from(JSON.stringify({ v: value, id: String(id) })).toString("base64url");
}

function decodeCursor(cursor) {
  try {
    return JSON.parse(Buffer.from(cursor, "base64url").toString("utf8"));
  } catch {
    return null;
  }
}

module.exports = { encodeCursor, decodeCursor };