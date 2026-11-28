import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { setupApp } from './app.setup.js';
import { ConfigService } from '@nestjs/config';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  setupApp(app);

  const configService = app.get(ConfigService);

  await app.listen(configService.get('PORT') ?? 3000, () => {
    console.log(
      `Server is running on port ${configService.get('PORT') ?? 3000}`,
    );
  });
}
bootstrap();
