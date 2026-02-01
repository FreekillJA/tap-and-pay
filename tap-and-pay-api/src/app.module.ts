import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthPlatformModule } from './auth-platform/auth-platform.module';
import { PlatformModule } from './platform/platform.module';
import { RestaurantAdminModule } from './restaurant-admin/restaurant-admin.module';



@Module({
  imports: [
    PlatformModule,
    RestaurantAdminModule,
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),

    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (cfg: ConfigService) => ({
        type: 'postgres',
        host: cfg.get<string>('DB_HOST'),
        port: Number(cfg.get<string>('DB_PORT')),
        username: cfg.get<string>('DB_USER'),
        password: cfg.get<string>('DB_PASSWORD'),
        database: cfg.get<string>('DB_NAME'),
        schema: cfg.get<string>('DB_SCHEMA') || 'itba',
        autoLoadEntities: true,
        synchronize: false,
      }),
    }),

    AuthPlatformModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
