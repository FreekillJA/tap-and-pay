import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsOptional, IsString } from 'class-validator';

export class CreateWaiterCallDto {
  @ApiProperty({ example: 12 })
  @IsInt()
  tableId: number;

  @ApiProperty({ example: 'Need menu', required: false })
  @IsOptional()
  @IsString()
  reason?: string;
}
