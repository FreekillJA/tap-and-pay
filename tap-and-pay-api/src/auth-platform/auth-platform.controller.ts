import { Body, Controller, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AuthPlatformService } from './auth-platform.service';
import { PlatformLoginDto } from './dto/platform-login.dto';

@ApiTags('Platform Auth')
@Controller('auth/platform')
export class AuthPlatformController {
  constructor(private readonly service: AuthPlatformService) {}

  @Post('login')
  login(@Body() dto: PlatformLoginDto) {
    return this.service.login(dto.email, dto.password);
  }
}
