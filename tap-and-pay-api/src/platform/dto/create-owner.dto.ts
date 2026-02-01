import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString, MinLength } from 'class-validator';

export class CreateOwnerDto {
  @ApiProperty({ example: 'Araz Jafarov', required: false })
  @IsOptional()
  @IsString()
  fullName?: string;

  @ApiProperty({ example: 'Tap & Pay LLC', required: false })
  @IsOptional()
  @IsString()
  companyName?: string;

  @ApiProperty({ example: 'TAX123456' })
  @IsString()
  @MinLength(3)
  taxId!: string;

  @ApiProperty({ example: '+994501234567', required: false })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiProperty({ example: 'owner@tapandpay.az', required: false })
  @IsOptional()
  @IsString()
  email?: string;
}
