import { setupApp } from "../../src/app.setup.js";
import { AppModule } from "../../src/app.module.js";
import { Test } from "@nestjs/testing";
import { INestApplication } from "@nestjs/common";
import { App } from "supertest/types.js";

export async function createTestApp() {
  let app: INestApplication<App>;

  const moduleFixture = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();

  app = moduleFixture.createNestApplication();

  setupApp(app);

  await app.init()

  return app
}