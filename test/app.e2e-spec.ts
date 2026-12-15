import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp } from './helpers/createTestApp.js';
import { db } from '../src/prisma/db.js';

describe('AppController (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp()
  })

  afterAll(async () => {
    await app.close()
    await db.close()
  })

  it('/health (GET)', () => {
    return request(app.getHttpServer())
      .get('/health')
      .expect(200)
      .expect({ status: 'ok' });
  });
});
