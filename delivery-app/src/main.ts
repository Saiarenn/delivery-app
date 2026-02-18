import { NestFactory } from '@nestjs/core';
import { AppModule }   from './app.module';
import { IoAdapter }   from '@nestjs/platform-socket.io';

async function bootstrap() {
    const app = await NestFactory.create(AppModule);

    app.enableCors({
        origin:      ['http://localhost:5173', 'http://localhost:3000'],
        credentials: false,
        methods:     ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    });

    app.useWebSocketAdapter(new IoAdapter(app));

    await app.listen(process.env.PORT || 8080);
    console.log(`Application is running on: http://localhost:8080`);
}
bootstrap();
