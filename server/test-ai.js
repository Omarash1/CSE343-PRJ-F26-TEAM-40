
require("dotenv").config();
const { generateSummary } = require("./src/services/ai");
const sample =
  "Yesterday my cat figured out how to open the door handle. Now nothing in the house is safe, " +
  "and she keeps escaping to the garden to chase birds. I tried a child lock but she learned that too.";

generateSummary(sample)
  .then((s) => console.log("SUMMARY:", s))
  .catch((e) => console.log("ERROR:", e.status, e.message));