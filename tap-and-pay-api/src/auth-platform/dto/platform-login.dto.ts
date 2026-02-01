import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, MinLength } from 'class-validator';

export class PlatformLoginDto {
  @ApiProperty({ example: 'admin@tapandpay.local' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: 'Admin1234' })
  @IsString()
  @MinLength(4)
  password!: string;
}
