import { ApiProperty } from '@nestjs/swagger';
import { IsString } from 'class-validator';

export class CreateTableDto {
  @ApiProperty({ example: "1" })
  @IsString()
  restaurantId!: string;

  @ApiProperty({ example: "A1" })
  @IsString()
  tableNumber!: string;
}
