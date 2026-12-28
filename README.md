# Web-ларёк

Проектная работа «Бэкенд приложения».

## Репозиторий

https://github.com/VladimirIar/bad-server


## Реализованные меры безопасности

- Санитизация пользовательского HTML.
- Защита от XSS.
- Защита критических запросов CSRF-токенами.
- Валидация входных данных с использованием Joi.
- Защита от NoSQL-инъекций.
- Экранирование поисковых регулярных выражений.
- Ограничение размеров запросов и загружаемых файлов.
- Проверка форматов изображений.
- Безопасная раздача статических файлов.
- Разграничение прав пользователей и администратора.
- Хэширование паролей через bcrypt.
- Ограничение частоты запросов.
- Кэширование каталога товаров.
- Настройка защитных HTTP-заголовков.
- Ограничение размера Docker-логов.
- Аудит npm-зависимостей.


## Запуск

Перед первым запуском создайте файлы окружения из примеров.

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Запустите MongoDB и импортируйте учебные данные.

```bash
docker compose up -d --wait mongo
docker compose exec -T mongo mongoimport --authenticationDatabase admin -u root -p example -d weblarek -c users --jsonArray < .dump/weblarek.users.json
docker compose exec -T mongo mongoimport --authenticationDatabase admin -u root -p example -d weblarek -c products --jsonArray < .dump/weblarek.products.json
docker compose up -d --build
```

Откройте каталог на http://localhost/. Вход доступен на http://localhost/login/, админка — на http://localhost/admin/. Учебные учётные записи описаны в [инструкции к данным](.dump/README.md).

Если порт 80 занят, задайте другой, например `BAD_SERVER_HTTP_PORT=18018 docker compose up -d`, и откройте http://localhost:18018/.
