const express = require('express');

const app = express();
const port = Number(process.env.PORT) || 3000;

app.get('/', (_request, response) => {
  response.json({ message: 'Latihan Dependensi & Build', status: 'ok' });
});

if (require.main === module) {
  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on port ${port}`);
  });
}

module.exports = app;
