import './instrument';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { json, urlencoded } from 'express';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Veilige HTTP-headers (clickjacking, MIME-sniffing, HSTS, verbergt
  // X-Powered-By, enz.). crossOriginResourcePolicy op 'cross-origin' omdat de
  // API door een aparte frontend-origin (Vercel / localhost:3000) wordt gebruikt.
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );

  // Achter de nginx-proxy: vertrouw X-Forwarded-For zodat rate-limiting het
  // echte client-IP ziet i.p.v. dat van de proxy.
  app.getHttpAdapter().getInstance().set('trust proxy', 1);

  // Leest cookies in req.cookies (o.a. de HttpOnly refresh-token + csrf-token).
  app.use(cookieParser());

  app.setGlobalPrefix('api');

  // Ruimere body-limiet zodat een profielfoto (data-URL) past.
  app.use(json({ limit: '5mb' }));
  app.use(urlencoded({ limit: '5mb', extended: true }));

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );

  app.enableCors({
    origin: 'http://localhost:3000',
    credentials: true,
  });

  // Swagger/OpenAPI alleen buiten productie. In productie zou /api/docs de
  // complete API-blauwdruk (alle endpoints + schema's) publiek weggeven, wat
  // een aanvaller onnodig op weg helpt.
  if (process.env.NODE_ENV !== 'production') {
    const config = new DocumentBuilder()
      .setTitle('classbooking API')
      .setDescription('API for the classbooking application')
      .setVersion('1.0')
      .addBearerAuth()
      .build();

    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('api/docs', app, document);
  }

  const port = process.env.PORT ?? 3001;
  await app.listen(port);
}

bootstrap();
