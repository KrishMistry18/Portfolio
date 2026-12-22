const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.static(path.resolve(__dirname)));

app.listen(PORT, () => {
  console.log(`Portfolio V1.5 running at http://localhost:${PORT}`);
});
