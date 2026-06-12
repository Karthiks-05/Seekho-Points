import express from 'express';
import cors from 'cors';
import { VIDEOS_DIR } from './db.js';
import { api } from './routes.js';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());
app.use('/videos', express.static(VIDEOS_DIR));
app.use('/api', api);

app.listen(PORT, () => {
  console.log(`Seekho demo server on http://localhost:${PORT}`);
});
