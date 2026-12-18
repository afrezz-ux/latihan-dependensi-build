const express = require('express');

const app = express();
const port = Number(process.env.PORT) || 3000;

app.get('/', (_request, response) => {
  response.json({ service: 'B', express: require('express/package.json').version });
});

app.listen(port, '0.0.0.0', () => {
  console.log(`Service B listening on port ${port}`);
});
