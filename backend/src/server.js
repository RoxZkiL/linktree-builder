const app = require('./app');
const db = require('./config/db');

const port = Number(process.env.PORT || 4000);

async function bootstrap() {
  try {
    if (!process.env.JWT_SECRET) {
      throw new Error('JWT_SECRET is required');
    }

    await db.query('SELECT 1');
    app.listen(port, () => {
      console.log(`Server running on port ${port}`);
    });
  } catch (error) {
    const errorMessage = error && error.message ? error.message : String(error);
    const errorCode = error && error.code ? ` [${error.code}]` : '';
    console.error(`Failed to start server${errorCode}: ${errorMessage}`);
    process.exit(1);
  }
}

bootstrap();
