import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsString } from 'class-validator';

export class KitchenUpdateOrderStatusDto {
  @ApiProperty({ example: 'IN_PROGRESS', enum: ['IN_PROGRESS', 'DONE'] })
  @IsString()
  @IsIn(['IN_PROGRESS', 'DONE'])
  status!: 'IN_PROGRESS' | 'DONE';
}
