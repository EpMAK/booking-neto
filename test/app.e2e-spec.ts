import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { DataSource } from 'typeorm';
import request from 'supertest';
import { mkdirSync } from 'node:fs';
import { UserRole } from '../src/users/entities/user.entity';

describe('Workshop Booking API', () => {
  let app: INestApplication;
  let userToken: string;
  let adminToken: string;
  let workshopId: number;
  let bookingId: number;

  beforeAll(async () => {
    mkdirSync('data', { recursive: true });
    process.env.SQLITE_NAME = `data/test-${Date.now()}.sqlite`;
    process.env.JWT_SECRET = 'test-secret';

    const { AppModule } = await import('../src/app.module');
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('регистрирует пользователя и не возвращает пароль', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        username: 'student',
        email: 'student@example.com',
        password: 'password123',
      })
      .expect(201);

    userToken = response.body.token;

    expect(response.body.user.username).toBe('student');
    expect(response.body.user.passwordHash).toBeUndefined();
  });

  it('создает администратора через регистрацию и обновляет роль в БД', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        username: 'admin',
        email: 'admin@example.com',
        password: 'password123',
      })
      .expect(201);

    const dataSource = app.get(DataSource);
    await dataSource.getRepository('User').update(
      { username: 'admin' },
      { role: UserRole.ADMIN },
    );

    const loginResponse = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ username: 'admin', password: 'password123' })
      .expect(200);

    adminToken = loginResponse.body.token ?? response.body.token;
  });

  it('не дает обычному пользователю создавать мастер-классы', async () => {
    await request(app.getHttpServer())
      .post('/api/workshops')
      .set('Authorization', `Token ${userToken}`)
      .send({
        title: 'Запрещено',
        description: 'Недоступно',
        startsAt: '2030-07-01T10:00:00.000Z',
        capacity: 10,
      })
      .expect(403);
  });

  it('позволяет администратору создать мастер-класс', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/workshops')
      .set('Authorization', `Token ${adminToken}`)
      .send({
        title: 'NestJS REST',
        description: 'Создание API',
        startsAt: '2030-07-01T10:00:00.000Z',
        capacity: 1,
      })
      .expect(201);

    workshopId = response.body.id;

    expect(response.body.createdBy.username).toBe('admin');
    expect(response.body.availableSeats).toBe(1);
  });

  it('публично возвращает список мастер-классов', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/workshops')
      .expect(200);

    expect(response.body).toHaveLength(1);
    expect(response.body[0].title).toBe('NestJS REST');
  });

  it('создает бронь один раз и запрещает дубль', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/bookings')
      .set('Authorization', `Token ${userToken}`)
      .send({ workshopId })
      .expect(201);

    bookingId = response.body.id;

    await request(app.getHttpServer())
      .post('/api/bookings')
      .set('Authorization', `Token ${userToken}`)
      .send({ workshopId })
      .expect(400);
  });

  it('показывает только свои бронирования и отменяет бронь', async () => {
    const listResponse = await request(app.getHttpServer())
      .get('/api/bookings')
      .set('Authorization', `Token ${userToken}`)
      .expect(200);

    expect(listResponse.body).toHaveLength(1);

    await request(app.getHttpServer())
      .delete(`/api/bookings/${bookingId}`)
      .set('Authorization', `Token ${userToken}`)
      .expect(204);
  });
});
