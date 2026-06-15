'use client';

import { FormEvent, useEffect, useMemo, useState } from 'react';

type User = {
  id: number;
  username: string;
  email: string;
  role: 'user' | 'admin';
};

type Workshop = {
  id: number;
  title: string;
  description: string;
  startsAt: string;
  capacity: number;
  availableSeats: number;
  createdBy: User | null;
};

type Booking = {
  id: number;
  workshop: Pick<Workshop, 'id' | 'title' | 'description' | 'startsAt' | 'capacity'>;
  createdAt: string;
};

type AuthResponse = {
  token: string;
  user: User;
};

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000/api';

export default function Home() {
  const [token, setToken] = useState('');
  const [user, setUser] = useState<User | null>(null);
  const [workshops, setWorkshops] = useState<Workshop[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [authForm, setAuthForm] = useState({
    username: 'student',
    email: 'student@example.com',
    password: 'password123',
  });
  const [workshopForm, setWorkshopForm] = useState({
    title: 'NestJS REST API',
    description: 'Создание REST API на NestJS.',
    startsAt: '2030-07-01T10:00:00.000Z',
    capacity: 20,
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const authHeader = useMemo<Record<string, string>>(() => {
    const headers: Record<string, string> = {};

    if (!token) {
      return headers;
    }

    headers.Authorization = `Token ${token}`;
    return headers;
  }, [token]);

  useEffect(() => {
    const savedToken = localStorage.getItem('token') ?? '';
    const savedUser = localStorage.getItem('user');

    if (savedToken) {
      setToken(savedToken);
    }

    if (savedUser) {
      setUser(JSON.parse(savedUser) as User);
    }

    void loadWorkshops();
  }, []);

  useEffect(() => {
    if (token) {
      void loadBookings(token);
    } else {
      setBookings([]);
    }
  }, [token]);

  async function requestJson<T>(
    path: string,
    init?: RequestInit,
  ): Promise<T> {
    const response = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers ?? {}),
      },
    });

    if (!response.ok) {
      const errorBody = await response.json().catch(() => null);
      const errorMessage =
        errorBody?.message instanceof Array
          ? errorBody.message.join(', ')
          : errorBody?.message ?? 'Запрос завершился ошибкой.';
      throw new Error(errorMessage);
    }

    if (response.status === 204) {
      return undefined as T;
    }

    return response.json() as Promise<T>;
  }

  async function runAction(action: () => Promise<void>) {
    setLoading(true);
    setMessage('');

    try {
      await action();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Неизвестная ошибка.');
    } finally {
      setLoading(false);
    }
  }

  async function loadWorkshops() {
    const data = await requestJson<Workshop[]>('/workshops');
    setWorkshops(data);
  }

  async function loadBookings(activeToken = token) {
    const data = await requestJson<Booking[]>('/bookings', {
      headers: { Authorization: `Token ${activeToken}` },
    });
    setBookings(data);
  }

  async function submitAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await runAction(async () => {
      const payload =
        mode === 'register'
          ? authForm
          : { username: authForm.username, password: authForm.password };
      const data = await requestJson<AuthResponse>(`/auth/${mode}`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      setToken(data.token);
      setUser(data.user);
      setMessage('Вход выполнен.');
    });
  }

  async function createBooking(workshopId: number) {
    await runAction(async () => {
      await requestJson<Booking>('/bookings', {
        method: 'POST',
        headers: authHeader,
        body: JSON.stringify({ workshopId }),
      });
      await loadWorkshops();
      await loadBookings();
      setMessage('Бронирование создано.');
    });
  }

  async function cancelBooking(bookingId: number) {
    await runAction(async () => {
      await requestJson<void>(`/bookings/${bookingId}`, {
        method: 'DELETE',
        headers: authHeader,
      });
      await loadWorkshops();
      await loadBookings();
      setMessage('Бронирование отменено.');
    });
  }

  async function createWorkshop(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await runAction(async () => {
      await requestJson<Workshop>('/workshops', {
        method: 'POST',
        headers: authHeader,
        body: JSON.stringify(workshopForm),
      });
      await loadWorkshops();
      setMessage('Мастер-класс создан.');
    });
  }

  function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken('');
    setUser(null);
    setMessage('Вы вышли из системы.');
  }

  return (
    <main className="shell">
      <section className="topbar">
        <div>
          <p className="eyebrow">Workshop Booking System</p>
          <h1>Бронирование мастер-классов</h1>
        </div>
        <button className="ghost" onClick={() => void runAction(loadWorkshops)}>
          Обновить
        </button>
      </section>

      {message && <div className="notice">{message}</div>}

      <section className="grid">
        <aside className="panel">
          <div className="tabs">
            <button
              className={mode === 'login' ? 'active' : ''}
              onClick={() => setMode('login')}
            >
              Вход
            </button>
            <button
              className={mode === 'register' ? 'active' : ''}
              onClick={() => setMode('register')}
            >
              Регистрация
            </button>
          </div>

          {user ? (
            <div className="account">
              <strong>{user.username}</strong>
              <span>{user.role === 'admin' ? 'Администратор' : 'Пользователь'}</span>
              <button onClick={logout}>Выйти</button>
            </div>
          ) : (
            <form onSubmit={submitAuth} className="form">
              <label>
                Имя пользователя
                <input
                  value={authForm.username}
                  onChange={(event) =>
                    setAuthForm({ ...authForm, username: event.target.value })
                  }
                />
              </label>
              {mode === 'register' && (
                <label>
                  Email
                  <input
                    value={authForm.email}
                    onChange={(event) =>
                      setAuthForm({ ...authForm, email: event.target.value })
                    }
                  />
                </label>
              )}
              <label>
                Пароль
                <input
                  type="password"
                  value={authForm.password}
                  onChange={(event) =>
                    setAuthForm({ ...authForm, password: event.target.value })
                  }
                />
              </label>
              <button disabled={loading}>
                {mode === 'login' ? 'Войти' : 'Зарегистрироваться'}
              </button>
            </form>
          )}

          <section className="bookings">
            <h2>Мои бронирования</h2>
            {!user && <p className="muted">Войдите, чтобы увидеть бронирования.</p>}
            {bookings.map((booking) => (
              <article key={booking.id} className="booking">
                <strong>{booking.workshop.title}</strong>
                <span>{new Date(booking.workshop.startsAt).toLocaleString('ru-RU')}</span>
                <button onClick={() => void cancelBooking(booking.id)}>
                  Отменить
                </button>
              </article>
            ))}
          </section>
        </aside>

        <section className="content">
          <div className="section-title">
            <h2>Мастер-классы</h2>
            <span>{workshops.length}</span>
          </div>

          <div className="cards">
            {workshops.map((workshop) => (
              <article key={workshop.id} className="card">
                <div>
                  <h3>{workshop.title}</h3>
                  <p>{workshop.description}</p>
                </div>
                <dl>
                  <div>
                    <dt>Дата</dt>
                    <dd>{new Date(workshop.startsAt).toLocaleString('ru-RU')}</dd>
                  </div>
                  <div>
                    <dt>Места</dt>
                    <dd>
                      {workshop.availableSeats} из {workshop.capacity}
                    </dd>
                  </div>
                </dl>
                <button
                  disabled={!user || workshop.availableSeats <= 0 || loading}
                  onClick={() => void createBooking(workshop.id)}
                >
                  Забронировать
                </button>
              </article>
            ))}
          </div>

          {user?.role === 'admin' && (
            <form onSubmit={createWorkshop} className="panel form admin-form">
              <h2>Новый мастер-класс</h2>
              <label>
                Название
                <input
                  value={workshopForm.title}
                  onChange={(event) =>
                    setWorkshopForm({ ...workshopForm, title: event.target.value })
                  }
                />
              </label>
              <label>
                Описание
                <textarea
                  value={workshopForm.description}
                  onChange={(event) =>
                    setWorkshopForm({
                      ...workshopForm,
                      description: event.target.value,
                    })
                  }
                />
              </label>
              <label>
                Дата ISO
                <input
                  value={workshopForm.startsAt}
                  onChange={(event) =>
                    setWorkshopForm({
                      ...workshopForm,
                      startsAt: event.target.value,
                    })
                  }
                />
              </label>
              <label>
                Вместимость
                <input
                  type="number"
                  min="1"
                  value={workshopForm.capacity}
                  onChange={(event) =>
                    setWorkshopForm({
                      ...workshopForm,
                      capacity: Number(event.target.value),
                    })
                  }
                />
              </label>
              <button disabled={loading}>Создать мастер-класс</button>
            </form>
          )}
        </section>
      </section>
    </main>
  );
}
