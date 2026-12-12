import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { errorHandler } from './middleware/errorHandler.js';
import { notFound } from './middleware/notFound.js';
import { routes } from './routes/index.js';

export const app = express();

app.use(helmet());
app.use(cors({ origin: env.CLIENT_ORIGIN }));
if (env.NODE_ENV !== 'test') {
  app.use(morgan(env.NODE_ENV === 'production' ? 'tiny' : 'dev'));
}
const keepRaw = (req, res, buf) => {
  if (req.originalUrl.startsWith('/api/hooks/sentry/')) req.rawBody = buf;
};

app.use(express.json({ limit: '200kb', verify: keepRaw }));
app.use('/api', routes);

if (env.CLIENT_DIST) {
  const root = env.CLIENT_DIST;
  app.use(
    '/assets',
    express.static(`${root}/assets`, { immutable: true, maxAge: '1y' }),
  );
  app.use(express.static(root, { index: false }));
  app.get(/^\/(?!api\/).*/, (req, res) => res.sendFile('index.html', { root }));
}
app.use(notFound);
app.use(errorHandler);
