import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthPlatformController } from './auth-platform.controller';
import { AuthPlatformService } from './auth-platform.service';
import { PlatformAdminUser } from './platform-admin-user.entity';

@Module({
  imports: [TypeOrmModule.forFeature([PlatformAdminUser])],
  controllers: [AuthPlatformController],
  providers: [AuthPlatformService],
})
export class AuthPlatformModule {}
