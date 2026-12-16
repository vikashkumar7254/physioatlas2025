import dotenv from 'dotenv';
import { createBaseApp, attachErrorHandler } from '../server/app.js';

dotenv.config({ path: ['.env.local', '.env'] });

const app = createBaseApp();
attachErrorHandler(app);

export default app;
