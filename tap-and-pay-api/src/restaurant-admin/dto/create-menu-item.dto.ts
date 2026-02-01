import { ApiProperty } from '@nestjs/swagger';
import {
  IsBoolean,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class CreateMenuItemDto {
  @ApiProperty({ example: 1 })
  @IsInt()
  categoryId: number;

  @ApiProperty({ example: 'Cheeseburger' })
  @IsString()
  title: string;

  @ApiProperty({ example: 'Beef, cheese, sauce', required: false })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ example: 8.5 })
  @IsNumber()
  @Min(0)
  price: number;

  @ApiProperty({
    example: 'https://cdn.tapandpay.az/menu/burger.png',
    required: false,
  })
  @IsOptional()
  @IsString()
  imageUrl?: string;

  @ApiProperty({ example: true, required: false })
  @IsOptional()
  @IsBoolean()
  isAvailable?: boolean;
}
