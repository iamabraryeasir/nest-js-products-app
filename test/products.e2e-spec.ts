import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';

describe('Products (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /products returns every product', async () => {
    const { body } = await request(app.getHttpServer())
      .get('/products')
      .expect(200);

    expect(body).toHaveLength(10);
  });

  it('converts the inStock query param from a string to a boolean', async () => {
    const { body } = await request(app.getHttpServer())
      .get('/products?inStock=false')
      .expect(200);

    expect(body.map((p: { id: string }) => p.id)).toEqual(['5', '10']);
  });

  it('converts minPrice and maxPrice from strings to numbers', async () => {
    const { body } = await request(app.getHttpServer())
      .get('/products?minPrice=50&maxPrice=60')
      .expect(200);

    expect(body.map((p: { id: string }) => p.id)).toEqual(['4', '6']);
  });

  it('combines optional filters', async () => {
    const { body } = await request(app.getHttpServer())
      .get('/products?category=bottoms&inStock=true&minPrice=50')
      .expect(200);

    expect(body.map((p: { id: string }) => p.id)).toEqual(['6', '8']);
  });

  it('answers 400 when inStock is not a boolean', async () => {
    await request(app.getHttpServer()).get('/products?inStock=yes').expect(400);
  });

  it('answers 400 when a price is not a number', async () => {
    await request(app.getHttpServer())
      .get('/products?minPrice=cheap')
      .expect(400);
  });

  it('answers 400 when minPrice is above maxPrice', async () => {
    await request(app.getHttpServer())
      .get('/products?minPrice=100&maxPrice=10')
      .expect(400);
  });
});
