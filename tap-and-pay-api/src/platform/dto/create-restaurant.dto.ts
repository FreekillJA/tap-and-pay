import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString, MinLength } from 'class-validator';

export class CreateRestaurantDto {
  @ApiProperty({ example: "3" })
  @IsString()
  ownerId!: string;

  @ApiProperty({ example: 'Tap & Pay Demo Restaurant' })
  @IsString()
  @MinLength(2)
  name!: string;

  @ApiProperty({ example: 'Baku, Port Baku', required: false })
  @IsOptional()
  @IsString()
  address?: string;
}
