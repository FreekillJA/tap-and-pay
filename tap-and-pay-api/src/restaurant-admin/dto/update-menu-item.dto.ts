import { ApiProperty } from '@nestjs/swagger';
import {
  IsBoolean,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class UpdateMenuItemDto {
  @ApiProperty({ required: false, example: 'Double Cheeseburger' })
  @IsOptional()
  @IsString()
  title?: string;

  @ApiProperty({ required: false, example: 'Double beef, cheese' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ required: false, example: 10.5 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  price?: number;

  @ApiProperty({
    required: false,
    example: 'https://cdn.tapandpay.az/menu/burger2.png',
  })
  @IsOptional()
  @IsString()
  imageUrl?: string;

  @ApiProperty({ required: false, example: false })
  @IsOptional()
  @IsBoolean()
  isAvailable?: boolean;
}
