import { ApiProperty } from '@nestjs/swagger';
import { IsInt } from 'class-validator';

export class CreateOrderDto {
  @ApiProperty({ example: 12 })
  @IsInt()
  tableId: number;
}
